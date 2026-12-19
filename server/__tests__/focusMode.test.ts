import { describe, it, expect } from 'vitest';
import { selectFocusSet, FocusModeService } from '../services/FocusModeService.js';
import type {
  FocusCardRow,
  FocusSnapshot,
  FocusState,
  IFocusModeDAL,
} from '../dal/interfaces/IFocusModeDAL.js';
import type { MasteryWorldId, ReviewMark, TypedMarkHistory } from '../contracts/wire.js';
import { FOCUS_DAILY_CARDS, FOCUS_LEVER_THRESHOLD, FOCUS_QUOTAS } from '../contracts/focusMode.js';
import { barCategory } from '../contracts/mastery.js';

/**
 * Focus mode (docs/FOCUS_MODE.md): the daily set's selection (§ 3) and the service's
 * lazy snapshot / auto-off / correct-today rules (§ 2, § 4).
 */

// 12:00 UTC — mid streak day in UTC, so "today" is unambiguous.
const NOW = Date.UTC(2026, 9, 20, 12, 0, 0);
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/**
 * Correct core marks per band, all 200 days old (past even Mastered's 180-day window),
 * so every such card is off cooldown. Probed against `barCategory`.
 */
const MARKS_FOR_BAND = { Unfamiliar: 1, Target: 3, Comfortable: 5, Mastered: 6 } as const;
type Band = keyof typeof MARKS_FOR_BAND;

let nextId = 1;
/** A core card in `band`; `newestAgoMs` moves its newest correct mark (cooling / today). */
function card(band: Band, newestAgoMs = 200 * DAY): FocusCardRow {
  const marks = (n: number): ReviewMark[] =>
    Array.from({ length: n }, (_, i) => ({
      isCorrect: true,
      timestamp: new Date(NOW - (i === 0 ? newestAgoMs : 200 * DAY + i * DAY)).toISOString(),
    })) as ReviewMark[];
  const n = MARKS_FOR_BAND[band];
  return {
    id: nextId++,
    typedMarkHistory: { recognition: marks(n), production: marks(n) } as TypedMarkHistory,
    writingMastery: null,
  };
}
const many = (band: Band, n: number) => Array.from({ length: n }, () => card(band));

describe('the band fixtures', () => {
  it('land in the band they name', () => {
    for (const band of Object.keys(MARKS_FOR_BAND) as Band[]) {
      expect(barCategory(card(band).typedMarkHistory, 'core')).toBe(band);
    }
  });
});

describe('selectFocusSet', () => {
  it('fills the Study Mix quotas scaled to FOCUS_DAILY_CARDS.core when every band has supply', () => {
    const cards = [...many('Unfamiliar', 30), ...many('Target', 30), ...many('Comfortable', 30), ...many('Mastered', 30)];
    const { ids, offCooldownTotal } = selectFocusSet(cards, NOW, 'core');
    expect(offCooldownTotal).toBe(120);
    expect(ids).toHaveLength(FOCUS_DAILY_CARDS.core);
    const byId = new Map(cards.map((c) => [c.id, c]));
    for (const quota of FOCUS_QUOTAS.core) {
      const inBand = ids.filter((id) => barCategory(byId.get(id)!.typedMarkHistory, 'core') === quota.category);
      expect(inBand).toHaveLength(quota.count);
    }
  });

  it('caps the writing world at its own, smaller daily cap', () => {
    expect(FOCUS_DAILY_CARDS.writing).toBeLessThan(FOCUS_DAILY_CARDS.core);
    const quotaSum = FOCUS_QUOTAS.writing.reduce((sum, quota) => sum + quota.count, 0);
    expect(quotaSum).toBe(FOCUS_DAILY_CARDS.writing);
    const cards = [...many('Unfamiliar', 30), ...many('Target', 30), ...many('Comfortable', 30), ...many('Mastered', 30)];
    const { ids } = selectFocusSet(cards, NOW, 'writing');
    expect(ids).toHaveLength(FOCUS_DAILY_CARDS.writing);
  });

  it('borrows a short band\'s shortfall from the others', () => {
    // No Mastered or Comfortable at all: their 9 slots go to Target, then Unfamiliar.
    const cards = [...many('Unfamiliar', 30), ...many('Target', 30)];
    const { ids } = selectFocusSet(cards, NOW, 'core');
    expect(ids).toHaveLength(FOCUS_DAILY_CARDS.core);
    expect(new Set(ids).size).toBe(FOCUS_DAILY_CARDS.core);
  });

  it('never picks a cooling card, and does not count it as off cooldown', () => {
    // Target's window is 12 h; a mark a minute ago rests it.
    const cooling = Array.from({ length: 10 }, () => card('Target', MINUTE));
    const ready = many('Target', 5);
    const { ids, offCooldownTotal } = selectFocusSet([...cooling, ...ready], NOW, 'core');
    expect(offCooldownTotal).toBe(5);
    expect(ids.sort()).toEqual(ready.map((c) => c.id).sort());
  });
});

