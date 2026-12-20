import {
  LAUNCH_TUNING as T,
  launchFallY,
  launchFlightAt,
  launchWordBox,
  type LaunchEndReason,
  type LaunchPathPoint,
  type LaunchPhase,
  type LaunchRoomView,
} from '../../contracts/launchDuel.js';
import { botDismissDelay, botMatchDelay, chooseBotMove } from './bot.js';
import { boxesTouch, fillSide, fly, halfExtents, overPartition, settle, toOtherSide, type Box, type FieldSize } from './physics.js';
import { shuffled, takeDistinct, type LaunchWord } from './words.js';

/**
 * LaunchDuelRoom — one duel's state machine: intro → draft → countdown → duel → over
 * (docs/LAUNCH_GAME.md § 2–§ 5, § 8, § 9).
 *
 * LAYER: service internals, in memory. No sockets and no database: it reports through `hooks`.
 *
 * TIME. Nothing polls. Everything that will happen (a landing, a block arriving, a phase ending, a
 * bot's move) has a due time; one timer is armed for the earliest, and `advance` plays every due
 * event in time order AT its own due time. A late timer therefore changes nothing.
 *
 * MOVEMENT. A flight's whole path is computed the moment it starts. If the side it is heading for
 * changes meanwhile, the rest of the path is recomputed from where the word is (`rerouteFlights`).
 * A falling word's x/y are already its resting place; `motion` only describes the way there, so
 * it supports others at once but cannot be matched until it has arrived.
 *
 * Seats are 0 and 1; each word's position is in the frame of the side it is on or flying to.
 */
export interface RoomClock {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface LaunchPlayer {
  playerId: string;
  name: string;
  isBot: boolean;
}

export interface RoomHooks {
  /** Something a player can see changed. */
  onChange(): void;
  /** A human matched or misplaced a word. */
  onMark(playerId: string, word: string, isCorrect: boolean): void;
  onOver(reason: LaunchEndReason): void;
}

export type Seat = 0 | 1;
const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);
const SEATS: readonly Seat[] = [0, 1];

type Motion =
  | { kind: 'fly'; points: LaunchPathPoint[]; dirXs: number[]; dirY: number; speed: number; landAt: number }
  | { kind: 'fall'; fromY: number; start: number; end: number };

interface FieldWord extends Box {
  id: number;
  word: LaunchWord;
  side: Seat;
  font: number;
  matches: number;
  overtime: boolean;
  motion: Motion | null;
}

/** A word in the duel that has not dropped yet. */
interface PendingWord {
  id: number;
  word: LaunchWord;
  overtime: boolean;
}

interface SeatState {
  bench: Array<{ id: number; wordId: number; dd: string }>;
  /** Word ids still to be dealt from the current shuffle. */
  bag: number[];
  nextBlockAt: number | null;
  lockedUntil: number;
  wrong: LaunchRoomView['wrong'];
  matches: number;
  away: boolean;
  botActsAt: number | null;
}

interface DraftTile {
  id: number;
  word: LaunchWord;
  held: Seat | null;
}

const FIELD: FieldSize = { width: T.fieldWidth, height: T.sideHeight };

export class LaunchDuelRoom {
  private phase: Exclude<LaunchPhase, 'idle' | 'queue'> = 'intro';
  private phaseEndsAt: number | null;
  private nextId = 1;
  private tiles: DraftTile[];
  /** Every collision key ever used in this duel. */
  private readonly usedKeys = new Set<string>();
  private readonly words = new Map<number, FieldWord>();
  private pending: PendingWord[] = [];
  private overtime = false;
  private overtimeSpawns = 0;
  private bothAwayAt: number | null = null;
  private result: { winner: Seat | null; reason: LaunchEndReason; wordId: number | null } | null = null;
  private timer: unknown = null;
  private disposed = false;
  private readonly seats: [SeatState, SeatState];

