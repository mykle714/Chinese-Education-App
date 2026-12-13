import { describe, it, expect, beforeEach } from 'vitest';
import { ImposterRoom, type RoomClock, type RoomHooks, type RoomPlayer, BOT_EMIT_DELAY_MS, mostVotedSeats, botWordChoices } from '../services/imposter/ImposterRoom.js';
import {
  IMPOSTER_GUESS_MS,
  IMPOSTER_ROLES_MS,
  IMPOSTER_TURN_MS,
  IMPOSTER_VOTE_MS,
} from '../contracts/imposter.js';
import type { ImposterObject } from '../services/imposter/objectList.zh.js';

/**
 * The Imposter room state machine (docs/IMPOSTER_GAME.md § 2, § 8), on a fake clock.
 * Pure: no sockets, no database.
 */

/** A deterministic clock: timers fire only when `advance` passes them, in time order. */
class FakeClock implements RoomClock {
  t = 1_000_000;
  private seq = 0;
  private timers = new Map<number, { at: number; fn: () => void }>();
  now() {
    return this.t;
  }
  setTimeout(fn: () => void, ms: number) {
    const id = ++this.seq;
    this.timers.set(id, { at: this.t + ms, fn });
    return id;
  }
  clearTimeout(h: unknown) {
    this.timers.delete(h as number);
  }
  advance(ms: number) {
    const end = this.t + ms;
    for (;;) {
      let next: [number, { at: number; fn: () => void }] | null = null;
      for (const e of this.timers) if (e[1].at <= end && (!next || e[1].at < next[1].at || (e[1].at === next[1].at && e[0] < next[0]))) next = e;
      if (!next) break;
      this.timers.delete(next[0]);
      this.t = next[1].at;
      next[1].fn();
    }
    this.t = end;
  }
}

/** A seeded RNG (mulberry32) so roles and order are reproducible. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBJECT: ImposterObject = { word: '杯子', level: 1, hints: ['茶', '水'] };

function humans(n: number): RoomPlayer[] {
  return Array.from({ length: n }, (_, i) => ({ playerId: `u${i}`, name: `P${i}`, isBot: false }));
}
function withBots(h: number): RoomPlayer[] {
  return [...humans(h), ...Array.from({ length: 7 - h }, (_, i) => ({ playerId: `bot:${i + 1}`, name: `Bot ${i + 1}`, isBot: true }))];
}

let clock: FakeClock;
let events: { event: string; data: Record<string, unknown> }[];
let playAgainCalls: string[][];
let emptied: number;

function makeRoom(players: RoomPlayer[], seed = 1) {
  const hooks: RoomHooks = {
    changed: () => {},
    playAgain: (_r, ids) => playAgainCalls.push(ids),
    empty: () => {
      emptied++;
    },
    log: (event, data) => events.push({ event, data }),
  };
  const room = new ImposterRoom({
    roomId: 'r1',
    language: 'zh',
    level: 1,
    players,
    object: OBJECT,
    warnPhrases: ['cup'],
    clock,
    rng: seeded(seed),
    hooks,
  });
  room.start();
  return room;
}

/** playerId of whoever's turn it is. */
function turnPlayer(room: ImposterRoom, players: RoomPlayer[]): string {
  const v = room.viewFor(players[0].playerId)!;
  return players[v.turn!.seat].playerId;
}

/** Play every turn by submitting a valid word. */
function playAllTurns(room: ImposterRoom, players: RoomPlayer[]) {
  clock.advance(IMPOSTER_ROLES_MS);
  for (let i = 0; i < 14; i++) {
    expect(room.phase).toBe('turns');
    expect(room.emit(turnPlayer(room, players), '杯').ok).toBe(true);
  }
}

beforeEach(() => {
  clock = new FakeClock();
  events = [];
  playAgainCalls = [];
  emptied = 0;
});

describe('roles and secrets', () => {
  it('deals 5 crew and 2 imposters; crew see the target, imposters see the hint and each other', () => {
    const players = humans(7);
    const room = makeRoom(players);
    const views = players.map((p) => room.viewFor(p.playerId)!);
    const imposters = views.filter((v) => v.myRole === 'imposter');
    expect(imposters).toHaveLength(2);
    for (const v of views) {
      if (v.myRole === 'crew') {
        expect(v.target).toBe('杯子');
        expect(v.hint).toBeNull();
        expect(v.warnPhrases).toEqual(['cup']);
        // A crew member knows only their own role.
        expect(v.seats.filter((s) => s.role !== null).map((s) => s.seat)).toEqual([v.mySeat]);
      } else {
        expect(v.target).toBeNull();
        expect(OBJECT.hints).toContain(v.hint);
        expect(v.warnPhrases).toEqual([]);
        expect(v.seats.filter((s) => s.role === 'imposter')).toHaveLength(2);
      }
    }
    // Both imposters see the same hint word.
    expect(new Set(imposters.map((v) => v.hint)).size).toBe(1);
  });
});

