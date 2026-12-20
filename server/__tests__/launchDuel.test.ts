import { describe, it, expect, onTestFinished } from 'vitest';
import { LAUNCH_TUNING as T, launchFlightAt, type LaunchRoomView } from '../contracts/launchDuel.js';
import { LaunchDuelRoom, type LaunchPlayer, type RoomClock } from '../services/launchDuel/LaunchDuelRoom.js';
import { LaunchDuelService, type LaunchConnection, type LaunchDuelDeps } from '../services/launchDuel/LaunchDuelService.js';
import { formDuels, type QueueEntry } from '../services/launchDuel/matchmaking.js';
import { boxesTouch, connectedToBench, fly, halfExtents, settle, toOtherSide, type Box } from '../services/launchDuel/physics.js';
import { takeDistinct, type LaunchWord } from '../services/launchDuel/words.js';

/** The Launch duel (docs/LAUNCH_GAME.md): physics, rules, matchmaking, service. Fake clock, no DB. */

class FakeClock implements RoomClock {
  t = 1_000_000;
  private seq = 0;
  private timers = new Map<number, { at: number; fn: () => void }>();
  now() { return this.t; }
  setTimeout(fn: () => void, ms: number) {
    this.timers.set(++this.seq, { at: this.t + ms, fn });
    return this.seq;
  }
  clearTimeout(h: unknown) { this.timers.delete(h as number); }
  advance(ms: number) {
    const end = this.t + ms;
    for (;;) {
      const next = [...this.timers].filter(([, v]) => v.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!next) break;
      this.timers.delete(next[0]);
      this.t = Math.max(this.t, next[1].at);
      next[1].fn();
    }
    this.t = end;
  }
}

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIELD = { width: 393, height: 315 };
const word = (i: number, prefix = 'w'): LaunchWord => {
  const text = String.fromCodePoint(0x4e00 + i) + (i % 7 === 0 ? '' : '们') + (i % 9 === 0 ? '们' : '');
  return { text, dd: `${prefix} ${i}`, collisionKeys: [`dd:${prefix} ${i}`] };
};
const pool = (n: number, from = 0) => Array.from({ length: n }, (_, i) => word(from + i));

const HUMAN = (id: string): LaunchPlayer => ({ playerId: id, name: id, isBot: false });
const BOT = (id: string): LaunchPlayer => ({ playerId: id, name: id, isBot: true });

function room(players: [LaunchPlayer, LaunchPlayer], seed = 1) {
  const clock = new FakeClock();
  const marks: Array<[string, string, boolean]> = [];
  const overs: string[] = [];
  const r = new LaunchDuelRoom('r', players, 3, pool(90), pool(150, 100), {
    onChange: () => {}, onMark: (p, w, ok) => marks.push([p, w, ok]), onOver: (why) => overs.push(why),
  }, clock, seeded(seed));
  return { r, clock, marks, overs };
}
const toDuel = (clock: FakeClock) => clock.advance(T.introMs + T.draftMs + T.countdownMs);
const view = (r: LaunchDuelRoom, id: string): LaunchRoomView => r.viewFor(id)!.room;
/** The block on this player's bench that matches a word resting on their side, if any. */
const playable = (r: LaunchDuelRoom, id: string) => {
  const v = view(r, id);
  const texts = new Map([...pool(90), ...pool(150, 100)].map((w) => [w.dd, w.text]));
  for (const b of v.bench) {
    const w = v.words.find((x) => x.side === 'mine' && !x.motion && x.text === texts.get(b.dd));
    if (w) return { blockId: b.id, word: w };
  }
  return null;
};
/** Dismiss blocks until one can be played, then play it. */
function playOne(r: LaunchDuelRoom, clock: FakeClock, id: string) {
  for (let i = 0; i < 300 && r.viewFor(id)!.phase === 'duel'; i++) {
    const p = playable(r, id);
    if (p) { r.drop(id, p.blockId, p.word.id); return p.word; }
    const [b] = view(r, id).bench;
    if (b) r.dismiss(id, b.id);
    clock.advance(T.benchRefillMs);
  }
  return null;
}