  constructor(
    readonly roomId: string,
    private readonly players: readonly [LaunchPlayer, LaunchPlayer],
    readonly level: number,
    /** Shuffled draft words; consumed as tiles are dealt and discarded. */
    private readonly draftPool: LaunchWord[],
    /** Overtime words, best first (docs § 5). */
    private readonly overtimePool: LaunchWord[],
    private readonly hooks: RoomHooks,
    private readonly clock: RoomClock,
    private readonly random: () => number = Math.random,
  ) {
    const seat = (): SeatState => ({
      bench: [], bag: [], nextBlockAt: null, lockedUntil: 0, wrong: null, matches: 0, away: false, botActsAt: null,
    });
    this.seats = [seat(), seat()];
    this.tiles = takeDistinct(draftPool, T.wordSetSize, this.usedKeys).map((word) => ({ id: this.nextId++, word, held: null }));
    this.phaseEndsAt = clock.now() + T.introMs;
    this.arm();
  }

  // ── Players ───────────────────────────────────────────────────────────────────────────

  get isOver(): boolean {
    return this.phase === 'over';
  }

  get humanIds(): string[] {
    return this.players.filter((p) => !p.isBot).map((p) => p.playerId);
  }

  private seatOf(playerId: string): Seat | null {
    const i = this.players.findIndex((p) => p.playerId === playerId);
    return i === 0 || i === 1 ? i : null;
  }