describe('turns (§ 2b)', () => {
  it('refuses rule-breaking words and out-of-turn emits', () => {
    const players = humans(7);
    const room = makeRoom(players);
    clock.advance(IMPOSTER_ROLES_MS);
    const me = turnPlayer(room, players);
    const other = players.find((p) => p.playerId !== me)!.playerId;
    expect(room.emit(other, '茶').ok).toBe(false);
    expect(room.emit(me, '杯子')).toEqual({ ok: false, problem: 'isTarget' });
    expect(room.emit(me, '杯子套')).toEqual({ ok: false, problem: 'containsTarget' });
    expect(room.emit(me, 'cup')).toEqual({ ok: false, problem: 'notChinese' });
    expect(room.emit(me, '一二三四五')).toEqual({ ok: false, problem: 'tooLong' });
    expect(room.emit(me, '杯').ok).toBe(true);
  });

  it('on timeout emits the box value, else its last non-empty value, else an auto-emit', () => {
    const players = humans(7);
    const room = makeRoom(players);
    clock.advance(IMPOSTER_ROLES_MS);

    // 1: the current value.
    let me = turnPlayer(room, players);
    room.setDraft(me, '茶杯');
    clock.advance(IMPOSTER_TURN_MS);
    // 2: cleared box → the last non-empty value.
    me = turnPlayer(room, players);
    room.setDraft(me, '玻璃');
    room.setDraft(me, '');
    clock.advance(IMPOSTER_TURN_MS);
    // 3: never typed → an auto-emit from the hint list.
    clock.advance(IMPOSTER_TURN_MS);
    // 4: rule-breaking text at timeout → an auto-emit.
    me = turnPlayer(room, players);
    room.setDraft(me, '杯子');
    clock.advance(IMPOSTER_TURN_MS);

    const words = room.viewFor('u0')!.emitted.map((e) => e.word);
    expect(words[0]).toBe('茶杯');
    expect(words[1]).toBe('玻璃');
    expect(OBJECT.hints).toContain(words[2]);
    expect(OBJECT.hints).toContain(words[3]);
    // The board never marks an auto-emit.
    expect(Object.keys(room.viewFor('u0')!.emitted[2])).toEqual(['seat', 'round', 'word']);
  });

  it('plays a bot turn and an AFK turn for them', () => {
    const players = withBots(1);
    const room = makeRoom(players);
    clock.advance(IMPOSTER_ROLES_MS);
    // Let every bot/AFK turn run; only u0's turn needs a human.
    room.leave('u0');
    clock.advance(BOT_EMIT_DELAY_MS[1] * 14);
    const emits = events.filter((e) => e.event === 'emit');
    expect(emits).toHaveLength(14);
    // Every turn was auto-emitted from the hint list (bots and the AFK seat alike).
    expect(emits.every((e) => e.data.auto === true && OBJECT.hints.includes(e.data.word as string))).toBe(true);
    // With no present human, the bots press Ready on their own.
    expect(room.phase).not.toBe('turns');
  });
});

describe('discussion (§ 2c)', () => {
  it('ends at 5 Ready presses', () => {
    const players = humans(7);
    const room = makeRoom(players);
    playAllTurns(room, players);
    expect(room.phase).toBe('discussion');
    for (let i = 0; i < 4; i++) room.pressReady(players[i].playerId);
    expect(room.phase).toBe('discussion');
    room.pressReady(players[4].playerId);
    expect(room.phase).toBe('vote');
  });

  it('needs a majority of PRESENT players while anyone is AFK', () => {
    const players = humans(7);
    const room = makeRoom(players);
    playAllTurns(room, players);
    room.leave('u6');
    room.leave('u5');
    expect(room.readyNeeded()).toBe(3); // 5 present → 3
    for (let i = 0; i < 3; i++) room.pressReady(players[i].playerId);
    expect(room.phase).toBe('vote');
  });

  it('bots wait for a human before pressing Ready', () => {
    const players = withBots(1);
    const room = makeRoom(players);
    clock.advance(IMPOSTER_ROLES_MS);
    while (room.phase === 'turns') {
      if (turnPlayer(room, players) === 'u0') room.emit('u0', '杯');
      else clock.advance(250);
    }
    expect(room.phase).toBe('discussion');
    clock.advance(60_000);
    expect(room.phase).toBe('discussion');
    room.pressReady('u0');
    clock.advance(5_000);
    expect(room.phase).toBe('vote');
  });
});