/** In-memory IFocusModeDAL: one (user, language), cards held in a map. */
class FakeFocusDAL implements IFocusModeDAL {
  state: FocusState = { timezone: 'UTC', focusWorlds: [], focusEndedNotices: [] };
  snapshots = new Map<MasteryWorldId, FocusSnapshot>();
  cards = new Map<number, FocusCardRow>();

  async getState() { return { ...this.state, focusWorlds: [...this.state.focusWorlds], focusEndedNotices: [...this.state.focusEndedNotices] }; }
  async setWorldOn(_u: string, _l: string, world: MasteryWorldId, on: boolean) {
    const rest = this.state.focusWorlds.filter((w) => w !== world);
    this.state.focusWorlds = on ? [...rest, world] : rest;
  }
  async endWithNotice(_u: string, _l: string, world: MasteryWorldId) {
    this.state.focusWorlds = this.state.focusWorlds.filter((w) => w !== world);
    this.state.focusEndedNotices = [...this.state.focusEndedNotices.filter((w) => w !== world), world];
  }
  async clearNotices(_u: string, _l: string, worlds: MasteryWorldId[]) {
    this.state.focusEndedNotices = this.state.focusEndedNotices.filter((w) => !worlds.includes(w));
  }
  async getSnapshot(_u: string, _l: string, world: MasteryWorldId) { return this.snapshots.get(world) ?? null; }
  async claimSnapshot(_u: string, _l: string, world: MasteryWorldId, streakDate: string, vetIds: number[]) {
    const stored = this.snapshots.get(world);
    if (stored && stored.streakDate === streakDate) return stored;
    const snap = { streakDate, vetIds };
    this.snapshots.set(world, snap);
    return snap;
  }
  async extendSnapshot(_u: string, _l: string, world: MasteryWorldId, streakDate: string, expectedIds: number[], addIds: number[]) {
    const stored = this.snapshots.get(world);
    if (!stored || stored.streakDate !== streakDate || stored.vetIds.join() !== expectedIds.join()) return false;
    this.snapshots.set(world, { streakDate, vetIds: [...stored.vetIds, ...addIds] });
    return true;
  }
  async listWorldCards() { return [...this.cards.values()]; }
  async listCardsByIds(_u: string, _l: string, _w: MasteryWorldId, ids: number[]) {
    return ids.map((id) => this.cards.get(id)).filter((c): c is FocusCardRow => !!c);
  }
  async listCardFaceRows(_u: string, _l: string, _w: MasteryWorldId, ids: number[]) {
    return ids.filter((id) => this.cards.has(id)).map((id) => ({
      id, entryKey: `w${id}`, pronunciation: null, definition: `gloss ${id}`, definitionClusters: null, selectedSense: null, iconId: null,
    }));
  }
  async materializeWritingIds(_u: string, ids: number[]) { return ids; }
}

function setup(cards: FocusCardRow[], focused: MasteryWorldId[] = ['core']) {
  const dal = new FakeFocusDAL();
  for (const c of cards) dal.cards.set(c.id, c);
  dal.state.focusWorlds = [...focused];
  let now = NOW;
  const service = new FocusModeService(dal, () => now);
  return { dal, service, setNow: (t: number) => { now = t; } };
}