describe('physics', () => {
  it('a half turn is its own inverse and preserves collisions', () => {
    const a: Box = { x: 100, y: 50, w: 72, h: 36, tilt: 20 };
    const b: Box = { x: 150, y: 70, w: 72, h: 36, tilt: -15 };
    const turn = (o: Box) => ({ ...o, ...toOtherSide(o.x, o.y, FIELD) });
    expect(turn(turn(a))).toEqual(a);
    expect(boxesTouch(turn(a), turn(b))).toBe(boxesTouch(a, b));
  });

  it('a flight stays inside the walls, never turns back, and rests without overlapping', () => {
    const random = seeded(4);
    const stuck: Array<Box & { id: number }> = [];
    for (let i = 0; i < 14; i++) {
      const angle = (random() * 2 - 1) * 1.04;
      const box: Box = { x: random() * 393, y: -150, w: 72, h: 36, tilt: random() * 50 - 25 };
      const { corners } = fly(box, Math.sin(angle), Math.cos(angle), stuck, FIELD);
      const { hx, hy } = halfExtents(box);
      corners.forEach((c, k) => {
        expect(c.x).toBeGreaterThanOrEqual(hx - 0.01);
        expect(c.x).toBeLessThanOrEqual(393 - hx + 0.01);
        if (k) expect(c.y).toBeGreaterThanOrEqual(corners[k - 1].y);
      });
      const end = corners.at(-1)!;
      const landed = { ...box, id: i, x: end.x, y: end.y };
      expect(end.y + hy).toBeLessThanOrEqual(315);
      expect(stuck.some((s) => boxesTouch(landed, s))).toBe(false);
      stuck.push(landed);
      expect(connectedToBench(stuck, FIELD).size).toBe(stuck.length);
    }
  });

  it('a floating cluster falls as one rigid piece', () => {
    const b = (id: number, x: number, y: number) => ({ id, x, y, w: 40, h: 40, tilt: 0 });
    const words = [b(1, 50, 295), b(2, 200, 100), b(3, 200, 59)];
    const moved = settle(words, FIELD);
    expect(moved.has(1)).toBe(false);
    expect(moved.get(2)! - moved.get(3)!).toBeCloseTo(41);
    expect(moved.get(2)).toBeGreaterThan(290);
  });
});

describe('words', () => {
  it('never takes two words that read the same', () => {
    const used = new Set<string>();
    const p = [word(1), word(2), { ...word(3), collisionKeys: ['dd:w 1'] }, word(4)];
    expect(takeDistinct(p, 3, used).map((w) => w.dd)).toEqual(['w 1', 'w 2', 'w 4']);
  });
});

describe('the draft', () => {
  it('holds a tile against the other player and replaces a discarded word', () => {
    const { r, clock } = room([HUMAN('a'), HUMAN('b')]);
    expect(view(r, 'a').draft).toEqual([]); // hidden during the intro
    clock.advance(T.introMs);
    const [tile] = view(r, 'a').draft;
    expect(view(r, 'a').draft).toHaveLength(T.wordSetSize);
    r.grab('a', 0, tile.wordId);
    expect(view(r, 'b').draft[0].heldBy).toBe('them');
    r.discard('b', 0, tile.wordId);
    expect(view(r, 'a').draft[0].wordId).toBe(tile.wordId);
    r.discard('a', 0, tile.wordId);
    expect(view(r, 'b').draft[0].wordId).not.toBe(tile.wordId);
    expect(view(r, 'b').draft.some((t) => t.text === tile.text)).toBe(false);
  });

  it('every word showing at the end is in the duel, split evenly', () => {
    const { r, clock } = room([HUMAN('a'), HUMAN('b')]);
    toDuel(clock);
    const { words, pending, overlaps } = r.inspect();
    expect(words.length + pending).toBe(T.wordSetSize);
    expect(words.filter((w) => w.side === 0).length).toBe(words.length / 2);
    expect(words.length / 2).toBeGreaterThanOrEqual(7);
    expect(overlaps).toBe(0);
    expect(view(r, 'a').bench).toHaveLength(T.benchBlocks);
  });
});