describe('vote (§ 2d) and guess (§ 2e)', () => {
  function toVote(seed = 1) {
    const players = humans(7);
    const room = makeRoom(players, seed);
    playAllTurns(room, players);
    for (let i = 0; i < 5; i++) room.pressReady(players[i].playerId);
    const views = players.map((p) => room.viewFor(p.playerId)!);
    const imposterSeats = views.filter((v) => v.myRole === 'imposter').map((v) => v.mySeat);
    const crewSeats = views.filter((v) => v.myRole === 'crew').map((v) => v.mySeat);
    return { room, players, imposterSeats, crewSeats };
  }

  it('waits for the timer even when every vote is in; votes are live and changeable', () => {
    const { room, players, crewSeats } = toVote();
    for (const p of players) room.castVote(p.playerId, crewSeats[0]);
    room.castVote(players[0].playerId, crewSeats[1]); // changed
    expect(room.phase).toBe('vote');
    expect(room.viewFor('u3')!.vote!.votes.find((v) => v.voter === 0)!.target).toBe(crewSeats[1]);
    clock.advance(IMPOSTER_VOTE_MS);
    expect(room.phase).toBe('results');
    const v = room.viewFor('u0')!;
    expect(v.result).toEqual({ winner: 'imposters', reason: 'votedCrew' });
    expect(v.chatsMerged).toBe(true);
    // Results reveal everything to everyone.
    expect(v.target).toBe('杯子');
    expect(v.seats.every((s) => s.role !== null)).toBe(true);
  });

  it('no votes → imposters win', () => {
    const { room } = toVote();
    clock.advance(IMPOSTER_VOTE_MS);
    expect(room.viewFor('u0')!.result).toEqual({ winner: 'imposters', reason: 'noVotes' });
  });

  it('a tie runs off between the tied seats only', () => {
    const { room, players, crewSeats } = toVote();
    room.castVote(players[0].playerId, crewSeats[0]);
    room.castVote(players[1].playerId, crewSeats[1]);
    clock.advance(IMPOSTER_VOTE_MS);
    const vote = room.viewFor('u0')!.vote!;
    expect(room.phase).toBe('vote');
    expect(vote.runoff).toBe(1);
    expect(vote.candidates).toEqual([crewSeats[0], crewSeats[1]].sort((a, b) => a - b));
    // A vote for someone outside the runoff is refused.
    const outsider = [0, 1, 2, 3, 4, 5, 6].find((s) => !vote.candidates.includes(s))!;
    expect(room.castVote('u2', outsider).ok).toBe(false);
  });

  it('a caught present imposter guesses: right → imposters, wrong → crew', () => {
    for (const [word, winner, reason] of [
      ['杯子', 'imposters', 'guessRight'],
      ['茶', 'crew', 'guessWrong'],
    ] as const) {
      clock = new FakeClock();
      const { room, players, imposterSeats } = toVote();
      for (const p of players) room.castVote(p.playerId, imposterSeats[0]);
      clock.advance(IMPOSTER_VOTE_MS);
      expect(room.phase).toBe('guess');
      expect(room.viewFor('u0')!.chatsMerged).toBe(true);
      const guesser = players[imposterSeats[0]].playerId;
      const other = players[imposterSeats[1]].playerId;
      expect(room.submitGuess(other, '杯子').ok).toBe(false); // only the caught imposter guesses
      expect(room.submitGuess(guesser, word).ok).toBe(true);
      expect(room.viewFor('u0')!.result).toEqual({ winner, reason });
    }
  });

  it('a guess timeout → crew wins', () => {
    const { room, players, imposterSeats } = toVote();
    for (const p of players) room.castVote(p.playerId, imposterSeats[0]);
    clock.advance(IMPOSTER_VOTE_MS + IMPOSTER_GUESS_MS);
    expect(room.viewFor('u0')!.result).toEqual({ winner: 'crew', reason: 'guessTimeout' });
  });

  it('a caught AFK imposter gets no guess → crew wins; AFK seats cast no vote', () => {
    const { room, players, imposterSeats } = toVote();
    const away = players[imposterSeats[0]].playerId;
    room.castVote(away, imposterSeats[1]);
    room.leave(away);
    expect(room.viewFor('u0')!.vote!.votes.some((v) => v.voter === imposterSeats[0])).toBe(false);
    expect(room.castVote(away, imposterSeats[1]).ok).toBe(false);
    for (const p of players) if (p.playerId !== away) room.castVote(p.playerId, imposterSeats[0]);
    clock.advance(IMPOSTER_VOTE_MS);
    expect(room.viewFor('u0')!.result).toEqual({ winner: 'crew', reason: 'imposterAway' });
  });
});

