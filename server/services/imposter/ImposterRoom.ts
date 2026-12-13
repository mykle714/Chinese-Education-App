import {
  IMPOSTER_CHAT_HISTORY,
  IMPOSTER_CHAT_MAX_CHARS,
  IMPOSTER_GUESS_MS,
  IMPOSTER_IMPOSTER_COUNT,
  IMPOSTER_READY_TO_VOTE,
  IMPOSTER_ROLES_MS,
  IMPOSTER_ROOM_SIZE,
  IMPOSTER_ROUNDS,
  IMPOSTER_TURN_MS,
  IMPOSTER_VOTE_MS,
  checkEmittedWord,
  checkGuess,
  type ImposterChatChannel,
  type ImposterChatMessage,
  type ImposterEndReason,
  type ImposterPhase,
  type ImposterRole,
  type ImposterRoomView,
  type ImposterWinner,
  type ImposterWordProblem,
} from '../../contracts/imposter.js';
import type { ImposterObject } from './objectList.zh.js';

/**
 * ImposterRoom — ONE room's state machine (docs/IMPOSTER_GAME.md § 2, § 8).
 *
 * LAYER: service internals. Pure game logic over an injected clock and RNG: no sockets, no
 * database, no user lookups. ImposterService owns the connections and turns each change into
 * per-player snapshots via `viewFor`; tests drive it with a fake clock
 * (server/__tests__/imposterRoom.test.ts).
 *
 * Lives in memory only. A server restart ends every room (owner, 2026-12-09).
 *
 * ── Phases ─────────────────────────────────────────────────────────────────────────────
 *   roles → turns (14) → discussion → vote (→ runoff …) → [guess] → results → [refill]
 * `refill` is the open room after every remaining human pressed Play again: the service hands
 * those humans back to the matchmaker as a group, and the next game is a NEW room.
 *
 * ── Bots (owner, 2026-12-12) ───────────────────────────────────────────────────────────
 * When a queue wait passes the bot-fill threshold the matchmaker fills the empty seats with
 * bots. A bot never chats. It plays like an AFK seat, with a human-ish delay:
 *   - its turn auto-emits a random hint-list word after BOT_EMIT_DELAY_MS — one NOT yet on the
 *     board; a repeat only as a fallback, once every hint word is used (`botWordChoices`);
 *   - it presses Ready to vote shortly after the first present human does (so bots never cut a
 *     discussion short), or at once when no human is present;
 *   - voting (owner, 2026-12-12): it first votes for a RANDOM seat, then may reconsider once later
 *     in the vote — with BOT_FOLLOW_CROWD_CHANCE it switches to the MOST-VOTED seat, picked at
 *     random among the seats tied for most votes (`followCrowd`). Never for itself, and an
 *     imposter bot never for its partner. Following the crowd also lets runoffs settle;
 *   - a caught imposter bot cannot guess, exactly like an AFK imposter → crew wins.
 *
 * ── Timers ─────────────────────────────────────────────────────────────────────────────
 * Every pending timer is in `timers`, cleared on each phase change and by `dispose`. A timer
 * callback re-checks the phase/turn it was armed for (`guard`) so a late fire is a no-op.
 *
 * Referenced by: server/services/imposter/ImposterService.ts,
 * server/__tests__/imposterRoom.test.ts. Docs: docs/IMPOSTER_GAME.md § 2, § 8.
 */

