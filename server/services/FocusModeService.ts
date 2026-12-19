import type { IFocusModeDAL, FocusCardRow, FocusState } from '../dal/interfaces/IFocusModeDAL.js';
import { resolveDisplayDefinition, resolveDisplayPronunciation } from '../utils/definitions.js';
import { MASTERY_WORLDS, type MasteryWorldId } from '../contracts/wire.js';
import { barCategory } from '../contracts/mastery.js';
import { lastCorrectOnBar } from '../contracts/cooldown.js';
import { STUDY_MIX_FILL_ORDER } from '../contracts/studyMix.js';
import {
  FOCUS_DAILY_CARDS,
  FOCUS_LEVER_THRESHOLD,
  FOCUS_QUOTAS,
  type FocusAnotherSetResponse,
  type FocusCardFace,
  type FocusSetResponse,
  type FocusStatusResponse,
  type FocusWorldStatus,
} from '../contracts/focusMode.js';
import { rankCardQueue } from './cardQueueRanking.js';
import { streakDateOf, resolveTimezone } from '../shared/streakDay.js';
import { ValidationError } from '../types/dal.js';

/**
 * How focus applies to one world right now.
 *
 *   active: false — focus is off. `ended` is true when THIS call is what switched it off
 *                   (the day's snapshot found too few off-cooldown cards); the caller
 *                   signals that with FOCUS_ENDED_HEADER.
 *   active: true  — serve only `ids`: today's snapshot minus the cards already marked
 *                   correct today, in snapshot order. May be empty (the day is done).
 *                   `setIds` is the whole snapshot, for a flp break that must stay
 *                   outside it (docs/FOCUS_MODE.md § 4a).
 */
export type FocusResolution =
  | { active: false; ended: boolean }
  | { active: true; ids: number[]; setIds: number[] };

/**
 * Pick a focused world's daily set (docs/FOCUS_MODE.md § 3): the flp's Study Mix shape
 * scaled to the world's cap, FOCUS_DAILY_CARDS[world] (FOCUS_QUOTAS[world]), each band drawn from its off-cooldown cards
 * in working-loop order (`rankCardQueue`: marked in the last 30 days longest-waiting
 * first, then the rest easiest first), the shortfall borrowed
 * across bands in STUDY_MIX_FILL_ORDER — the same fill the flp working loop does for 10.
 *
 * Returns the chosen ids and how many off-cooldown cards there were in all; the caller
 * switches focus off when that total is below FOCUS_DAILY_CARDS[world]. Pure, so it is tested
 * without a database.
 */
export function selectFocusSet(
  cards: readonly FocusCardRow[],
  now: number,
  world: MasteryWorldId
): { ids: number[]; offCooldownTotal: number } {
  const ranked = rankCardQueue([...cards], now, { world }).map(({ card }) => card);
  const cap = FOCUS_DAILY_CARDS[world];

  // Ranked order is kept inside each band, so "take the first n" is "take the n the
  // queue would serve next".
  const byBand = new Map<string, FocusCardRow[]>();
  for (const card of ranked) {
    const band = barCategory(card.typedMarkHistory, world, card.writingMastery);
    const list = byBand.get(band) ?? [];
    list.push(card);
    byBand.set(band, list);
  }

  const picked: number[] = [];
  const taken = new Set<number>();
  const take = (band: string, limit: number) => {
    for (const card of byBand.get(band) ?? []) {
      if (picked.length >= cap || limit <= 0) return;
      if (taken.has(card.id)) continue;
      taken.add(card.id);
      picked.push(card.id);
      limit -= 1;
    }
  };

  for (const quota of FOCUS_QUOTAS[world]) take(quota.category, quota.count);
  for (const band of STUDY_MIX_FILL_ORDER) take(band, cap - picked.length);

  return { ids: picked, offCooldownTotal: ranked.length };
}