describe('chat (§ 2f)', () => {
  it('keeps the imposter channel from the crew until the merge', () => {
    const players = humans(7);
    const room = makeRoom(players);
    const imposter = players.find((p) => room.viewFor(p.playerId)!.myRole === 'imposter')!.playerId;
    const crew = players.find((p) => room.viewFor(p.playerId)!.myRole === 'crew')!.playerId;
    room.postChat(imposter, 'secret', 'imposter');
    clock.advance(1_000);
    room.postChat(crew, 'hello', 'imposter'); // crew cannot post there: goes global
    expect(room.viewFor(crew)!.chat.map((m) => m.text)).toEqual(['hello']);
    expect(room.viewFor(imposter)!.chat.map((m) => m.text)).toEqual(['secret', 'hello']);
  });
});

describe('the open room (§ 2g)', () => {
  it('refills once every remaining human pressed Play again; empties when all leave', () => {
    const players = humans(7);
    const room = makeRoom(players);
    playAllTurns(room, players);
    for (let i = 0; i < 5; i++) room.pressReady(players[i].playerId);
    clock.advance(IMPOSTER_VOTE_MS);
    expect(room.phase).toBe('results');
    room.leave('u6');
    for (let i = 0; i < 5; i++) room.pressPlayAgain(players[i].playerId);
    expect(playAgainCalls).toHaveLength(0);
    room.pressPlayAgain('u5');
    expect(room.phase).toBe('refill');
    expect(playAgainCalls[0].sort()).toEqual(['u0', 'u1', 'u2', 'u3', 'u4', 'u5']);
  });

  it('an all-left open room reports empty', () => {
    const players = withBots(1);
    const room = makeRoom(players);
    room.leave('u0'); // AFK mid-game
    clock.advance(10 * 60_000); // bots + the AFK seat play it out; no votes → results
    expect(room.phase).toBe('results');
    expect(emptied).toBe(1);
  });
});

describe('bot voting (owner, 2026-12-12)', () => {
  it('follows the most-voted seat, all tied leaders offered, ignoring its own vote', () => {
    const votes = new Map([[0, 3], [1, 3], [2, 5], [4, 5], [6, 2]]);
    expect(mostVotedSeats(votes, 6, [0, 1, 2, 3, 4, 5])).toEqual([3, 5]);
    // Its own vote does not count: bot 2 sees seat 3 alone in the lead.
    expect(mostVotedSeats(votes, 2, [0, 1, 2, 3, 4, 5])).toEqual([3]);
    // Only allowed choices count (an imposter bot never follows the crowd onto its partner).
    expect(mostVotedSeats(votes, 6, [0, 1, 2, 4, 5])).toEqual([5]);
    expect(mostVotedSeats(new Map(), 6, [0, 1])).toEqual([]);
  });

  it('bots vote first at random and never for themselves', () => {
    const players = withBots(1);
    const room = makeRoom(players, 7);
    clock.advance(IMPOSTER_ROLES_MS);
    while (room.phase === 'turns') {
      if (turnPlayer(room, players) === 'u0') room.emit('u0', '杯');
      else clock.advance(250);
    }
    room.pressReady('u0');
    while (room.phase === 'discussion') clock.advance(100);
    expect(room.phase).toBe('vote');
    clock.advance(IMPOSTER_VOTE_MS - 500); // past every bot's vote and reconsider, before the timer
    const v = room.viewFor('u0')!.vote!;
    expect(v.votes.length).toBe(6); // every bot voted
    expect(v.votes.every((x) => x.voter !== x.target)).toBe(true);
  });
});

describe('bot words (owner, 2026-12-12)', () => {
  it('prefers hint words not yet emitted; repeats only as a fallback, least-used first', () => {
    expect(botWordChoices(['茶', '水', '杯'], ['玻璃', '茶'])).toEqual(['水', '杯']);
    expect(botWordChoices(['茶', '水'], ['茶', '水', '茶'])).toEqual(['水']);
    expect(botWordChoices(['茶', '水'], ['茶', '水'])).toEqual(['茶', '水']);
  });

  it('a board of bots emits every hint word before repeating one', () => {
    const room = makeRoom(withBots(0), 3);
    clock.advance(IMPOSTER_ROLES_MS + BOT_EMIT_DELAY_MS[1] * 14);
    expect(room.phase).not.toBe('turns');
    const words = events.filter((e) => e.event === 'emit').map((e) => e.data.word as string);
    expect(words).toHaveLength(14);
    // OBJECT has 2 hints: each pair of turns uses both before either repeats a third time.
    for (let i = 0; i + 1 < words.length; i += 2) expect(new Set(words.slice(i, i + 2)).size).toBe(2);
  });
});
