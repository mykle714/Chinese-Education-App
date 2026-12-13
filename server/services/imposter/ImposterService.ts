import { randomUUID } from 'node:crypto';
import {
  IMPOSTER_CLOSE_REPLACED,
  IMPOSTER_ROOM_SIZE,
  IMPOSTER_WORD_PROBLEM_TEXT,
  warningPhrasesFromGlosses,
  type ImposterClientMessage,
  type ImposterServerEvent,
  type ImposterView,
} from '../../contracts/imposter.js';
import { ForbiddenError } from '../../types/dal.js';
import { SYNTHETIC_NAMES } from '../arenaSynthetic.js';
import { resolveDefaultPronunciation, resolveDisplayDefinition } from '../../utils/definitions.js';
import type { IImposterQueueUsageDAL } from '../../dal/interfaces/IImposterQueueUsageDAL.js';
import { ImposterMatchmaker } from './ImposterMatchmaker.js';
import { ImposterRoom, type RoomActionResult, type RoomClock, type RoomPlayer } from './ImposterRoom.js';
import { botFillAfterMs, drawTarget, roomLevel, type FormedRoom, type QueueUnit } from './matchmaking.js';

/**
 * ImposterService — connections, the queue and every live room (docs/IMPOSTER_GAME.md § 3, § 7).
 *
 * LAYER: service. The controller authenticates the socket and forwards parsed messages here; the
 * service owns all policy:
 *   - the TESTER GATE: `connect` refuses any account without `users."isFeatureTester"` (§ 6);
 *   - one connection per account: a second tab replaces the first (close 4409);
 *   - the queue (ImposterMatchmaker, ticked once a second) and room creation (target draw at the
 *     rounded-mean level, the target's glosses for the crew warning, bots for empty seats);
 *   - AFK: a disconnect mid-game marks the seat AFK, a reconnect resumes it (§ 2h);
 *   - Play again: the room's humans re-queue as one group matched at the room's level (§ 2g);
 *   - Play with bots: a tester's instant game of them + 6 bots, no queue (§ 3b);
 *   - snapshots: after any change each affected player gets their own `ImposterView`.
 *
 * Rooms live in memory only; a restart ends them all (owner, 2026-12-09). Nothing about a game
 * is written to the database — metrics are `[ImposterEvent]` log lines (§ 9). The one table is
 * the queue's usage history (migration 216, via ImposterMatchmaker).
 *
 * Referenced by: server/dal/setup.ts, server/controllers/ImposterController.ts.
 * Docs: docs/IMPOSTER_GAME.md § 3, § 6, § 7, § 9.
 */

/** A live socket, as the service sees it. */
export interface ImposterConnection {
  send(event: ImposterServerEvent): void;
  close(code: number, reason: string): void;
}

/** The slices of other services/DALs the game reads (narrow, so tests can stub them). */
export interface ImposterUserLookup {
  findById(userId: string): Promise<{ isFeatureTester?: boolean; name?: string | null; username?: string } | null>;
}
export interface ImposterLevelLookup {
  estimateLevel(userId: string, language: string): Promise<number>;
}
/** The det read: glosses for the warning (§ 2f); pronunciation + dd for the shown words' pinyin and tap popup. */
export interface ImposterDictionaryLookup {
  findByWord1(
    word1: string,
    language?: string,
  ): Promise<{ definitions?: unknown; pronunciation?: string | null; definitionClusters?: unknown } | null>;
}

interface Player {
  conn: ImposterConnection;
  name: string;
  /** estimateLevel, read when they last queued. */
  level: number;
}

const QUEUE_TICK_MS = 1_000;
const LANGUAGE = 'zh';
/** `wordFactsCache` is cleared when it reaches this many words. */
const WORD_FACTS_CACHE_MAX = 5_000;

/** What the snapshot carries about one shown word (see `wordFactsFor`). */
interface WordFacts {
  pinyin: string | null;
  /** The word's dd; null when the word is not a det headword. */
  gloss: string | null;
}