/**
 * Focus mode (docs/FOCUS_MODE.md). LAYER: service — owns every rule (when a snapshot is
 * taken, when focus switches itself off, which cards still count today) over
 * IFocusModeDAL's SQL.
 *
 * Callers:
 *   - FocusModeController (`/api/focus`): status, the lever's on/off, notice acks;
 *   - OnDeckVocabController + routes/flashcardRoutes.ts: `resolveWorld` before every
 *     flp loop, flp refill, game pool and Word Search grid (a Study Challenge round
 *     excepted), and before the tower's ready counts. (Deck / `?collection=` launches,
 *     which used to bypass focus, were removed 2026-11-04.)
 *
 * The snapshot is taken LAZILY by whichever of those asks first on a new streak day —
 * there is no cron.
 */
export class FocusModeService {
  constructor(
    private readonly focusModeDAL: IFocusModeDAL,
    /** Injectable clock for tests. */
    private readonly now: () => number = () => Date.now()
  ) {}

  /**
   * Resolve focus for one world, taking today's snapshot if none exists yet.
   *
   * `state` may be passed by a caller resolving several worlds, to read it once.
   */
  async resolveWorld(
    userId: string,
    language: string,
    world: MasteryWorldId,
    state?: FocusState
  ): Promise<FocusResolution> {
    const current = state ?? await this.focusModeDAL.getState(userId, language);
    if (!current.focusWorlds.includes(world)) return { active: false, ended: false };

    const now = this.now();
    const tz = resolveTimezone(current.timezone);
    const today = streakDateOf(new Date(now), tz);

    let snapshot = await this.focusModeDAL.getSnapshot(userId, language, world);
    if (!snapshot || snapshot.streakDate !== today) {
      const cards = await this.focusModeDAL.listWorldCards(userId, language, world);
      const { ids, offCooldownTotal } = selectFocusSet(cards, now, world);
      // The learner has worked their way back to a manageable pile: switch focus off and
      // queue the popup rather than serve a set smaller than the cap.
      if (offCooldownTotal < FOCUS_DAILY_CARDS[world]) {
        await this.focusModeDAL.endWithNotice(userId, language, world);
        return { active: false, ended: true };
      }
      // The writing deck lists characters the learner has no vet row for yet as VIRTUAL
      // (negative) ids; a snapshot stores real vet ids, so those rows are created now —
      // hidden provisional rows, exactly as a writing deal does (dal/shared/writingDeck.ts).
      // A no-op on the other worlds, whose ids are all real.
      const storedIds = world === 'writing'
        ? await this.focusModeDAL.materializeWritingIds(userId, ids)
        : ids;
      snapshot = await this.focusModeDAL.claimSnapshot(userId, language, world, today, storedIds);
    }

    // Re-read the set's rows on every call: a card's "marked correct today" state changes
    // with every mark, so it is never cached.
    const rows = await this.focusModeDAL.listCardsByIds(userId, language, world, snapshot.vetIds);
    const doneToday = new Set(
      rows.filter((row) => markedCorrectToday(row, world, today, tz)).map((row) => row.id)
    );
    const live = new Set(rows.map((row) => row.id));
    return {
      active: true,
      ids: snapshot.vetIds.filter((id) => live.has(id) && !doneToday.has(id)),
      setIds: snapshot.vetIds,
    };
  }

  /** `GET /api/focus`: every world's state, resolving (and snapshotting) the focused ones. */
  async getStatus(userId: string, language: string): Promise<FocusStatusResponse> {
    const state = await this.focusModeDAL.getState(userId, language);
    const worlds = {} as Record<MasteryWorldId, FocusWorldStatus>;
    const endedNotices = new Set<MasteryWorldId>(state.focusEndedNotices);
    for (const world of MASTERY_WORLDS) {
      const resolution = await this.resolveWorld(userId, language, world, state);
      if (resolution.active) {
        worlds[world] = { on: true, remaining: resolution.ids.length };
      } else {
        worlds[world] = { on: false, remaining: null };
        if ('ended' in resolution && resolution.ended) endedNotices.add(world);
      }
    }
    return { worlds, endedNotices: [...endedNotices] };
  }