describe('the duel', () => {
  it('a match launches the word to the enemy side and marks it correct', () => {
    const { r, clock, marks } = room([HUMAN('a'), HUMAN('b')]);
    toDuel(clock);
    const played = playOne(r, clock, 'a')!;
    const flying = view(r, 'a').words.find((w) => w.id === played.id)!;
    expect(flying.side).toBe('theirs');
    expect(flying.motion?.kind).toBe('fly');
    if (flying.motion?.kind === 'fly') {
      // It leaves from exactly where it sat, turned into the enemy's frame.
      expect(flying.motion.points[0].y).toBeCloseTo(-played.y);
      expect(launchFlightAt(flying.motion.points, Infinity)).toMatchObject({ x: flying.x, y: flying.y });
    }
    expect(view(r, 'b').words.find((w) => w.id === played.id)!.side).toBe('mine');
    expect(marks).toEqual([['a', played.text, true]]);
    // It really crosses: one launch at a board with room lands inside the enemy side.
    expect(flying.y).toBeGreaterThan(0);
    clock.advance(5_000);
    expect(r.isOver).toBe(false);
    expect(view(r, 'b').words.find((w) => w.id === played.id)!.motion).toBeNull();
  });

  it('a wrong drop marks the word dropped on, keeps the block and locks for 1 s', () => {
    const { r, clock, marks } = room([HUMAN('a'), HUMAN('b')]);
    toDuel(clock);
    const v = view(r, 'a');
    const dds = new Map(pool(90).map((w) => [w.text, w.dd]));
    const [block] = v.bench;
    const target = v.words.find((w) => w.side === 'mine' && dds.get(w.text) !== block.dd)!;
    r.drop('a', block.id, target.id);
    expect(marks).toEqual([['a', target.text, false]]);
    expect(view(r, 'a').wrong).toEqual({ seq: 1, wordId: target.id, blockId: block.id });
    r.dismiss('a', block.id); // locked: ignored
    expect(view(r, 'a').bench.some((b) => b.id === block.id)).toBe(true);
    clock.advance(T.wrongLockMs);
    r.dismiss('a', block.id);
    expect(view(r, 'a').bench.some((b) => b.id === block.id)).toBe(false);
  });

  it('cannot match a word on the enemy side', () => {
    const { r, clock, marks } = room([HUMAN('a'), HUMAN('b')]);
    toDuel(clock);
    const theirs = view(r, 'a').words.find((w) => w.side === 'theirs')!;
    r.drop('a', view(r, 'a').bench[0].id, theirs.id);
    expect(marks).toEqual([]);
  });

  it('leaving: the player who left loses, whether buried or with the other side clear', () => {
    const reasons = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { r, clock } = room([HUMAN('a'), HUMAN('b')], seed);
      toDuel(clock);
      r.setAway('b', true);
      let played = 0;
      for (let i = 0; i < 60 && !r.isOver; i++) {
        if (view(r, 'a').words.some((w) => w.side === 'mine') && playOne(r, clock, 'a')) played++;
        clock.advance(3_000);
      }
      const { result } = view(r, 'a');
      expect(result?.winner).toBe('me');
      expect(played).toBeGreaterThan(2);
      reasons.add(result!.reason);
    }
    expect(reasons.has('overLine')).toBe(true);
  }, 60_000);

  it('terminates with no result 15 s after both leave, and a return stops the clock', () => {
    const { r, clock } = room([HUMAN('a'), BOT('z')]);
    toDuel(clock);
    r.setAway('a', true);
    clock.advance(T.bothAwayMs - 1);
    r.setAway('a', false);
    r.setAway('a', true);
    clock.advance(T.bothAwayMs - 1);
    expect(view(r, 'a').result?.reason).not.toBe('terminated');
    clock.advance(1);
    expect(r.isOver).toBe(true);
  });

  it('bot against bot always finishes, keeps the word count constant and reaches overtime', () => {
    let sawOvertime = false;
    const tuning = T as { startFill: number };
    const ownFill = tuning.startFill;
    onTestFinished(() => { tuning.startFill = ownFill; });
    for (let seed = 1; seed <= 30; seed++) {
      // Half the duels start emptier than the game does, so that they last into overtime.
      tuning.startFill = seed % 4 < 2 ? ownFill : 0.4;
      const { r, clock } = room([BOT('x'), BOT('y')], seed);
      toDuel(clock);
      const count = r.inspect().words.length;
      let seconds = 0;
      for (; seconds < 1_800 && !r.isOver; seconds++) {
        clock.advance(1_000);
        expect(r.inspect().words.length).toBe(count);
      }
      sawOvertime ||= view(r, 'x').overtime;
      expect(r.isOver).toBe(true);
      expect(view(r, 'x').result!.reason).toBe('overLine');
    }
    expect(sawOvertime).toBe(true);
  }, 120_000);
});