/**
 * `count` distinct names for a room's bots, drawn at random from the Arena's synthetic-member
 * pool (arenaSynthetic.ts → SYNTHETIC_NAMES) and never one a human in the room already has —
 * two players with one name is the kind of detail that gives filler away.
 */
export function fillerNames(count: number, taken: ReadonlySet<string>, random: () => number = Math.random): string[] {
  const pool = SYNTHETIC_NAMES.filter((name) => !taken.has(name));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const realClock: RoomClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as NodeJS.Timeout),
};

export class ImposterService {
  private readonly players = new Map<string, Player>();
  private readonly roomOf = new Map<string, ImposterRoom>();
  private readonly rooms = new Set<ImposterRoom>();
  /** Rooms with a snapshot broadcast already queued this tick (see `scheduleBroadcast`). */
  private readonly dirty = new Set<ImposterRoom>();
  private readonly glossCache = new Map<string, string[]>();
  /**
   * Word → its tone-marked pinyin (space-separated, one syllable per character) and dd, either
   * null when it cannot be resolved. Filled lazily by `wordFactsFor`; misses are cached too, so
   * a non-dictionary word is looked up once, not on every snapshot.
   */
  private readonly wordFactsCache = new Map<string, WordFacts>();
  private readonly wordFactsPending = new Set<string>();
  /** Rooms started with Play with bots: their Play again is another bot game, not a refill. */
  private readonly botGames = new Set<ImposterRoom>();
  private readonly matchmaker: ImposterMatchmaker;
  private ticker: NodeJS.Timeout | null = null;

  constructor(
    private readonly users: ImposterUserLookup,
    private readonly levels: ImposterLevelLookup,
    private readonly dictionary: ImposterDictionaryLookup,
    usageDAL: IImposterQueueUsageDAL,
    private readonly clock: RoomClock = realClock,
    private readonly rng: () => number = Math.random,
  ) {
    this.matchmaker = new ImposterMatchmaker(LANGUAGE, usageDAL, botFillAfterMs());
  }

  // ── Connections ───────────────────────────────────────────────────────────────────────