  /**
   * The lever: switch one world's focus on or off, and return the new status plus the
   * faces of the cards the switch moved (`FocusSetResponse.setAside`): the world's
   * off-cooldown cards outside today's remaining set — read AFTER the switch turning on
   * (the new set) and BEFORE it turning off (the set being given up). A switch that
   * changes nothing (focus already in that state, or a set that ends itself) moves none.
   */
  async setFocus(userId: string, language: string, world: MasteryWorldId, on: boolean): Promise<FocusSetResponse> {
    if (!MASTERY_WORLDS.includes(world)) throw new ValidationError('Unknown world');
    const before = on ? null : await this.resolveWorld(userId, language, world);
    await this.focusModeDAL.setWorldOn(userId, language, world, on);
    // A world switched back on owes no "focus ended" popup any more.
    if (on) await this.focusModeDAL.clearNotices(userId, language, [world]);
    const status = await this.getStatus(userId, language);
    // getStatus has taken today's snapshot by now, so this reads it back rather than picking.
    const kept = on ? await this.resolveWorld(userId, language, world) : before;
    const setAside = kept?.active ? await this.cardFacesOutside(userId, language, world, kept.ids) : [];
    return { ...status, setAside };
  }

  /** Faces of the world's off-cooldown cards NOT in `keptIds`, in working-loop order. */
  private async cardFacesOutside(userId: string, language: string, world: MasteryWorldId, keptIds: number[]): Promise<FocusCardFace[]> {
    const kept = new Set(keptIds);
    const offCooldown = rankCardQueue(await this.focusModeDAL.listWorldCards(userId, language, world), this.now(), { world });
    return this.cardFaces(userId, language, world, offCooldown.map(({ card }) => card.id).filter((id) => !kept.has(id)));
  }

  /** The faces of exactly these cards, in the order given (a card gone since is skipped). */
  private async cardFaces(userId: string, language: string, world: MasteryWorldId, ids: number[]): Promise<FocusCardFace[]> {
    const rows = new Map((await this.focusModeDAL.listCardFaceRows(userId, language, world, ids)).map((row) => [row.id, row]));
    const faces: FocusCardFace[] = [];
    for (const id of ids) {
      const row = rows.get(id);
      if (!row) continue;
      faces.push({
        word: row.entryKey,
        pinyin: resolveDisplayPronunciation(row) ?? row.pronunciation ?? null,
        gloss: resolveDisplayDefinition(row),
        iconId: row.iconId ?? null,
      });
    }
    return faces;
  }

  /**
   * How many cards "do another" would add to the world's set right now (docs/FOCUS_MODE.md
   * § 3a): up to the world's cap, 0 when there is nothing to offer. Told whether or not the
   * set is spent yet, because the flp shows the offer behind the set's last card; showing it
   * only for a spent set is the client's part. `focus` is the resolution the caller holds.
   */
  async anotherSetSize(userId: string, language: string, world: MasteryWorldId, focus: FocusResolution): Promise<number> {
    const { timezone } = await this.focusModeDAL.getState(userId, language);
    return (await this.pickAnotherSet(userId, language, world, focus, resolveTimezone(timezone))).length;
  }

  /**
   * "Do another": the day's set is spent and the learner wants a further one (§ 3a). The new
   * cards are APPENDED to today's snapshot rather than replacing it, so the whole day's cards
   * stay "the set" for a flp break (§ 4a) and no card is dealt twice. Safe to retry: a set
   * that holds ready cards is left alone, and the answer is always what is ready in it.
   *
   * `ended`: resolving the world switched focus off (a new day began under the open tower and
   * found too few cards); the caller signals it with FOCUS_ENDED_HEADER.
   */
  async dealAnotherSet(
    userId: string,
    language: string,
    world: MasteryWorldId
  ): Promise<FocusAnotherSetResponse & { ended: boolean }> {
    if (!MASTERY_WORLDS.includes(world)) throw new ValidationError('Unknown world');
    const state = await this.focusModeDAL.getState(userId, language);
    const tz = resolveTimezone(state.timezone);
    const today = streakDateOf(new Date(this.now()), tz);
    const focus = await this.resolveWorld(userId, language, world, state);
    if (!focus.active) return { dealt: [], ended: 'ended' in focus && focus.ended };

    let ready = await this.readyInSet(userId, language, world, focus);
    if (ready.length === 0) {
      const picked = await this.pickAnotherSet(userId, language, world, focus, tz);
      if (picked.length === 0) return { dealt: [], ended: false };
      // Virtual writing characters get their real rows first, as in resolveWorld.
      const ids = world === 'writing' ? await this.focusModeDAL.materializeWritingIds(userId, picked) : picked;
      await this.focusModeDAL.extendSnapshot(userId, language, world, today, focus.setIds, ids);
      // Read back rather than trusting `ids`: a concurrent tap may have extended it first.
      ready = await this.readyInSet(userId, language, world, await this.resolveWorld(userId, language, world, state));
    }
    return { dealt: await this.cardFaces(userId, language, world, ready), ended: false };
  }