describe('FocusModeService.resolveWorld', () => {
  it('is inactive for a world that is not focused', async () => {
    const { service } = setup(many('Target', 50), ['reading']);
    expect(await service.resolveWorld('u', 'zh', 'core')).toEqual({ active: false, ended: false });
  });

  it('takes the day\'s snapshot on first use and serves it unchanged on later calls', async () => {
    const { service, dal } = setup(many('Target', 60));
    const first = await service.resolveWorld('u', 'zh', 'core');
    expect(first.active && first.ids).toHaveLength(FOCUS_DAILY_CARDS.core);
    expect(dal.snapshots.get('core')?.streakDate).toBe('2026-10-20');
    const second = await service.resolveWorld('u', 'zh', 'core');
    expect(second).toEqual(first);
  });

  it('drops a card marked correct today, but keeps one marked wrong', async () => {
    const { service, dal } = setup(many('Target', 60));
    const first = await service.resolveWorld('u', 'zh', 'core');
    if (!first.active) throw new Error('expected active');
    const [right, wrong] = first.ids;
    const stamp = new Date(NOW - MINUTE).toISOString();
    const h = (id: number) => dal.cards.get(id)!.typedMarkHistory!;
    h(right).recognition = [{ isCorrect: true, timestamp: stamp } as ReviewMark, ...h(right).recognition!];
    h(wrong).recognition = [{ isCorrect: false, timestamp: stamp } as ReviewMark, ...h(wrong).recognition!];

    const after = await service.resolveWorld('u', 'zh', 'core');
    if (!after.active) throw new Error('expected active');
    expect(after.ids).not.toContain(right);
    expect(after.ids).toContain(wrong);
    expect(after.ids).toHaveLength(FOCUS_DAILY_CARDS.core - 1);
  });

  it('keeps a card marked correct in setIds, so a break cannot serve it as outside', async () => {
    const { service, dal } = setup(many('Target', 60));
    const first = await service.resolveWorld('u', 'zh', 'core');
    if (!first.active) throw new Error('expected active');
    const [right] = first.ids;
    const h = dal.cards.get(right)!.typedMarkHistory!;
    h.recognition = [{ isCorrect: true, timestamp: new Date(NOW - MINUTE).toISOString() } as ReviewMark, ...h.recognition!];

    const after = await service.resolveWorld('u', 'zh', 'core');
    if (!after.active) throw new Error('expected active');
    expect(after.ids).not.toContain(right);
    expect(after.setIds).toContain(right);
    expect(after.setIds).toHaveLength(FOCUS_DAILY_CARDS.core);
  });

  it('re-snapshots on a new streak day', async () => {
    const { service, dal, setNow } = setup(many('Target', 60));
    await service.resolveWorld('u', 'zh', 'core');
    setNow(NOW + DAY);
    await service.resolveWorld('u', 'zh', 'core');
    expect(dal.snapshots.get('core')?.streakDate).toBe('2026-10-21');
  });

  it('switches focus off and queues the popup when fewer than FOCUS_DAILY_CARDS.core cards are off cooldown', async () => {
    const { service, dal } = setup(many('Target', FOCUS_DAILY_CARDS.core - 1));
    expect(await service.resolveWorld('u', 'zh', 'core')).toEqual({ active: false, ended: true });
    expect(dal.state.focusWorlds).toEqual([]);
    expect(dal.state.focusEndedNotices).toEqual(['core']);
  });
});

describe('FocusModeService.getStatus / setFocus', () => {
  it('reports remaining counts for focused worlds and owed notices', async () => {
    const { service } = setup(many('Target', 60));
    const status = await service.getStatus('u', 'zh');
    expect(status.worlds.core).toEqual({ on: true, remaining: FOCUS_DAILY_CARDS.core });
    expect(status.worlds.reading).toEqual({ on: false, remaining: null });
    expect(status.endedNotices).toEqual([]);
  });

  it('turning a world back on clears its owed notice', async () => {
    const { service, dal } = setup(many('Target', 60), []);
    dal.state.focusEndedNotices = ['core'];
    const status = await service.setFocus('u', 'zh', 'core', true);
    expect(status.worlds.core.on).toBe(true);
    expect(status.endedNotices).toEqual([]);
  });

  it('turning on returns the faces of every off-cooldown card left out of the set', async () => {
    const { service } = setup(many('Target', 60), []);
    const status = await service.setFocus('u', 'zh', 'core', true);
    const kept = await service.resolveWorld('u', 'zh', 'core');
    if (!kept.active) throw new Error('expected active');
    expect(status.setAside).toHaveLength(60 - FOCUS_DAILY_CARDS.core);
    const keptWords = new Set(kept.ids.map((id) => `w${id}`));
    expect(status.setAside.every((face) => !keptWords.has(face.word))).toBe(true);
    expect(status.setAside[0]).toMatchObject({ gloss: expect.stringMatching(/^gloss /), iconId: null });
  });

  it('turning off returns the faces of the cards outside the set being given up', async () => {
    const { service } = setup(many('Target', 60));
    await service.resolveWorld('u', 'zh', 'core');
    const status = await service.setFocus('u', 'zh', 'core', false);
    expect(status.worlds.core.on).toBe(false);
    expect(status.setAside).toHaveLength(60 - FOCUS_DAILY_CARDS.core);
  });

  it('a switch that changes nothing moves no cards', async () => {
    const { service } = setup(many('Target', 60), []);
    expect((await service.setFocus('u', 'zh', 'core', false)).setAside).toEqual([]);
  });
});