/** The clock the room runs on. The service passes the real one; tests a fake. */
export interface RoomClock {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

/** A player handed to the room. `playerId` is a userId, or `bot:<n>` for a bot. */
export interface RoomPlayer {
  playerId: string;
  name: string;
  isBot: boolean;
}

/** What the room tells its owner. */
export interface RoomHooks {
  /** Something visible changed: re-send snapshots. */
  changed(room: ImposterRoom): void;
  /** Every remaining human pressed Play again: queue them as a group (room enters `refill`). */
  playAgain(room: ImposterRoom, playerIds: string[]): void;
  /** No human is left in the open room: forget it. */
  empty(room: ImposterRoom): void;
  /** One `[ImposterEvent]` metrics line (§ 9). */
  log(event: string, data: Record<string, unknown>): void;
}

export interface RoomOptions {
  roomId: string;
  language: string;
  level: number;
  /** 1–7 players; the room is always IMPOSTER_ROOM_SIZE seats (the matchmaker fills with bots). */
  players: RoomPlayer[];
  object: ImposterObject;
  /** The target's warning phrases (contract → warningPhrasesFromGlosses). */
  warnPhrases: string[];
  clock: RoomClock;
  /** [0, 1) — Math.random in production, seeded in tests. */
  rng: () => number;
  hooks: RoomHooks;
}

interface Seat {
  seat: number;
  playerId: string;
  name: string;
  isBot: boolean;
  role: ImposterRole;
  /** Gone mid-game (left or disconnected). Seat and role are kept. */
  afk: boolean;
  /** Gone from the open room (results / refill). Never comes back to this room. */
  left: boolean;
}

/** A bot's turn: emit after this long (a random point in the range). */
export const BOT_EMIT_DELAY_MS: readonly [number, number] = [2_500, 6_000];
/** An AFK seat's turn: emit after this long, so the board does not jump. */
export const AFK_EMIT_DELAY_MS = 1_500;
/** Bots press Ready this long after the first present human does. */
export const BOT_READY_DELAY_MS: readonly [number, number] = [1_000, 3_000];
/** A bot casts its first (random) vote at a random moment in this slice of the vote timer. */
export const BOT_VOTE_WINDOW_MS: readonly [number, number] = [4_000, 14_000];
/** …and may reconsider once, at a random moment in this later slice (before the 30 s timer). */
export const BOT_RECONSIDER_WINDOW_MS: readonly [number, number] = [17_000, 27_000];
/** The chance a bot reconsidering switches to the most-voted seat instead of keeping its vote. */
export const BOT_FOLLOW_CROWD_CHANCE = 0.5;
/** Shortest gap between two chat messages from one seat. */
export const CHAT_MIN_GAP_MS = 400;

export type RoomActionResult = { ok: true } | { ok: false; problem: ImposterWordProblem | 'notAllowed' };
const NOT_ALLOWED: RoomActionResult = { ok: false, problem: 'notAllowed' };
const OK: RoomActionResult = { ok: true };

export class ImposterRoom {
  readonly roomId: string;
  readonly language: string;
  readonly level: number;
  readonly createdAt: number;

  private readonly clock: RoomClock;
  private readonly rng: () => number;
  private readonly hooks: RoomHooks;
  private readonly object: ImposterObject;
  private readonly warnPhrases: string[];
  /** The one hint word both imposters see (§ 2a). */
  readonly hint: string;
  private readonly seats: Seat[];
  /** Fixed turn order (seats), set once at game start (§ 2b). */
  private readonly order: number[];

  phase: ImposterPhase = 'roles';
  private phaseDeadline: number | null = null;
  private timers = new Set<unknown>();

  // turns
  private turnIndex = -1;
  private turnDeadline = 0;
  private draft = '';
  private lastNonEmptyDraft = '';
  private readonly emitted: { seat: number; round: number; word: string; auto: boolean }[] = [];

  // discussion
  private readonly ready = new Set<number>();
  private botsReadyArmed = false;

  // vote
  private voteCandidates: number[] = [];
  private readonly votes = new Map<number, number>();
  private voteDeadline = 0;
  private runoff = 0;
  private chosen: number | null = null;
  /** The imposters are known to everyone (the vote resolved). */
  private revealed = false;

  // guess / result
  private guessDeadline = 0;
  private guessWord: string | null = null;
  private guessCorrect: boolean | null = null;
  private winner: ImposterWinner | null = null;
  private endReason: ImposterEndReason | null = null;

  // chat
  private chatsMerged = false;
  private readonly chat: ImposterChatMessage[] = [];
  private nextChatId = 1;
  private readonly lastChatAt = new Map<number, number>();

  // open room
  private readonly playAgainSeats = new Set<number>();