  /** The day's remaining cards that are off cooldown now, in working-loop order. */
  private async readyInSet(userId: string, language: string, world: MasteryWorldId, focus: FocusResolution): Promise<number[]> {
    if (!focus.active) return [];
    const rows = await this.focusModeDAL.listCardsByIds(userId, language, world, focus.ids);
    return rankCardQueue(rows, this.now(), { world }).map(({ card }) => card.id);
  }

  /**
   * The next set's card ids, picked like the day's first (`selectFocusSet`) from the cards
   * outside it. A card marked
   * correct today outside the set (in a game) is left out: resolveWorld would drop it at
   * once, and the tower would stand fewer cards than it offered.
   */
  private async pickAnotherSet(
    userId: string,
    language: string,
    world: MasteryWorldId,
    focus: FocusResolution,
    tz: string
  ): Promise<number[]> {
    if (!focus.active) return [];
    const now = this.now();
    const today = streakDateOf(new Date(now), tz);
    const cards = await this.focusModeDAL.listWorldCards(userId, language, world);
    const inSet = new Set(focus.setIds);
    const outside = cards.filter((card) => !inSet.has(card.id) && !markedCorrectToday(card, world, today, tz));
    return selectFocusSet(outside, now, world).ids;
  }

  /**
   * Switch a world's focus ON on the learner's behalf, if its pile is already past the
   * lever's threshold (docs/FOCUS_MODE.md § 1a). Called when a Reading / Writing goal is
   * switched on: the new world opens on every sorted card at once, a giant tower that
   * would greet the learner on their first visit.
   *
   * "Eligible" is the lever's own rule — FOCUS_LEVER_THRESHOLD off-cooldown cards across
   * all four bands. `listWorldCards` + `selectFocusSet` apply the same sorted-card and
   * writing-word filters as `OnDeckVocabService.getFlpReadyCounts`, so this total is the
   * figure the tower would stand.
   *
   * Returns true only when this call turned focus on. A world already focused is left
   * alone (false). The snapshot is not taken here; the first focus-aware read takes it.
   */
  async autoEnableIfCrowded(userId: string, language: string, world: MasteryWorldId): Promise<boolean> {
    if (!MASTERY_WORLDS.includes(world)) throw new ValidationError('Unknown world');
    const state = await this.focusModeDAL.getState(userId, language);
    if (state.focusWorlds.includes(world)) return false;
    const cards = await this.focusModeDAL.listWorldCards(userId, language, world);
    const { offCooldownTotal } = selectFocusSet(cards, this.now(), world);
    if (offCooldownTotal < FOCUS_LEVER_THRESHOLD) return false;
    await this.focusModeDAL.setWorldOn(userId, language, world, true);
    // Same as the lever's turn-on: a world switched back on owes no "focus ended" popup.
    await this.focusModeDAL.clearNotices(userId, language, [world]);
    return true;
  }

  /** The client showed these worlds' "focus ended" popups. */
  async acknowledgeNotices(userId: string, language: string, worlds: MasteryWorldId[]): Promise<void> {
    const valid = worlds.filter((world) => MASTERY_WORLDS.includes(world));
    await this.focusModeDAL.clearNotices(userId, language, valid);
  }
}

/**
 * Whether the card's bar in `world` took a correct mark on streak day `today`. Focus mode
 * allows one correct mark per card per day; a wrong mark leaves the card in play.
 */
function markedCorrectToday(card: FocusCardRow, world: MasteryWorldId, today: string, tz: string): boolean {
  const last = lastCorrectOnBar(card.typedMarkHistory, world);
  return last !== null && streakDateOf(new Date(last), tz) === today;
}