describe('FocusModeService "do another" (docs/FOCUS_MODE.md § 3a)', () => {
  const CAP = FOCUS_DAILY_CARDS.core;
  type Setup = ReturnType<typeof setup>;

  /** Mark these cards correct a minute ago: done today, and cooling. */
  const markDone = ({ dal }: Setup, ids: number[]) => {
    for (const id of ids) {
      const h = dal.cards.get(id)!.typedMarkHistory!;
      h.recognition = [{ isCorrect: true, timestamp: new Date(NOW - MINUTE).toISOString() } as ReviewMark, ...h.recognition!];
    }
  };
  const resolve = async ({ service }: Setup) => {
    const focus = await service.resolveWorld('u', 'zh', 'core');
    if (!focus.active) throw new Error('expected active');
    return focus;
  };
  const offered = async (s: Setup) => s.service.anotherSetSize('u', 'zh', 'core', await resolve(s));

  it('adds nothing while the set still has ready cards, but already knows the next set\'s size', async () => {
    const s = setup(many('Target', 100));
    markDone(s, (await resolve(s)).ids.slice(1));
    expect(await offered(s)).toBe(CAP);
    expect((await s.service.dealAnotherSet('u', 'zh', 'core')).dealt).toHaveLength(1);
    expect((await resolve(s)).setIds).toHaveLength(CAP);
  });

  it('adds a full set of new cards once the set is spent, and a retry adds no more', async () => {
    const s = setup(many('Target', 100));
    const first = (await resolve(s)).ids;
    markDone(s, first);
    expect(await offered(s)).toBe(CAP);
    expect((await s.service.dealAnotherSet('u', 'zh', 'core')).dealt).toHaveLength(CAP);
    const after = await resolve(s);
    expect(after.ids).toHaveLength(CAP);
    expect(after.ids.some((id) => first.includes(id))).toBe(false);
    expect(after.setIds).toHaveLength(2 * CAP);
    expect((await s.service.dealAnotherSet('u', 'zh', 'core')).dealt).toHaveLength(CAP);
    expect((await resolve(s)).setIds).toHaveLength(2 * CAP);
  });

  it('offers what is left when that is under the cap, then nothing; focus stays on', async () => {
    const s = setup(many('Target', CAP + 5));
    markDone(s, (await resolve(s)).ids);
    expect(await offered(s)).toBe(5);
    expect((await s.service.dealAnotherSet('u', 'zh', 'core')).dealt).toHaveLength(5);
    markDone(s, (await resolve(s)).ids);
    expect(await offered(s)).toBe(0);
    expect((await s.service.dealAnotherSet('u', 'zh', 'core')).dealt).toEqual([]);
    expect(s.dal.state.focusWorlds).toEqual(['core']);
  });

  it('never offers a card already marked correct today outside the set, even off cooldown', async () => {
    const s = setup(many('Target', CAP + 5));
    const { ids } = await resolve(s);
    markDone(s, ids);
    // Unfamiliar rests only 5 minutes, so an hour on it is ready again, but done for today.
    const done = card('Unfamiliar', 60 * MINUTE);
    s.dal.cards.set(done.id, done);
    expect(await offered(s)).toBe(5);
  });

  it('does nothing in a world that is not focused', async () => {
    const s = setup(many('Target', 100), []);
    expect(await s.service.dealAnotherSet('u', 'zh', 'core')).toEqual({ dealt: [], ended: false });
  });
});

describe('FocusModeService.autoEnableIfCrowded (docs/FOCUS_MODE.md § 1a)', () => {
  it('turns focus on when the world already holds the lever threshold', async () => {
    const { service, dal } = setup(many('Target', FOCUS_LEVER_THRESHOLD), []);
    dal.state.focusEndedNotices = ['core'];
    expect(await service.autoEnableIfCrowded('u', 'zh', 'core')).toBe(true);
    expect(dal.state.focusWorlds).toEqual(['core']);
    // Same as the lever's turn-on: no stale "focus ended" popup survives.
    expect(dal.state.focusEndedNotices).toEqual([]);
  });

  it('leaves focus off below the threshold', async () => {
    const { service, dal } = setup(many('Target', FOCUS_LEVER_THRESHOLD - 1), []);
    expect(await service.autoEnableIfCrowded('u', 'zh', 'core')).toBe(false);
    expect(dal.state.focusWorlds).toEqual([]);
  });

  it('does not count cooling cards toward the threshold', async () => {
    const cooling = Array.from({ length: 10 }, () => card('Target', MINUTE));
    const { service, dal } = setup([...many('Target', FOCUS_LEVER_THRESHOLD - 1), ...cooling], []);
    expect(await service.autoEnableIfCrowded('u', 'zh', 'core')).toBe(false);
    expect(dal.state.focusWorlds).toEqual([]);
  });

  it('reports false for a world already focused, so no popup is owed twice', async () => {
    const { service, dal } = setup(many('Target', FOCUS_LEVER_THRESHOLD), ['core']);
    expect(await service.autoEnableIfCrowded('u', 'zh', 'core')).toBe(false);
    expect(dal.state.focusWorlds).toEqual(['core']);
  });
});