describe('matchmaking', () => {
  const e = (playerId: string, level: number, joinedAt: number, more: Partial<QueueEntry> = {}): QueueEntry =>
    ({ playerId, level, joinedAt, blocked: new Set(), ...more });
  const ids = (entries: QueueEntry[], now = 100) => formDuels(entries, now, 20_000).map((d) => d.players.map((p) => p.playerId));

  it('pairs the longest-waiting players of the same level only', () => {
    expect(ids([e('c', 3, 3), e('a', 3, 1), e('b', 3, 2)])).toEqual([['a', 'b']]);
    expect(ids([e('a', 3, 1), e('b', 4, 2)], 19_000)).toEqual([]);
  });
  it('never pairs a blocked pair, and gives a bot after the wait', () => {
    expect(ids([e('a', 3, 1), e('b', 3, 2, { blocked: new Set(['a']) })])).toEqual([]);
    expect(ids([e('a', 3, 0)], 20_000)).toEqual([['a']]);
  });
});

describe('the service', () => {
  const rows = (n: number, from: number) => pool(n, from).map((w) => ({ word1: w.text, definition: w.dd, definitionClusters: null }));
  function setup(tester = true) {
    const clock = new FakeClock();
    const applied: unknown[] = [];
    const deps: LaunchDuelDeps = {
      users: { findById: async (id) => ({ isFeatureTester: tester, name: id }) },
      levels: { estimateLevel: async () => 3 },
      words: {
        findWordsAtLevel: async () => rows(90, 0),
        findSharedLearningWords: async () => rows(20, 100),
        findEasiestUnknownWords: async () => rows(100, 130),
        ensureWordCard: async () => 7,
      },
      glossGroups: { findMeaningGroupIds: async () => [] },
      blocks: { isBlockedEitherWay: async () => false },
      marks: { applyMark: async (m) => { applied.push(m); return {} as never; } },
    };
    const service = new LaunchDuelService(deps, clock, seeded(2), 20_000);
    const join = async (id: string) => {
      let last: any = null;
      const conn: LaunchConnection = { send: (ev) => { if (ev.type === 'state') last = ev.view; }, close: () => {} };
      await service.connect(id, conn);
      return { conn, view: () => last };
    };
    const settleAsync = () => new Promise((r) => setTimeout(r, 0));
    return { service, clock, applied, join, settleAsync };
  }

  it('refuses a non-tester', async () => {
    await expect(setup(false).join('a')).rejects.toThrow(/feature testers/);
  });

  it('pairs two players, survives a reconnect, and marks the reading track', async () => {
    const { service, clock, applied, join, settleAsync } = setup();
    const a = await join('a');
    const b = await join('b');
    await service.handle('a', { type: 'queue' });
    expect(a.view().phase).toBe('queue');
    await service.handle('b', { type: 'queue' });
    service.tick();
    await settleAsync();
    expect(a.view()).toMatchObject({ phase: 'intro', room: { opponentName: 'b' } });
    expect(JSON.stringify(a.view())).not.toMatch(/pinyin/i);

    service.disconnect('b', b.conn);
    expect(a.view().room.opponentAway).toBe(true);
    const back = await join('b');
    expect(back.view().phase).toBe('intro');
    expect(a.view().room.opponentAway).toBe(false);

    toDuel(clock);
    const block = a.view().room.bench[0];
    const target = a.view().room.words.find((w: any) => w.side === 'mine');
    await service.handle('a', { type: 'drop', blockId: block.id, wordId: target.id });
    await settleAsync();
    expect(applied[0]).toMatchObject({ userId: 'a', cardId: 7, markType: 'reading' });
  });

  it('gives a lone player an unlabelled bot, and ends 15 s after they leave', async () => {
    const { service, clock, join, settleAsync } = setup();
    const a = await join('a');
    await service.handle('a', { type: 'queue' });
    clock.advance(20_000);
    service.tick();
    await settleAsync();
    expect(a.view().phase).toBe('intro');
    expect(JSON.stringify(a.view())).not.toMatch(/bot/i);
    service.disconnect('a', a.conn);
    clock.advance(T.bothAwayMs);
    expect((await join('a')).view().phase).toBe('idle');
  });

  it('a cancelled search never starts a duel', async () => {
    const { service, join, settleAsync } = setup();
    const a = await join('a');
    const b = await join('b');
    await service.handle('a', { type: 'queue' });
    await service.handle('b', { type: 'queue' });
    service.tick();
    await service.handle('b', { type: 'leaveQueue' }); // while the words load
    await settleAsync();
    expect(b.view().phase).toBe('idle');
    expect(a.view().phase).toBe('queue');
  });
});