  /** A player left (or backgrounded the app), or came back. Their side simply stops acting. */
  setAway(playerId: string, away: boolean): void {
    const seat = this.seatOf(playerId);
    if (seat === null || this.isOver || this.seats[seat].away === away) return;
    this.act((now) => {
      this.seats[seat].away = away;
      if (away) for (const tile of this.tiles) if (tile.held === seat) tile.held = null;
      // A bot does not count as present, so leaving a bot duel starts the same clock.
      const nobody = SEATS.every((s) => this.players[s].isBot || this.seats[s].away);
      this.bothAwayAt = nobody ? (this.bothAwayAt ?? now + T.bothAwayMs) : null;
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== null) this.clock.clearTimeout(this.timer);
    this.timer = null;
  }

  // ── Player actions ────────────────────────────────────────────────────────────────────
  // An action that is not allowed changes nothing; the snapshot that follows corrects the client.

  grab(playerId: string, slot: number, wordId: number): void {
    this.seatAct(playerId, 'draft', (seat) => {
      const tile = this.tiles[slot];
      if (!tile || tile.id !== wordId || tile.held !== null) return;
      for (const t of this.tiles) if (t.held === seat) t.held = null;
      tile.held = seat;
    });
  }

  release(playerId: string, slot: number): void {
    this.seatAct(playerId, 'draft', (seat) => {
      const tile = this.tiles[slot];
      if (tile?.held === seat) tile.held = null;
    });
  }

  /** Discard a tile; a new word takes its place. A discarded word never comes back. */
  discard(playerId: string, slot: number, wordId: number): void {
    this.seatAct(playerId, 'draft', (seat) => {
      const tile = this.tiles[slot];
      if (!tile || tile.id !== wordId || tile.held !== seat) return;
      const [word] = takeDistinct(this.draftPool, 1, this.usedKeys);
      if (word) this.tiles[slot] = { id: this.nextId++, word, held: null };
      else tile.held = null; // nothing left to replace it with
    });
  }

  dismiss(playerId: string, blockId: number): void {
    this.seatAct(playerId, 'duel', (seat, now) => {
      if (this.isLocked(seat, now)) return;
      this.takeBlock(seat, blockId, now);
    });
  }

  /** Drop a block on a word of this player's own side: a match, or a wrong drop and a lock. */
  drop(playerId: string, blockId: number, wordId: number): void {
    this.seatAct(playerId, 'duel', (seat, now) => {
      if (this.isLocked(seat, now)) return;
      const state = this.seats[seat];
      const block = state.bench.find((b) => b.id === blockId);
      const word = this.words.get(wordId);
      if (!block || !word || word.side !== seat || !this.isResting(word, now)) return;
      if (block.wordId !== wordId) {
        state.lockedUntil = now + T.wrongLockMs;
        state.wrong = { seq: (state.wrong?.seq ?? 0) + 1, wordId, blockId };
        this.mark(seat, word.word.text, false);
        return;
      }
      this.takeBlock(seat, blockId, now);
      state.matches += 1;
      this.mark(seat, word.word.text, true);
      this.match(word, seat, now);
    });
  }

  private mark(seat: Seat, word: string, isCorrect: boolean): void {
    if (!this.players[seat].isBot) this.hooks.onMark(this.players[seat].playerId, word, isCorrect);
  }

  private isLocked(seat: Seat, now: number): boolean {
    return now < this.seats[seat].lockedUntil;
  }

  private isResting(word: FieldWord, now: number): boolean {
    return word.motion === null || (word.motion.kind === 'fall' && now >= word.motion.end);
  }

  // ── Matching ──────────────────────────────────────────────────────────────────────────

  /** The matched word launches at the enemy, or on its last match despawns and is replaced there. */
  private match(word: FieldWord, seat: Seat, now: number): void {
    const enemy = other(seat);
    word.matches += 1;
    if (word.matches >= T.matchesToDespawn) {
      this.words.delete(word.id);
      this.sideChanged(seat, now);
      this.spawn(enemy, now);
      return;
    }
    Object.assign(word, toOtherSide(word.x, word.y, FIELD), { side: enemy, tilt: this.randomTilt() });
    if (word.overtime) this.resize(word, word.font * T.overtimeMatchGrowth);
    const angle = (this.random() * 2 - 1) * T.launchConeDeg * (Math.PI / 180);
    this.startFlight(word, Math.sin(angle), Math.cos(angle), T.flightSpeed, now);
    this.sideChanged(seat, now);
  }

  private randomTilt(): number {
    return (this.random() * 2 - 1) * T.maxTiltDeg;
  }

  /** Set a word's size, never wider than the field can hold. */
  private resize(word: FieldWord, font: number): void {
    const capped = Math.min(font, (T.fieldWidth * 0.85) / [...word.word.text].length);
    Object.assign(word, { font: capped }, launchWordBox(word.word.text, capped));
  }

  /** The next word of the set drops onto `side`. An empty set opens an overtime batch first. */
  private spawn(side: Seat, now: number): void {
    if (this.pending.length === 0) this.openOvertimeBatch();
    const next = this.pending.shift();
    if (!next) return;
    const word: FieldWord = {
      ...next, side, matches: 0, motion: null, font: 0, x: 0, y: 0, w: 0, h: 0, tilt: this.randomTilt(),
    };
    this.resize(word, T.fontSize * (next.overtime ? T.overtimeSpawnGrowth ** ++this.overtimeSpawns : 1));
    const { hx, hy } = halfExtents(word);
    word.x = hx + this.random() * Math.max(0, T.fieldWidth - 2 * hx);
    word.y = -hy;
    this.words.set(word.id, word);
    this.startFlight(word, 0, 1, T.dropSpeed, now);
  }

  /**
   * Overtime words come in batches whose definitions enter both bags at once, so a new definition
   * does not point at the word that just dropped.
   */
  private openOvertimeBatch(): void {
    this.overtime = true;
    for (const word of takeDistinct(this.overtimePool, T.overtimeBatch, this.usedKeys)) {
      const id = this.nextId++;
      this.pending.push({ id, word, overtime: true });
      for (const { bag } of this.seats) bag.splice(Math.floor(this.random() * (bag.length + 1)), 0, id);
    }
  }

  // ── Movement ──────────────────────────────────────────────────────────────────────────

  private stuckOn(side: Seat): FieldWord[] {
    return [...this.words.values()].filter((w) => w.side === side && w.motion?.kind !== 'fly');
  }

  /** Compute the path from the word's current x/y and set it flying; x/y become the landing spot. */
  private startFlight(word: FieldWord, dirX: number, dirY: number, speed: number, now: number, flown?: { points: LaunchPathPoint[]; dirXs: number[] }): void {
    // Not itself: a word starting its flight already belongs to the side it is heading for.
    const obstacles = this.stuckOn(word.side).filter((w) => w !== word);
    const { corners } = fly(word, dirX, dirY, obstacles, FIELD);
    const points = corners.map((c) => ({ x: c.x, y: c.y, t: now + (c.distance / speed) * 1000 }));
    const end = points[points.length - 1];
    word.motion = {
      kind: 'fly',
      points: [...(flown?.points ?? []), ...points],
      dirXs: [...(flown?.dirXs ?? []), ...corners.map((c) => c.dirX)],
      dirY,
      speed,
      landAt: end.t,
    };
    word.x = end.x;
    word.y = end.y;
  }

  /** What rests on `side` changed: drop the unsupported words, then correct incoming flights. */
  private sideChanged(side: Seat, now: number): void {
    const stuck = this.stuckOn(side);
    for (const [id, y] of settle(stuck, FIELD)) {
      const word = this.words.get(id);
      if (!word || y <= word.y) continue;
      const fromY = word.motion?.kind === 'fall' ? launchFallY(word.motion, word.y, now) : word.y;
      word.y = y;
      word.motion = { kind: 'fall', fromY, start: now, end: now + Math.sqrt((2 * (y - fromY)) / T.fallGravity) * 1000 };
    }
    for (const word of this.words.values()) {
      const m = word.motion;
      if (word.side !== side || m?.kind !== 'fly') continue;
      const at = launchFlightAt(m.points, now);
      const flown = { points: m.points.slice(0, at.segment + 1), dirXs: m.dirXs.slice(0, at.segment + 1) };
      word.x = at.x;
      word.y = at.y;
      this.startFlight(word, m.dirXs[at.segment], m.dirY, m.speed, now, flown);
    }
  }

  /** A flight arrived. Coming to rest across the partition loses the duel for that side. */
  private land(word: FieldWord, now: number): void {
    word.motion = null;
    if (overPartition(word)) {
      this.finish(other(word.side), 'overLine', word.id);
      return;
    }
    this.sideChanged(word.side, now);
  }

  // ── The bench ─────────────────────────────────────────────────────────────────────────

  /** Remove a block from the bench and schedule the next arrival. */
  private takeBlock(seat: Seat, blockId: number, now: number): void {
    const state = this.seats[seat];
    const i = state.bench.findIndex((b) => b.id === blockId);
    if (i < 0) return;
    state.bench.splice(i, 1);
    state.nextBlockAt ??= now + T.benchRefillMs;
  }

  /**
   * Deal one block from the player's bag: the dds of every word still in the duel, shuffled,
   * dealt out, then refilled. Nothing steers it toward playable words (owner). A word that has
   * despawned, or whose block is already on the bench, is skipped.
   */
  private dealBlock(seat: Seat): void {
    const state = this.seats[seat];
    const live = new Map<number, LaunchWord>();
    for (const w of this.words.values()) live.set(w.id, w.word);
    for (const p of this.pending) live.set(p.id, p.word);
    for (const b of state.bench) live.delete(b.wordId);
    for (let refills = 0; refills < 2; refills++) {
      while (state.bag.length > 0) {
        const wordId = state.bag.pop()!;
        const word = live.get(wordId);
        if (!word) continue;
        state.bench.push({ id: this.nextId++, wordId, dd: word.dd });
        return;
      }
      state.bag = shuffled([...live.keys()], this.random);
    }
  }

  // ── Phases ────────────────────────────────────────────────────────────────────────────

  private endPhase(now: number): void {
    if (this.phase === 'intro') {
      this.phase = 'draft';
      this.phaseEndsAt = now + T.draftMs;
      this.scheduleBots(now, () => T.draftMs * (0.2 + this.random() * 0.3));
    } else if (this.phase === 'draft') {
      this.layOutBoard();
      this.phase = 'countdown';
      this.phaseEndsAt = now + T.countdownMs;
      for (const state of this.seats) state.botActsAt = null;
    } else if (this.phase === 'countdown') {
      this.phase = 'duel';
      this.phaseEndsAt = null;
      this.scheduleBots(now, () => botMatchDelay(this.level, this.random));
    }
  }

  /** Deal the drafted set: the same number of words to each side, the rest waiting to drop. */
  private layOutBoard(): void {
    const set = shuffled(this.tiles, this.random).map(({ id, word }) => ({ id, word, overtime: false }));
    this.tiles = [];
    const half = Math.floor(set.length / 2);
    const boxes = (list: PendingWord[]) =>
      list.map((p) => ({ ...p, tilt: this.randomTilt(), font: T.fontSize, ...launchWordBox(p.word.text, T.fontSize) }));
    const placed = [set.slice(0, half), set.slice(half)].map((list) => fillSide(boxes(list), T.startFill, FIELD, this.random));
    // An equal start: the side that fitted more gives its last ones back (nothing rests on them).
    const count = Math.min(placed[0].length, placed[1].length);
    for (const side of SEATS) {
      for (const w of placed[side].slice(0, count)) this.words.set(w.id, { ...w, side, matches: 0, motion: null });
    }
    this.pending = set.filter((p) => !this.words.has(p.id));
    for (const seat of SEATS) for (let i = 0; i < T.benchBlocks; i++) this.dealBlock(seat);
  }

  private finish(winner: Seat | null, reason: LaunchEndReason, wordId: number | null = null): void {
    if (this.isOver) return;
    this.phase = 'over';
    this.phaseEndsAt = null;
    this.result = { winner, reason, wordId };
    this.hooks.onOver(reason);
  }

  /**
   * The opponent has left and this side is empty: nothing can ever move again, so whoever left
   * loses (docs § 3b). Clearing a side is otherwise not a win.
   */
  private checkAbandoned(): void {
    if (this.phase !== 'duel') return;
    for (const seat of SEATS) {
      if (!this.seats[seat].away || this.seats[other(seat)].away) continue;
      const words = [...this.words.values()];
      if (words.every((w) => w.side === seat && w.motion?.kind !== 'fly')) this.finish(other(seat), 'abandoned');
    }
  }

  // ── Bots ──────────────────────────────────────────────────────────────────────────────

  private scheduleBots(now: number, delay: () => number): void {
    for (const seat of SEATS) if (this.players[seat].isBot) this.seats[seat].botActsAt = now + delay();
  }

  private botAct(seat: Seat, now: number): void {
    const { playerId } = this.players[seat];
    const state = this.seats[seat];
    if (this.phase === 'draft') {
      // It throws out a word or two, like a person in a hurry.
      const slot = Math.floor(this.random() * this.tiles.length);
      const tile = this.tiles[slot];
      if (tile && tile.held === null) {
        tile.held = seat;
        this.discard(playerId, slot, tile.id);
      }
      state.botActsAt = now + T.draftMs * (0.35 + this.random() * 0.3);
      return;
    }
    if (this.phase !== 'duel') {
      state.botActsAt = null;
      return;
    }
    const resting = this.stuckOn(seat).filter((w) => this.isResting(w, now)).map((w) => w.id);
    const move = chooseBotMove(state.bench, resting, this.random);
    if (move.kind === 'drop') this.drop(playerId, move.blockId, move.wordId);
    if (move.kind === 'dismiss') this.dismiss(playerId, move.blockId);
    state.botActsAt = now + (move.kind === 'drop' ? botMatchDelay(this.level, this.random) : botDismissDelay(this.random));
  }

  // ── The event loop ────────────────────────────────────────────────────────────────────

  /** The earliest thing due, as [time, what to do at that time]. */
  private nextDue(): [number, (now: number) => void] | null {
    if (this.isOver) return null;
    const due: Array<[number, (now: number) => void]> = [];
    if (this.phaseEndsAt !== null) due.push([this.phaseEndsAt, (now) => this.endPhase(now)]);
    if (this.bothAwayAt !== null) due.push([this.bothAwayAt, () => this.finish(null, 'terminated')]);
    for (const seat of SEATS) {
      const state = this.seats[seat];
      if (state.botActsAt !== null) due.push([state.botActsAt, (now) => this.botAct(seat, now)]);
      if (state.nextBlockAt !== null) {
        due.push([state.nextBlockAt, (now) => {
          this.dealBlock(seat);
          state.nextBlockAt = state.bench.length < T.benchBlocks ? now + T.benchRefillMs : null;
        }]);
      }
    }
    for (const word of this.words.values()) {
      if (word.motion?.kind === 'fly') due.push([word.motion.landAt, (now) => this.land(word, now)]);
    }
    return due.reduce<(typeof due)[number] | null>((a, b) => (a === null || b[0] < a[0] ? b : a), null);
  }

  /** True while `advance` or an action is running, so a bot's own action does not recurse. */
  private running = false;

  /** Play every event due by now, in order. */
  private advance(): void {
    const now = this.clock.now();
    for (let due = this.nextDue(); due && due[0] <= now; due = this.nextDue()) {
      this.actingAt = due[0];
      due[1](due[0]);
      this.checkAbandoned();
    }
  }

  /** Bring the room up to date, apply one change at the current time, re-arm and report. */
  private act(change: (now: number) => void): void {
    if (this.disposed) return;
    if (this.running) {
      change(this.actingAt);
      return;
    }
    this.running = true;
    try {
      this.advance();
      this.actingAt = this.clock.now();
      change(this.actingAt);
      this.checkAbandoned();
    } finally {
      this.running = false;
    }
    this.arm();
    this.hooks.onChange();
  }

  /** The time nested actions (a bot's) happen at. */
  private actingAt = 0;

  private seatAct(playerId: string, phase: LaunchPhase, change: (seat: Seat, now: number) => void): void {
    const seat = this.seatOf(playerId);
    if (seat === null) return;
    this.act((now) => {
      if (this.phase === phase) change(seat, now);
    });
  }

  private arm(): void {
    if (this.timer !== null) this.clock.clearTimeout(this.timer);
    this.timer = null;
    const due = this.nextDue();
    if (!due || this.disposed) return;
    this.timer = this.clock.setTimeout(() => this.act(() => {}), Math.max(0, due[0] - this.clock.now()));
  }

  // ── Snapshots ─────────────────────────────────────────────────────────────────────────

  viewFor(playerId: string): { phase: LaunchPhase; room: LaunchRoomView } | null {
    const seat = this.seatOf(playerId);
    if (seat === null) return null;
    const now = this.clock.now();
    const me = this.seats[seat];
    const them = this.seats[other(seat)];
    const { result } = this;
    return {
      phase: this.phase,
      room: {
        roomId: this.roomId,
        level: this.level,
        opponentName: this.players[other(seat)].name,
        opponentAway: them.away,
        phaseDeadline: this.phaseEndsAt,
        // Hidden until the draft opens, so a slow screen costs no study time unfairly.
        draft: this.phase !== 'draft' ? [] : this.tiles.map((t, slot) => ({
          slot, wordId: t.id, text: t.word.text, dd: t.word.dd,
          heldBy: t.held === null ? null : t.held === seat ? 'me' : 'them',
        })),
        words: [...this.words.values()].map((w) => ({
          id: w.id, text: w.word.text, side: w.side === seat ? 'mine' : 'theirs',
          x: w.x, y: w.y, tilt: w.tilt, font: w.font,
          motion:
            w.motion?.kind === 'fly' ? { kind: 'fly', points: w.motion.points }
            : w.motion && now < w.motion.end ? { ...w.motion }
            : null,
        })),
        bench: me.bench.map(({ id, dd }) => ({ id, dd })),
        lockedUntil: me.lockedUntil,
        wrong: me.wrong,
        overtime: this.overtime,
        result: result && {
          winner: result.winner === null ? null : result.winner === seat ? 'me' : 'them',
          reason: result.reason,
          wordId: result.wordId,
          myMatches: me.matches,
          theirMatches: them.matches,
        },
      },
    };
  }

  /** Test access: the live words and the collision check they must satisfy. */
  inspect(): { phase: LaunchPhase; words: FieldWord[]; overlaps: number; pending: number } {
    const words = [...this.words.values()];
    let overlaps = 0;
    for (const side of SEATS) {
      const stuck = this.stuckOn(side);
      stuck.forEach((a, i) => stuck.slice(i + 1).forEach((b) => { if (boxesTouch(a, b, -0.5)) overlaps++; }));
    }
    return { phase: this.phase, words, overlaps, pending: this.pending.length };
  }
}