  constructor(opts: RoomOptions) {
    if (opts.players.length !== IMPOSTER_ROOM_SIZE) {
      throw new Error(`ImposterRoom needs ${IMPOSTER_ROOM_SIZE} players, got ${opts.players.length}`);
    }
    if (opts.object.hints.length === 0) throw new Error(`ImposterRoom: target ${opts.object.word} has no hint words`);
    this.roomId = opts.roomId;
    this.language = opts.language;
    this.level = opts.level;
    this.clock = opts.clock;
    this.rng = opts.rng;
    this.hooks = opts.hooks;
    this.object = opts.object;
    this.warnPhrases = opts.warnPhrases;
    this.createdAt = opts.clock.now();

    // Roles at random (§ 2a): shuffle the seat indices, the first IMPOSTER_IMPOSTER_COUNT are imposters.
    const imposterSeats = new Set(this.shuffle(range(IMPOSTER_ROOM_SIZE)).slice(0, IMPOSTER_IMPOSTER_COUNT));
    this.seats = opts.players.map((p, seat) => ({
      seat,
      playerId: p.playerId,
      name: p.name,
      isBot: p.isBot,
      role: imposterSeats.has(seat) ? 'imposter' : 'crew',
      afk: false,
      left: false,
    }));
    this.hint = this.pick(this.object.hints);
    this.order = this.shuffle(range(IMPOSTER_ROOM_SIZE));
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────────────────

  /** Show the role card, then turn 1. */
  start(): void {
    this.phase = 'roles';
    this.phaseDeadline = this.clock.now() + IMPOSTER_ROLES_MS;
    this.after(IMPOSTER_ROLES_MS, () => this.phase === 'roles' && this.startTurn(0));
    this.hooks.log('gameStart', {
      level: this.level,
      target: this.object.word,
      hint: this.hint,
      bots: this.seats.filter((s) => s.isBot).length,
      imposters: this.imposterSeats(),
      order: this.order,
    });
    this.hooks.changed(this);
  }

  /** Stop every timer. The room is unusable afterwards. */
  dispose(): void {
    this.clearTimers();
  }

  // ── Who's here ────────────────────────────────────────────────────────────────────────

  get target(): string {
    return this.object.word;
  }

  /** The human players still in the room (not left). */
  humanPlayerIds(): string[] {
    return this.seats.filter((s) => !s.isBot && !s.left).map((s) => s.playerId);
  }

  hasPlayer(playerId: string): boolean {
    return this.seats.some((s) => s.playerId === playerId && !s.left);
  }

  /** Role reveal → guess. Results and refill are the open room, not an active game (§ 6). */
  isActiveGame(): boolean {
    return this.phase !== 'results' && this.phase !== 'refill';
  }

  /** The player is gone: AFK during an active game, out of the room otherwise (§ 2g, § 2h). */
  leave(playerId: string): void {
    const s = this.seatOf(playerId);
    if (!s) return;
    if (this.isActiveGame()) {
      if (s.afk) return;
      s.afk = true;
      this.system(`${s.name} left. Their turns will be played for them.`);
      this.hooks.log('afk', { seat: s.seat, phase: this.phase });
      // AFK seats cast no vote (§ 2d): withdraw one already cast.
      if (this.phase === 'vote') this.votes.delete(s.seat);
      if (this.phase === 'discussion') {
        // The last present human leaving lets the bots press Ready on their own.
        this.armBotReady();
        this.checkReady();
      }
      this.hooks.changed(this);
      return;
    }
    s.left = true;
    this.playAgainSeats.delete(s.seat);
    this.hooks.log('leaveRoom', { seat: s.seat, phase: this.phase });
    this.checkPlayAgain();
    this.hooks.changed(this);
  }

  /** An AFK player came back to their seat (§ 2h). */
  rejoin(playerId: string): void {
    const s = this.seatOf(playerId);
    if (!s || !s.afk) return;
    s.afk = false;
    this.system(`${s.name} is back.`);
    this.hooks.log('back', { seat: s.seat, phase: this.phase });
    if (this.phase === 'discussion') this.armBotReady();
    this.hooks.changed(this);
  }

  // ── Turns (§ 2b) ──────────────────────────────────────────────────────────────────────

  private startTurn(index: number): void {
    this.clearTimers();
    if (index >= IMPOSTER_ROOM_SIZE * IMPOSTER_ROUNDS) {
      this.startDiscussion();
      return;
    }
    this.phase = 'turns';
    this.phaseDeadline = null;
    this.turnIndex = index;
    this.turnDeadline = this.clock.now() + IMPOSTER_TURN_MS;
    this.draft = '';
    this.lastNonEmptyDraft = '';
    const seat = this.seats[this.order[index % IMPOSTER_ROOM_SIZE]];
    const guard = () => this.phase === 'turns' && this.turnIndex === index;
    this.after(IMPOSTER_TURN_MS, () => guard() && this.timeoutTurn());
    if (seat.isBot) this.after(this.between(BOT_EMIT_DELAY_MS), () => guard() && this.autoEmit('bot'));
    else if (seat.afk) this.after(AFK_EMIT_DELAY_MS, () => guard() && this.seatOfTurn().afk && this.autoEmit('afk'));
    this.hooks.changed(this);
  }

  private seatOfTurn(): Seat {
    return this.seats[this.order[this.turnIndex % IMPOSTER_ROOM_SIZE]];
  }

  /** The turn's player typed: remember it, so a timeout can emit it (§ 2b). Not broadcast. */
  setDraft(playerId: string, text: string): void {
    if (this.phase !== 'turns') return;
    const s = this.seatOf(playerId);
    if (!s || s.seat !== this.seatOfTurn().seat) return;
    this.draft = String(text ?? '').slice(0, 16);
    if (this.draft.trim()) this.lastNonEmptyDraft = this.draft;
  }

  /** Submit early. A word that breaks a rule is refused and the player can retype. */
  emit(playerId: string, word: string): RoomActionResult {
    if (this.phase !== 'turns') return NOT_ALLOWED;
    const s = this.seatOf(playerId);
    if (!s || s.seat !== this.seatOfTurn().seat) return NOT_ALLOWED;
    const problem = checkEmittedWord(String(word ?? ''), this.object.word);
    if (problem) return { ok: false, problem };
    this.record(word.trim(), false, 'typed');
    return OK;
  }

  /** Timeout: the box's value, else its last non-empty value, else an auto-emit (§ 2b). */
  private timeoutTurn(): void {
    const candidate = this.draft.trim() || this.lastNonEmptyDraft.trim();
    if (candidate && !checkEmittedWord(candidate, this.object.word)) {
      this.record(candidate, false, 'timeout');
      return;
    }
    this.autoEmit(candidate ? 'timeoutInvalid' : 'timeoutEmpty');
  }

  /** A random hint-list word — the same fallback for bots, AFK seats and timeouts (§ 2h). */
  private autoEmit(why: string): void {
    // A BOT avoids words already on the board (owner, 2026-12-12); repeating one is only its
    // fallback once every hint word has been emitted. AFK and timeout auto-emits stay random.
    const choices = why === 'bot' ? botWordChoices(this.object.hints, this.emitted.map((e) => e.word)) : this.object.hints;
    this.record(this.pick(choices), true, why);
  }

  private record(word: string, auto: boolean, how: string): void {
    const seat = this.seatOfTurn();
    const round = Math.floor(this.turnIndex / IMPOSTER_ROOM_SIZE);
    this.emitted.push({ seat: seat.seat, round, word, auto });
    this.hooks.log('emit', { seat: seat.seat, round, word, auto, how, role: seat.role, bot: seat.isBot });
    this.startTurn(this.turnIndex + 1);
  }

  // ── Discussion (§ 2c) ─────────────────────────────────────────────────────────────────

  private startDiscussion(): void {
    this.phase = 'discussion';
    this.phaseDeadline = null;
    this.turnIndex = -1;
    this.botsReadyArmed = false;
    this.armBotReady();
    this.hooks.changed(this);
  }

  /** 5 presses; while anyone is AFK, a majority of the present seats (bots count as present). */
  readyNeeded(): number {
    const present = this.seats.filter((s) => !s.afk).length;
    if (present === this.seats.length) return Math.min(IMPOSTER_READY_TO_VOTE, present);
    return Math.floor(present / 2) + 1;
  }

  pressReady(playerId: string): RoomActionResult {
    if (this.phase !== 'discussion') return NOT_ALLOWED;
    const s = this.seatOf(playerId);
    if (!s || s.afk) return NOT_ALLOWED;
    this.ready.add(s.seat);
    this.armBotReady();
    if (!this.checkReady()) this.hooks.changed(this);
    return OK;
  }

  /**
   * Bots follow the humans: they press Ready a moment after the first present human does, or
   * at once when no human is present (then nobody is reading the discussion).
   */
  private armBotReady(): void {
    if (this.phase !== 'discussion' || this.botsReadyArmed) return;
    const presentHumans = this.seats.filter((s) => !s.isBot && !s.afk);
    const humanReady = presentHumans.some((s) => this.ready.has(s.seat));
    if (presentHumans.length > 0 && !humanReady) return;
    this.botsReadyArmed = true;
    for (const bot of this.seats.filter((s) => s.isBot)) {
      this.after(this.between(BOT_READY_DELAY_MS), () => {
        if (this.phase !== 'discussion') return;
        this.ready.add(bot.seat);
        if (!this.checkReady()) this.hooks.changed(this);
      });
    }
  }

  /** End the discussion when enough PRESENT seats are ready. True when it moved on. */
  private checkReady(): boolean {
    if (this.phase !== 'discussion') return false;
    const presentReady = this.seats.filter((s) => !s.afk && this.ready.has(s.seat)).length;
    if (presentReady < this.readyNeeded()) return false;
    this.startVote(range(IMPOSTER_ROOM_SIZE), 0);
    return true;
  }

  // ── Vote (§ 2d) ───────────────────────────────────────────────────────────────────────

  private startVote(candidates: number[], runoff: number): void {
    this.clearTimers();
    this.phase = 'vote';
    this.phaseDeadline = null;
    this.voteCandidates = candidates;
    this.votes.clear();
    this.runoff = runoff;
    this.voteDeadline = this.clock.now() + IMPOSTER_VOTE_MS;
    this.after(IMPOSTER_VOTE_MS, () => this.phase === 'vote' && this.runoff === runoff && this.tally());
    for (const bot of this.seats.filter((s) => s.isBot)) {
      const choices = candidates.filter((c) => c !== bot.seat && !(bot.role === 'imposter' && this.seats[c].role === 'imposter'));
      if (choices.length === 0) continue;
      const live = () => this.phase === 'vote' && this.runoff === runoff;
      this.after(this.between(BOT_VOTE_WINDOW_MS), () => {
        if (!live()) return;
        this.votes.set(bot.seat, this.pick(choices));
        this.hooks.changed(this);
      });
      this.after(this.between(BOT_RECONSIDER_WINDOW_MS), () => {
        if (!live() || this.rng() >= BOT_FOLLOW_CROWD_CHANCE) return;
        const target = this.followCrowd(bot.seat, choices);
        if (target === null || this.votes.get(bot.seat) === target) return;
        this.votes.set(bot.seat, target);
        this.hooks.changed(this);
      });
    }
    if (runoff > 0) this.system(`Tie! Runoff between ${candidates.map((c) => this.seats[c].name).join(', ')}.`);
    this.hooks.changed(this);
  }

  /**
   * The seat a bot following the crowd switches to: the most-voted seat among its allowed
   * `choices`, at random among ties. Its own vote is left out of the count, so a bot never
   * follows itself. Null when nobody else has voted for any allowed seat.
   */
  private followCrowd(botSeat: number, choices: readonly number[]): number | null {
    const leaders = mostVotedSeats(this.votes, botSeat, choices);
    return leaders.length ? this.pick(leaders) : null;
  }

  /** One vote each, changeable until the timer. Self-votes allowed; AFK seats cannot vote. */
  castVote(playerId: string, target: number | null): RoomActionResult {
    if (this.phase !== 'vote') return NOT_ALLOWED;
    const s = this.seatOf(playerId);
    if (!s || s.afk) return NOT_ALLOWED;
    if (target === null) {
      this.votes.delete(s.seat);
    } else {
      if (!Number.isInteger(target) || !this.voteCandidates.includes(target)) return NOT_ALLOWED;
      this.votes.set(s.seat, target);
    }
    this.hooks.changed(this);
    return OK;
  }

  private tally(): void {
    const counts = new Map<number, number>();
    for (const target of this.votes.values()) counts.set(target, (counts.get(target) ?? 0) + 1);
    this.hooks.log('vote', { runoff: this.runoff, votes: Object.fromEntries(this.votes) });
    if (counts.size === 0) {
      // Nobody voted: nobody is chosen, so the imposters win (owner, 2026-12-09).
      this.reveal(null);
      this.finish('imposters', 'noVotes');
      return;
    }
    const top = Math.max(...counts.values());
    const tied = [...counts.entries()].filter(([, n]) => n === top).map(([seat]) => seat).sort((a, b) => a - b);
    if (tied.length > 1) {
      this.startVote(tied, this.runoff + 1);
      return;
    }
    const chosen = this.seats[tied[0]];
    this.reveal(chosen.seat);
    if (chosen.role === 'crew') {
      this.finish('imposters', 'votedCrew');
    } else if (chosen.afk || chosen.isBot) {
      // An AFK imposter gets no guess (§ 2d); a bot cannot guess either (it never types).
      this.finish('crew', 'imposterAway');
    } else {
      this.startGuess(chosen.seat);
    }
  }

  /** Both imposters' identities go public when the vote resolves. */
  private reveal(chosen: number | null): void {
    this.chosen = chosen;
    this.revealed = true;
    const names = this.imposterSeats().map((i) => this.seats[i].name).join(' and ');
    this.system(chosen === null ? `Nobody was voted out. The imposters were ${names}.` : `${this.seats[chosen].name} was voted out. The imposters were ${names}.`);
  }

  // ── Guess (§ 2e) ──────────────────────────────────────────────────────────────────────

  private startGuess(seat: number): void {
    this.clearTimers();
    this.phase = 'guess';
    this.phaseDeadline = null;
    this.chatsMerged = true;
    this.guessDeadline = this.clock.now() + IMPOSTER_GUESS_MS;
    this.after(IMPOSTER_GUESS_MS, () => this.phase === 'guess' && this.finish('crew', 'guessTimeout'));
    this.system(`${this.seats[seat].name} has 30 seconds to guess the word. The chats are merged.`);
    this.hooks.changed(this);
  }

  /** The caught imposter's one guess. Correct = an exact match with the target. */
  submitGuess(playerId: string, word: string): RoomActionResult {
    if (this.phase !== 'guess') return NOT_ALLOWED;
    const s = this.seatOf(playerId);
    if (!s || s.seat !== this.chosen) return NOT_ALLOWED;
    const problem = checkGuess(String(word ?? ''));
    if (problem) return { ok: false, problem };
    this.guessWord = word.trim();
    this.guessCorrect = this.guessWord === this.object.word;
    this.finish(this.guessCorrect ? 'imposters' : 'crew', this.guessCorrect ? 'guessRight' : 'guessWrong');
    return OK;
  }

  // ── Results and the open room (§ 2g) ──────────────────────────────────────────────────

  private finish(winner: ImposterWinner, reason: ImposterEndReason): void {
    this.clearTimers();
    this.phase = 'results';
    this.phaseDeadline = null;
    this.winner = winner;
    this.endReason = reason;
    this.chatsMerged = true;
    this.system(winner === 'crew' ? 'The crew wins!' : 'The imposters win!');
    // AFK humans are gone for the open room's purposes: Play again waits only for those here.
    for (const s of this.seats) if (s.afk && !s.isBot) s.left = true;
    this.hooks.log('gameEnd', {
      winner,
      reason,
      guess: this.guessWord,
      chosen: this.chosen,
      runoffs: this.runoff,
      durationMs: this.clock.now() - this.createdAt,
      afk: this.seats.filter((s) => s.afk).map((s) => s.seat),
    });
    this.hooks.changed(this);
    this.checkPlayAgain();
  }

  pressPlayAgain(playerId: string): RoomActionResult {
    if (this.phase !== 'results') return NOT_ALLOWED;
    const s = this.seatOf(playerId);
    if (!s || s.isBot) return NOT_ALLOWED;
    this.playAgainSeats.add(s.seat);
    this.hooks.log('playAgain', { seat: s.seat });
    this.checkPlayAgain();
    this.hooks.changed(this);
    return OK;
  }

  /** Every human still here pressed Play again → refill; nobody here → empty. */
  private checkPlayAgain(): void {
    if (this.phase !== 'results') return;
    const here = this.seats.filter((s) => !s.isBot && !s.left);
    if (here.length === 0) {
      this.hooks.empty(this);
      return;
    }
    if (here.every((s) => this.playAgainSeats.has(s.seat))) {
      this.phase = 'refill';
      this.hooks.playAgain(this, here.map((s) => s.playerId));
    }
  }

  /** The refill gave up (everyone left the queue): the room is over. */
  isEmptyRefill(): boolean {
    return this.phase === 'refill' && this.humanPlayerIds().length === 0;
  }

  // ── Chat (§ 2f) ───────────────────────────────────────────────────────────────────────

  postChat(playerId: string, rawText: string, channel: ImposterChatChannel): RoomActionResult {
    const s = this.seatOf(playerId);
    if (!s || s.isBot) return NOT_ALLOWED;
    const text = String(rawText ?? '').trim().slice(0, IMPOSTER_CHAT_MAX_CHARS);
    if (!text) return NOT_ALLOWED;
    const now = this.clock.now();
    if (now - (this.lastChatAt.get(s.seat) ?? 0) < CHAT_MIN_GAP_MS) return NOT_ALLOWED;
    this.lastChatAt.set(s.seat, now);
    // The imposter channel exists until the merge; after it everything is global.
    const ch: ImposterChatChannel = channel === 'imposter' && s.role === 'imposter' && !this.chatsMerged ? 'imposter' : 'global';
    this.pushChat({ seat: s.seat, channel: ch, text, at: now });
    this.hooks.changed(this);
    return OK;
  }

  private system(text: string): void {
    this.pushChat({ seat: null, channel: 'global', text, at: this.clock.now() });
  }

  private pushChat(msg: Omit<ImposterChatMessage, 'id'>): void {
    this.chat.push({ ...msg, id: this.nextChatId++ });
    // Keep a little more than a snapshot needs, so the imposter channel survives a busy global chat.
    if (this.chat.length > IMPOSTER_CHAT_HISTORY * 2) this.chat.splice(0, this.chat.length - IMPOSTER_CHAT_HISTORY * 2);
  }

  // ── The snapshot (contract → ImposterRoomView) ────────────────────────────────────────

  /** What `playerId` may see. Secrets are filled per role (see the contract's header). */
  viewFor(playerId: string): ImposterRoomView | null {
    const me = this.seatOf(playerId);
    if (!me) return null;
    const over = this.phase === 'results' || this.phase === 'refill';
    const amImposter = me.role === 'imposter';
    const roleVisible = (s: Seat): ImposterRole | null => {
      if (this.revealed || s.seat === me.seat) return s.role;
      if (amImposter && s.role === 'imposter') return 'imposter';
      return null;
    };
    const chat = this.chat.filter((m) => m.channel === 'global' || amImposter).slice(-IMPOSTER_CHAT_HISTORY);
    const turnSeat = this.phase === 'turns' ? this.seatOfTurn() : null;
    return {
      roomId: this.roomId,
      level: this.level,
      mySeat: me.seat,
      myRole: me.role,
      seats: this.seats.map((s) => ({
        seat: s.seat,
        name: s.name,
        isYou: s.seat === me.seat,
        afk: s.afk || s.left,
        role: roleVisible(s),
      })),
      target: !amImposter || over ? this.object.word : null,
      hint: amImposter || over ? this.hint : null,
      warnPhrases: amImposter ? [] : this.warnPhrases,
      order: [...this.order],
      turn: turnSeat
        ? { index: this.turnIndex, round: Math.floor(this.turnIndex / IMPOSTER_ROOM_SIZE), seat: turnSeat.seat, deadline: this.turnDeadline }
        : null,
      // `auto` never leaves the server: the board does not mark auto-emits (§ 2b).
      emitted: this.emitted.map(({ seat, round, word }) => ({ seat, round, word })),
      // Filled by ImposterService.viewFor (it owns the dictionary read); the room has no I/O.
      pinyin: {},
      gloss: {},
      ready: [...this.ready].sort((a, b) => a - b),
      readyNeeded: this.readyNeeded(),
      vote:
        this.phase === 'vote'
          ? {
              candidates: [...this.voteCandidates],
              votes: [...this.votes.entries()].map(([voter, target]) => ({ voter, target })),
              deadline: this.voteDeadline,
              runoff: this.runoff,
            }
          : null,
      chosen: this.chosen,
      guess:
        this.chosen !== null && (this.phase === 'guess' || this.endReason?.startsWith('guess'))
          ? { seat: this.chosen, deadline: this.guessDeadline, word: this.guessWord, correct: this.guessCorrect }
          : null,
      result: this.winner && this.endReason ? { winner: this.winner, reason: this.endReason } : null,
      chatsMerged: this.chatsMerged,
      chat,
      playAgain: [...this.playAgainSeats].sort((a, b) => a - b),
      phaseDeadline: this.phaseDeadline,
    };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────────────

  private seatOf(playerId: string): Seat | undefined {
    return this.seats.find((s) => s.playerId === playerId && !s.left);
  }

  private imposterSeats(): number[] {
    return this.seats.filter((s) => s.role === 'imposter').map((s) => s.seat);
  }

  private after(ms: number, fn: () => unknown): void {
    const handle = this.clock.setTimeout(() => {
      this.timers.delete(handle);
      fn();
    }, ms);
    this.timers.add(handle);
  }

  private clearTimers(): void {
    for (const t of this.timers) this.clock.clearTimeout(t);
    this.timers.clear();
  }

  private between([lo, hi]: readonly [number, number]): number {
    return Math.round(lo + (hi - lo) * this.rng());
  }

  private pick<T>(items: readonly T[]): T {
    return items[Math.min(items.length - 1, Math.floor(this.rng() * items.length))];
  }

  private shuffle<T>(items: T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/**
 * The seats with the most votes among `choices`, ignoring `voter`'s own vote (ascending; several
 * on a tie, none when nobody else voted for an allowed seat). Pure — the bots' crowd-following
 * rule picks one of these at random. Tested in server/__tests__/imposterRoom.test.ts.
 */
export function mostVotedSeats(votes: ReadonlyMap<number, number>, voter: number, choices: readonly number[]): number[] {
  const counts = new Map<number, number>();
  for (const [v, target] of votes) {
    if (v !== voter && choices.includes(target)) counts.set(target, (counts.get(target) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  const top = Math.max(...counts.values());
  return [...counts.entries()].filter(([, n]) => n === top).map(([seat]) => seat).sort((a, b) => a - b);
}

/**
 * The words a bot may emit: the hint words nobody has emitted yet this game. Only when every hint
 * word is already on the board does it fall back to a repeat — then the least-emitted ones, so
 * repeats spread out. Pure. Tested in server/__tests__/imposterRoom.test.ts.
 */
export function botWordChoices(hints: readonly string[], emitted: readonly string[]): readonly string[] {
  const uses = new Map<string, number>(hints.map((h) => [h, 0]));
  for (const word of emitted) if (uses.has(word)) uses.set(word, (uses.get(word) ?? 0) + 1);
  const fewest = Math.min(...uses.values());
  return hints.filter((h) => uses.get(h) === fewest);
}
