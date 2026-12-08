/**
 * focusMode.ts — focus mode's numbers and wire shapes, shared by server and client.
 *
 * Focus mode (docs/FOCUS_MODE.md) caps one world at a pinned daily set of up to
 * FOCUS_DAILY_CARDS[world] cards, and drops a card from that set for the rest of the streak day
 * once it is marked correct. It is offered by a lever on the world's Deck Tower platform
 * once the world holds FOCUS_LEVER_THRESHOLD off-cooldown cards.
 *
 * Contract rules (same as wire.ts): no enums, no Node or DOM globals, and only sibling
 * contract modules as relative VALUE imports.
 *
 * Readers: server/services/FocusModeService.ts, server/controllers/FocusModeController.ts,
 * server/controllers/OnDeckVocabController.ts; src/api/focusMode.ts,
 * src/features/focusMode/*, src/features/deckTower/DeckTowerPage.tsx.
 */
import type { FlashcardCategory, MasteryWorldId, CardBaselineSurface } from './wire.js';
import { CARD_BASELINES } from './wire.js';
import { STUDY_MIX_QUOTAS, STUDY_MIX_FILL_ORDER, type BandQuota } from './studyMix.js';

/**
 * The most cards a focused world serves in one streak day, per world. Also the auto-off
 * floor: a new day's snapshot that finds fewer off-cooldown cards than the world's cap
 * switches focus off instead (FocusModeService.resolveWorld). Writing is capped lower
 * because a writing rep (drawing every stroke) costs far more time than a recognition one.
 */
export const FOCUS_DAILY_CARDS: Readonly<Record<MasteryWorldId, number>> = {
  core: 30,
  reading: 30,
  writing: 15,
};

/**
 * Off-cooldown cards (all four utcm bands) a world must hold before its lever appears.
 * Counted over ALL four bands because that is what the learner sees as "assigned to
 * them" — the figure the feature exists to keep from feeling overwhelming.
 */
export const FOCUS_LEVER_THRESHOLD = 80;

/**
 * A world's daily-set band quotas: Study Mix's 1-2-2-5 (per 10) scaled to that world's cap —
 * at 30, 3 Mastered / 6 Comfortable / 6 Unfamiliar / 15 Target; at 15, 1 / 3 / 3 / 8. When
 * the cap is not a multiple of 10, each band's scaled share is floored and the slots that
 * leaves over go one each to the bands in STUDY_MIX_FILL_ORDER (Target first) — the same
 * order a short band's shortfall is borrowed in. Derived, never restated, so the snapshot
 * keeps the flp's proportions if the Mix shape or a cap ever changes; the quotas always sum
 * to FOCUS_DAILY_CARDS[world].
 */
function scaledQuotas(cap: number): readonly BandQuota[] {
  const mixSize = STUDY_MIX_QUOTAS.reduce((sum, quota) => sum + quota.count, 0);
  const quotas = STUDY_MIX_QUOTAS.map((quota) => ({
    category: quota.category as FlashcardCategory,
    count: Math.floor((quota.count * cap) / mixSize),
  }));
  let leftover = cap - quotas.reduce((sum, quota) => sum + quota.count, 0);
  for (let i = 0; leftover > 0; i = (i + 1) % STUDY_MIX_FILL_ORDER.length, leftover -= 1) {
    const quota = quotas.find((q) => q.category === STUDY_MIX_FILL_ORDER[i]);
    if (quota) quota.count += 1;
  }
  return quotas;
}

/** Each world's daily-set band quotas (see scaledQuotas). */
export const FOCUS_QUOTAS: Readonly<Record<MasteryWorldId, readonly BandQuota[]>> = {
  core: scaledQuotas(FOCUS_DAILY_CARDS.core),
  reading: scaledQuotas(FOCUS_DAILY_CARDS.reading),
  writing: scaledQuotas(FOCUS_DAILY_CARDS.writing),
};

/**
 * Response header the server sets on any request during which it turned a world's focus
 * mode OFF by itself (the day's snapshot found fewer than FOCUS_DAILY_CARDS[world] off-cooldown
 * cards). Value: the comma-joined world ids. It is only a SIGNAL — the client reacts by
 * reading `GET /api/focus`, whose `endedNotices` is the durable source (a background
 * request may have missed the header entirely).
 */
export const FOCUS_ENDED_HEADER = 'X-Focus-Ended';

/** One world's focus state, as `GET /api/focus` reports it. */
export interface FocusWorldStatus {
  /** Focus mode is on in this world. */
  on: boolean;
  /**
   * Cards still playable today: the snapshot minus those already marked correct today.
   * null when `on` is false.
   */
  remaining: number | null;
  /**
   * Cards an flp game break can deal today: every sorted card in the world outside the
   * snapshot, plus `remaining` (docs/FOCUS_MODE.md § 4a). null when `on` is false.
   */
  breakCards: number | null;
}

/**
 * One card the lever's switch set aside (focus on) or gave back (focus off), as its face
 * is printed on the card flying into / out of the lever (docs/FOCUS_MODE.md § 5,
 * docs/ISO_ART_FRAMEWORK.md § "IsoCardSweep" → "Faces"). Resolved on the server with the
 * flp's own rules (utils/definitions.ts → `resolveDisplayDefinition`,
 * `resolveDisplayPronunciation`), so it reads as the card does in a study session.
 */
export interface FocusCardFace {
  /** The headword (vet `entryKey`). */
  word: string;
  /** Tone-marked pinyin of the card's sense; null when there is none. */
  pinyin: string | null;
  /** The display definition (dd) of the card's sense. */
  gloss: string;
  /**
   * The card's main icon: the first item of its own icon layout, else the det default.
   * Served from our own copy, `GET /api/icons8/:iconId/image`. null for no icon.
   */
  iconId: string | null;
}

/**
 * `POST /api/focus` → the new status, plus the faces of the cards the switch moved: every
 * off-cooldown card outside today's remaining set. Turning ON these are the cards the
 * tower sweeps into the lever; turning OFF, the ones it launches back out. Uncapped, in
 * working-loop order; empty when nothing moved (e.g. a repeat of the same switch).
 */
export interface FocusSetResponse extends FocusStatusResponse {
  setAside: FocusCardFace[];
}

/** `GET /api/focus` → the learner's focus state in their selected language. */
export interface FocusStatusResponse {
  worlds: Record<MasteryWorldId, FocusWorldStatus>;
  /** Worlds whose focus mode ended by itself and whose popup is still owed. */
  endedNotices: MasteryWorldId[];
}

/**
 * Extra field on the `PUT /api/users/goals` response (alongside the updated user): the
 * worlds whose focus mode the server just switched on for the learner because the goal
 * that opens the world was turned on with the pile already past FOCUS_LEVER_THRESHOLD
 * (docs/FOCUS_MODE.md § 1a). Usually empty. The client owes an "auto-on" popup for each,
 * shown on the first visit to the world (src/features/focusMode/autoFocusNotice.ts).
 */
export interface GoalsFocusAutoEnabled {
  focusAutoEnabled: MasteryWorldId[];
}

/**
 * The fewest focus cards a game needs to be offered in a focused world. A game with a
 * card baseline needs its baseline; one without (Hydra Bubbles, Memory Map, Writing Grid)
 * needs a single card. The games menu refuses a game when `remaining` is below this; an flp
 * break skips a game when `breakCards` is (docs/FOCUS_MODE.md § 5).
 */
export function focusGameMinimum(surface: string | null | undefined): number {
  return surface && surface in CARD_BASELINES ? CARD_BASELINES[surface as CardBaselineSurface] : 1;
}