  /**
   * A socket said `hello`. Throws ForbiddenError for a non-tester (the controller closes 4403).
   * A player seated in a live room goes straight back into it.
   */
  async connect(userId: string, conn: ImposterConnection): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user?.isFeatureTester) throw new ForbiddenError('Imposter is only open to feature testers right now');
    void this.matchmaker.load();
    this.startTicker();

    const previous = this.players.get(userId);
    if (previous && previous.conn !== conn) previous.conn.close(IMPOSTER_CLOSE_REPLACED, 'replaced');
    const name = user.name?.trim() || (user.username ? `@${user.username}` : 'Player');
    this.players.set(userId, { conn, name, level: previous?.level ?? 1 });

    const room = this.roomOf.get(userId);
    if (room?.hasPlayer(userId) && room.isActiveGame()) room.rejoin(userId);
    this.sendState(userId);
  }

  /** The socket closed. Ignored if a newer socket already replaced it. */
  disconnect(userId: string, conn: ImposterConnection): void {
    const player = this.players.get(userId);
    if (!player || player.conn !== conn) return;
    this.players.delete(userId);
    this.leaveQueue(userId);
    this.leaveRoom(userId);
  }

  // ── Messages ──────────────────────────────────────────────────────────────────────────

  async handle(userId: string, msg: ImposterClientMessage): Promise<void> {
    if (!this.players.has(userId)) return;
    const room = this.roomOf.get(userId);
    switch (msg.type) {
      case 'queue':
        await this.joinQueue(userId);
        return;
      case 'playBots':
        await this.startBotGame(userId);
        return;
      case 'leaveQueue':
        this.leaveQueue(userId);
        this.sendState(userId);
        return;
      case 'leave':
        this.leaveRoom(userId);
        this.sendState(userId);
        return;
      case 'draft':
        if (typeof msg.text === 'string') room?.setDraft(userId, msg.text);
        return;
      case 'emit':
        this.answer(userId, 'emit', room?.emit(userId, String(msg.word ?? '')));
        return;
      case 'chat':
        room?.postChat(userId, String(msg.text ?? ''), msg.channel === 'imposter' ? 'imposter' : 'global');
        return;
      case 'ready':
        this.answer(userId, 'ready', room?.pressReady(userId));
        return;
      case 'vote':
        this.answer(userId, 'vote', room?.castVote(userId, msg.target === null ? null : Number(msg.target)));
        return;
      case 'guess':
        this.answer(userId, 'guess', room?.submitGuess(userId, String(msg.word ?? '')));
        return;
      case 'playAgain':
        this.answer(userId, 'playAgain', room?.pressPlayAgain(userId));
        return;
      default:
        return;
    }
  }

  /** A refused action gets a `refused` event; a missing room counts as not allowed. */
  private answer(userId: string, action: string, result: RoomActionResult | undefined): void {
    if (result?.ok) return;
    const problem = result && result.ok === false ? result.problem : 'notAllowed';
    const message = problem === 'notAllowed' ? "You can't do that right now." : IMPOSTER_WORD_PROBLEM_TEXT[problem];
    this.players.get(userId)?.conn.send({ type: 'refused', action, problem, message });
  }

  // ── Queue ─────────────────────────────────────────────────────────────────────────────

  /**
   * Shared start of "Find a game" and "Play with bots": a player seated in a LIVE game goes back
   * to it (§ 2h) and null is returned; otherwise they leave any open room (and, for a bot game,
   * the queue) and their level is read. Null also when they disconnected or got seated meanwhile.
   */
  private async readyToPlay(userId: string, leaveQueue: boolean): Promise<number | null> {
    const seated = this.roomOf.get(userId);
    if (seated?.isActiveGame()) {
      seated.rejoin(userId);
      this.sendState(userId);
      return null;
    }
    if (seated) this.leaveRoom(userId); // the open room: leaving it to start afresh
    if (leaveQueue) this.leaveQueue(userId);
    if (this.matchmaker.unitOf(userId)) {
      this.sendState(userId);
      return null;
    }
    let level = 1;
    try {
      level = await this.levels.estimateLevel(userId, LANGUAGE);
    } catch (err) {
      console.error('[imposter] estimateLevel failed:', err instanceof Error ? err.message : err);
    }
    const player = this.players.get(userId);
    if (!player || this.matchmaker.unitOf(userId) || this.roomOf.has(userId)) return null; // left while awaiting
    player.level = level;
    return level;
  }

  private async joinQueue(userId: string): Promise<void> {
    const level = await this.readyToPlay(userId, false);
    if (level === null) return;
    const now = this.clock.now();
    this.matchmaker.add({ unitId: `solo:${userId}`, playerIds: [userId], levels: [level], anchorLevel: level, joinedAt: now }, true, now);
    this.log('queueJoin', { level, waiting: this.matchmaker.waitingCount() });
    this.broadcastQueue();
  }

  /**
   * PLAY WITH BOTS (owner, 2026-12-12): a room of this player + 6 bots, formed at once with no
   * queue. Feature testers only, like the whole game (the tester gate is `connect`). Play again
   * in a bot game starts the next bot game at once (`requeueGroup`). Not counted as a queue
   * arrival, so it does not skew the usage history.
   */
  private async startBotGame(userId: string): Promise<void> {
    const level = await this.readyToPlay(userId, true);
    if (level === null) return;
    const unit: QueueUnit = { unitId: `bots:${userId}`, playerIds: [userId], levels: [level], anchorLevel: level, joinedAt: this.clock.now() };
    await this.createBotRoom(unit);
  }

  /** Form a bot game for `unit`'s humans; empty seats are bots. */
  private async createBotRoom(unit: QueueUnit): Promise<void> {
    try {
      const room = await this.createRoom({ units: [unit], bots: IMPOSTER_ROOM_SIZE - unit.playerIds.length, levelGap: 0, waitMs: 0 });
      this.botGames.add(room);
    } catch (err) {
      console.error('[imposter] bot game failed:', err instanceof Error ? err.message : err);
      for (const id of unit.playerIds) {
        this.players.get(id)?.conn.send({ type: 'refused', action: 'playBots', problem: 'notAllowed', message: "Couldn't start a bot game. Please try again." });
      }
    }
  }

  private leaveQueue(userId: string): void {
    const unit = this.matchmaker.unitOf(userId);
    if (!unit) return;
    this.matchmaker.removePlayer(userId);
    if (unit.unitId.startsWith('solo:')) this.log('queueLeave', { waitedMs: this.clock.now() - unit.joinedAt });
    this.broadcastQueue();
  }

  private startTicker(): void {
    if (this.ticker) return;
    this.ticker = setInterval(() => this.tick(), QUEUE_TICK_MS);
    this.ticker.unref?.();
  }

  /** One matchmaking pass. Exposed for tests. */
  tick(): void {
    const formed = this.matchmaker.tick(this.clock.now());
    for (const room of formed) {
      void this.createRoom(room).catch((err) => {
        console.error('[imposter] room creation failed:', err instanceof Error ? err.message : err);
        // Put the players back at the head of the queue rather than strand them.
        for (const u of room.units) this.matchmaker.add(u, false, this.clock.now());
      });
    }
    if (formed.length) this.broadcastQueue();
  }

  // ── Rooms ─────────────────────────────────────────────────────────────────────────────

  private async createRoom(formed: FormedRoom): Promise<ImposterRoom> {
    const humanIds = formed.units.flatMap((u) => u.playerIds);
    const level = roomLevel(formed.units.flatMap((u) => u.levels));
    const object = drawTarget(level, this.rng);
    const warnPhrases = warningPhrasesFromGlosses(await this.glossesFor(object.word));

    // A Play-again group's old room is replaced by this one (its chat does not carry over).
    for (const unit of formed.units) {
      if (!unit.unitId.startsWith('room:')) continue;
      const old = [...this.rooms].find((r) => r.roomId === unit.unitId.slice('room:'.length));
      if (old) this.disposeRoom(old);
    }

    const players: RoomPlayer[] = humanIds.map((id) => ({ playerId: id, name: this.players.get(id)?.name ?? 'Player', isBot: false }));
    // Bots are HIDDEN (owner, 2026-12-12): ordinary names from the Arena's filler pool, never a
    // "Bot" label, and the snapshot does not say which seats they are (§ 3b).
    const names = fillerNames(formed.bots, new Set(players.map((p) => p.name)));
    names.forEach((name, b) => players.push({ playerId: `bot:${b + 1}`, name, isBot: true }));
    // Seat order is the room's own shuffle of roles/turns; the list order only sets seat numbers.
    const room = new ImposterRoom({
      roomId: randomUUID(),
      language: LANGUAGE,
      level,
      players: this.shuffle(players),
      object,
      warnPhrases,
      clock: this.clock,
      rng: this.rng,
      hooks: {
        changed: (r) => this.scheduleBroadcast(r),
        playAgain: (r, ids) => this.requeueGroup(r, ids),
        empty: (r) => this.disposeRoom(r),
        log: (event, data) => this.log(event, { roomId: room.roomId, ...data }),
      },
    });
    this.rooms.add(room);
    for (const id of humanIds) this.roomOf.set(id, room);
    this.log('roomFormed', { roomId: room.roomId, level, levelGap: formed.levelGap, waitMs: formed.waitMs, humans: humanIds.length, bots: formed.bots });
    room.start();
    // Anyone who disconnected while the room was being made starts AFK.
    for (const id of humanIds) if (!this.players.has(id)) room.leave(id);
    return room;
  }

  /** Every remaining human pressed Play again: queue them as one group at the room's level. */
  private requeueGroup(room: ImposterRoom, playerIds: string[]): void {
    const now = this.clock.now();
    if (this.botGames.has(room)) {
      // A bot game's Play again is the next bot game, at once. The `room:` unit id makes
      // createRoom dispose the old room.
      const levels = playerIds.map((id) => this.players.get(id)?.level ?? room.level);
      this.log('botReplay', { roomId: room.roomId });
      void this.createBotRoom({ unitId: `room:${room.roomId}`, playerIds: [...playerIds], levels, anchorLevel: room.level, joinedAt: now });
      return;
    }
    this.matchmaker.add(
      {
        unitId: `room:${room.roomId}`,
        playerIds: [...playerIds],
        levels: playerIds.map((id) => this.players.get(id)?.level ?? room.level),
        anchorLevel: room.level,
        joinedAt: now,
      },
      false,
      now,
    );
    this.log('refill', { roomId: room.roomId, humans: playerIds.length });
    this.scheduleBroadcast(room);
  }

  /** Out of the room: AFK during an active game; gone from the open room (and its refill group). */
  private leaveRoom(userId: string): void {
    const room = this.roomOf.get(userId);
    if (!room) return;
    const active = room.isActiveGame();
    if (room.phase === 'refill') this.matchmaker.removePlayer(userId);
    room.leave(userId);
    if (!active) {
      this.roomOf.delete(userId);
      if (room.isEmptyRefill()) this.disposeRoom(room);
    }
  }

  private disposeRoom(room: ImposterRoom): void {
    if (!this.rooms.delete(room)) return;
    this.botGames.delete(room);
    room.dispose();
    this.matchmaker.remove(`room:${room.roomId}`);
    for (const [userId, r] of this.roomOf) if (r === room) this.roomOf.delete(userId);
  }

  private async glossesFor(word: string): Promise<string[]> {
    const cached = this.glossCache.get(word);
    if (cached) return cached;
    let glosses: string[] = [];
    try {
      const entry = await this.dictionary.findByWord1(word, LANGUAGE);
      glosses = parseGlosses(entry?.definitions);
    } catch (err) {
      // No glosses only means no English warning; the target-word warning still works.
      console.error('[imposter] gloss lookup failed:', err instanceof Error ? err.message : err);
    }
    this.glossCache.set(word, glosses);
    return glosses;
  }

  // ── Pinyin + gloss for shown words ───────────────────────────────────────────────────

  /**
   * The cached pinyin and dd of each word, for the snapshot's `pinyin` and `gloss` maps. A word
   * not cached yet is resolved in the background and the room re-broadcast when it lands, so
   * its pinyin and gloss appear a moment after the word (the snapshot never waits on the
   * database).
   */
  private wordFactsFor(
    words: readonly (string | null)[],
    room: ImposterRoom,
  ): { pinyin: Record<string, string>; gloss: Record<string, string> } {
    const pinyin: Record<string, string> = {};
    const gloss: Record<string, string> = {};
    for (const word of words) {
      if (!word) continue;
      const cached = this.wordFactsCache.get(word);
      if (cached) {
        if (cached.pinyin) pinyin[word] = cached.pinyin;
        if (cached.gloss) gloss[word] = cached.gloss;
        continue;
      }
      if (this.wordFactsPending.has(word)) continue;
      this.wordFactsPending.add(word);
      this.resolveWordFacts(word)
        .then((facts) => {
          // Bounded: words are short and few, but the process is long-lived.
          if (this.wordFactsCache.size >= WORD_FACTS_CACHE_MAX) this.wordFactsCache.clear();
          this.wordFactsCache.set(word, facts);
        })
        .catch((err) => {
          console.error('[imposter] word lookup failed:', err instanceof Error ? err.message : err);
          this.wordFactsCache.set(word, { pinyin: null, gloss: null });
        })
        .finally(() => {
          this.wordFactsPending.delete(word);
          if (this.rooms.has(room)) this.scheduleBroadcast(room);
        });
    }
    return { pinyin, gloss };
  }

  /**
   * PINYIN: the word's det reading (`resolveDefaultPronunciation`: no sense is chosen here). An
   * emitted word need not be a det headword, so a miss falls back to reading it CHARACTER BY
   * CHARACTER from each character's own entry. Null when any character has no reading: cpcd zips
   * syllables to characters by position, so a partial reading would misplace every syllable.
   *
   * GLOSS: the headword's dd (`resolveDisplayDefinition`, default sense). Only a det headword
   * has one: the per-character fallback is not a definition of the word, and the tap popup's
   * drill-in (the eip) needs a det row to open.
   */
  private async resolveWordFacts(word: string): Promise<WordFacts> {
    type Entry = Parameters<typeof resolveDefaultPronunciation>[0] & Parameters<typeof resolveDisplayDefinition>[0];
    const whole = (await this.dictionary.findByWord1(word, LANGUAGE)) as (Entry & { definitions?: unknown }) | null;
    let gloss: string | null = null;
    if (whole) {
      const first = Array.isArray(whole.definitions) && typeof whole.definitions[0] === 'string' ? whole.definitions[0] : null;
      gloss = resolveDisplayDefinition({ definition: first, definitionClusters: whole.definitionClusters }) || null;
    }
    const wholeReading = whole ? resolveDefaultPronunciation(whole) : null;
    if (wholeReading) return { pinyin: wholeReading, gloss };
    const chars = Array.from(word);
    if (chars.length < 2) return { pinyin: null, gloss };
    const syllables: string[] = [];
    for (const ch of chars) {
      const entry = await this.dictionary.findByWord1(ch, LANGUAGE);
      const reading = entry ? resolveDefaultPronunciation(entry as Entry) : null;
      const syllable = reading?.trim().split(/\s+/)[0];
      if (!syllable) return { pinyin: null, gloss };
      syllables.push(syllable);
    }
    return { pinyin: syllables.join(' '), gloss };
  }

  // ── Snapshots ─────────────────────────────────────────────────────────────────────────

  /**
   * Coalesce: a room often changes several times in one synchronous burst (an emit starts the
   * next turn, a vote resolves and reveals), so its broadcast waits for the microtask queue.
   */
  private scheduleBroadcast(room: ImposterRoom): void {
    if (this.dirty.has(room)) return;
    this.dirty.add(room);
    queueMicrotask(() => {
      this.dirty.delete(room);
      for (const [userId, r] of this.roomOf) if (r === room) this.sendState(userId);
    });
  }

  private broadcastQueue(): void {
    for (const userId of this.players.keys()) if (this.matchmaker.unitOf(userId)) this.sendState(userId);
  }

  viewFor(userId: string): ImposterView {
    const now = this.clock.now();
    const unit: QueueUnit | undefined = this.matchmaker.unitOf(userId);
    const queue = unit ? { joinedAt: unit.joinedAt, waiting: this.matchmaker.waitingCount(), botFillAt: this.matchmaker.botFillAt(unit) } : null;
    const room = this.roomOf.get(userId);
    const roomView = room?.viewFor(userId) ?? null;
    if (room && roomView) {
      // Pinyin and glosses for exactly the words THIS recipient is shown (their target or hint,
      // the board, the guess), so the maps never carry a word the recipient may not see.
      const shown = [roomView.target, roomView.hint, roomView.guess?.word ?? null, ...roomView.emitted.map((e) => e.word)];
      return { phase: room.phase, serverNow: now, queue, room: { ...roomView, ...this.wordFactsFor(shown, room) } };
    }
    return { phase: unit ? 'queue' : 'idle', serverNow: now, queue, room: null };
  }

  private sendState(userId: string): void {
    this.players.get(userId)?.conn.send({ type: 'state', view: this.viewFor(userId) });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────────────

  /** `[ImposterEvent]` JSON lines (§ 9) — the game's only metrics. */
  private log(event: string, data: Record<string, unknown>): void {
    console.log(`[ImposterEvent] ${JSON.stringify({ event, at: new Date(this.clock.now()).toISOString(), ...data })}`);
  }

  private shuffle<T>(items: T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** Stop the queue ticker and every room (tests; a graceful shutdown). */
  shutdown(): void {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
    for (const room of [...this.rooms]) this.disposeRoom(room);
  }
}

/** det `definitions` arrives as a string[] (pg jsonb) or, from some paths, its JSON text. */
function parseGlosses(value: unknown): string[] {
  let v = value;
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v);
    } catch {
      return [v as string];
    }
  }
  return Array.isArray(v) ? v.filter((g): g is string => typeof g === 'string') : [];
}
