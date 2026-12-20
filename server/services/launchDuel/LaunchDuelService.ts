import { randomUUID } from 'node:crypto';
import {
  LAUNCH_CLOSE_REPLACED,
  LAUNCH_TUNING,
  type LaunchClientMessage,
  type LaunchServerEvent,
  type LaunchView,
} from '../../contracts/launchDuel.js';
import type { ILaunchDuelDAL, LaunchWordRow } from '../../dal/interfaces/ILaunchDuelDAL.js';
import type { IUserBlockDAL } from '../../dal/interfaces/IUserBlockDAL.js';
import type { IOnDeckVocabDAL } from '../../dal/interfaces/IOnDeckVocabDAL.js';
import { ForbiddenError } from '../../types/dal.js';
import { SYNTHETIC_NAMES } from '../arenaSynthetic.js';
import type { FlashcardMarkService } from '../FlashcardMarkService.js';
import { LaunchDuelRoom, type LaunchPlayer, type RoomClock } from './LaunchDuelRoom.js';
import { botFillAfterMs, formDuels, type FormedDuel, type QueueEntry } from './matchmaking.js';
import { glossKeyOf, toLaunchWord, type LaunchWord } from './words.js';

/**
 * LaunchDuelService — connections, the queues and every live duel (docs/LAUNCH_GAME.md § 5, § 7, § 9).
 *
 * LAYER: service. The controller authenticates the socket and forwards parsed messages here. This
 * owns the policy around a duel; the duel itself is LaunchDuelRoom:
 *   - the TESTER GATE: `connect` refuses any account without `users."isFeatureTester"`;
 *   - one connection per account: a second tab replaces the first (close 4409);
 *   - matchmaking (formDuels, once a second): same level, no block;
 *   - word supply for the draft and overtime, and the card behind each mark;
 *   - leaving: a closed socket marks the player away, and `hello` puts them back in their duel.
 *
 * Duels live in memory only; a restart ends them all.
 *
 * Referenced by: server/dal/setup.ts, server/controllers/LaunchDuelController.ts.
 */
export interface LaunchConnection {
  send(event: LaunchServerEvent): void;
  close(code: number, reason: string): void;
}

interface Player {
  conn: LaunchConnection;
  name: string;
}

/** The slices of other services/DALs this reads (narrow, so tests can stub them). */
export interface LaunchDuelDeps {
  users: { findById(id: string): Promise<{ isFeatureTester?: boolean; name?: string | null; username?: string } | null> };
  levels: { estimateLevel(userId: string, language: string): Promise<number> };
  words: ILaunchDuelDAL;
  glossGroups: Pick<IOnDeckVocabDAL, 'findMeaningGroupIds'>;
  blocks: Pick<IUserBlockDAL, 'isBlockedEitherWay'>;
  marks: Pick<FlashcardMarkService, 'applyMark'>;
}

const QUEUE_TICK_MS = 1_000;
/** Extra draft words fetched, to replace discards and words that collide. */
const DRAFT_POOL = LAUNCH_TUNING.wordSetSize * 6;
const OVERTIME_POOL = 200;
/** The `surface` on every mark (FlashcardMarkService's suppressed-mark log). */
const MARK_SURFACE = 'launch-duel';

const realClock: RoomClock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as NodeJS.Timeout),
};

const logError = (what: string) => (err: unknown) =>
  console.error(`[launchDuel] ${what} failed:`, err instanceof Error ? err.message : err);

export class LaunchDuelService {
  private readonly players = new Map<string, Player>();
  private readonly roomOf = new Map<string, LaunchDuelRoom>();
  private readonly queue = new Map<string, QueueEntry>();
  /** Players whose queue entry or duel is being prepared, with their shown queue state. */
  private readonly preparing = new Map<string, { joinedAt: number }>();
  private ticker: NodeJS.Timeout | null = null;

  constructor(
    private readonly deps: LaunchDuelDeps,
    private readonly clock: RoomClock = realClock,
    private readonly random: () => number = Math.random,
    private readonly botFillMs: number = botFillAfterMs(),
  ) {}

  // ── Connections ───────────────────────────────────────────────────────────────────────

  /** A socket said `hello`. A player with a live duel goes straight back into it. */
  async connect(userId: string, conn: LaunchConnection): Promise<void> {
    const user = await this.deps.users.findById(userId);
    if (!user?.isFeatureTester) throw new ForbiddenError('Launch is only open to feature testers right now');
    const previous = this.players.get(userId);
    const name = user.name?.trim() || (user.username ? `@${user.username}` : 'Player');
    this.players.set(userId, { conn, name });
    if (previous && previous.conn !== conn) previous.conn.close(LAUNCH_CLOSE_REPLACED, 'replaced');
    this.roomOf.get(userId)?.setAway(userId, false);
    this.sendState(userId);
  }

  /** The socket closed. Ignored if a newer socket already replaced it. */
  disconnect(userId: string, conn: LaunchConnection): void {
    if (this.players.get(userId)?.conn !== conn) return;
    this.players.delete(userId);
    this.leaveQueue(userId);
    this.leaveFinished(userId);
    this.roomOf.get(userId)?.setAway(userId, true);
  }

  async handle(userId: string, msg: LaunchClientMessage): Promise<void> {
    if (!this.players.has(userId)) return;
    const room = this.roomOf.get(userId);
    switch (msg.type) {
      case 'queue': return this.joinQueue(userId);
      case 'leaveQueue': this.leaveQueue(userId); break;
      case 'leave': this.leaveFinished(userId); break;
      case 'away': room?.setAway(userId, msg.away === true); return;
      case 'grab': room?.grab(userId, Number(msg.slot), Number(msg.wordId)); return;
      case 'release': room?.release(userId, Number(msg.slot)); return;
      case 'discard': room?.discard(userId, Number(msg.slot), Number(msg.wordId)); return;
      case 'drop': room?.drop(userId, Number(msg.blockId), Number(msg.wordId)); return;
      case 'dismiss': room?.dismiss(userId, Number(msg.blockId)); return;
      default: return;
    }
    this.sendState(userId);
  }

  // ── Queue ─────────────────────────────────────────────────────────────────────────────

  private async joinQueue(userId: string): Promise<void> {
    this.leaveFinished(userId);
    if (this.roomOf.has(userId) || this.queue.has(userId) || this.preparing.has(userId)) return this.sendState(userId);
    const ticket = { joinedAt: this.clock.now() };
    this.preparing.set(userId, ticket);
    this.sendState(userId);
    try {
      const level = await this.deps.levels.estimateLevel(userId, 'zh');
      // Someone may join while a lookup is awaited, so loop until everyone queued is checked.
      const checked = new Set<string>();
      const blocked = new Set<string>();
      for (;;) {
        const unchecked = [...this.queue.values()].filter((e) => !checked.has(e.playerId));
        if (unchecked.length === 0) break;
        await Promise.all(unchecked.map(async ({ playerId }) => {
          checked.add(playerId);
          if (await this.deps.blocks.isBlockedEitherWay(userId, playerId)) blocked.add(playerId);
        }));
      }
      // They may have cancelled (or cancelled and rejoined) while this was looked up.
      if (this.preparing.get(userId) !== ticket) return;
      this.queue.set(userId, { playerId: userId, level, ...ticket, blocked });
      this.startTicker();
    } catch (err) {
      logError('joining the queue')(err);
    } finally {
      if (this.preparing.get(userId) === ticket) this.preparing.delete(userId);
    }
    this.sendState(userId);
  }

  private leaveQueue(userId: string): void {
    this.queue.delete(userId);
    this.preparing.delete(userId);
  }

  private startTicker(): void {
    if (this.ticker) return;
    this.ticker = setInterval(() => this.tick(), QUEUE_TICK_MS);
    this.ticker.unref?.();
  }

  /** One matchmaking pass; the ticker stops itself when nobody waits. Exposed for tests. */
  tick(): void {
    for (const duel of formDuels([...this.queue.values()], this.clock.now(), this.botFillMs)) {
      for (const p of duel.players) {
        this.queue.delete(p.playerId);
        this.preparing.set(p.playerId, p);
      }
      void this.startDuel(duel).catch((err) => {
        logError('starting a duel')(err);
        for (const p of duel.players) {
          if (this.preparing.get(p.playerId) !== p) continue;
          this.preparing.delete(p.playerId);
          this.players.get(p.playerId)?.conn.send({ type: 'error', code: 'internal', message: "Couldn't start the duel. Please try again.", fatal: false });
          this.sendState(p.playerId);
        }
      });
    }
    if (this.queue.size === 0 && this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  // ── Duels ─────────────────────────────────────────────────────────────────────────────

  private async startDuel(duel: FormedDuel): Promise<void> {
    const { players } = duel;
    const [{ level }] = players;
    const ids = players.map((p) => p.playerId);
    const [draftRows, sharedRows, easyRows] = await Promise.all([
      this.deps.words.findWordsAtLevel(level, LAUNCH_TUNING.maxWordChars, DRAFT_POOL),
      this.deps.words.findSharedLearningWords(ids, LAUNCH_TUNING.maxWordChars, OVERTIME_POOL),
      this.deps.words.findEasiestUnknownWords(ids, LAUNCH_TUNING.maxWordChars, OVERTIME_POOL),
    ]);
    const draft = await this.toWords(draftRows);
    if (draft.length < LAUNCH_TUNING.wordSetSize) throw new Error(`only ${draft.length} playable words at level ${level}`);
    const overtime = await this.toWords([...sharedRows, ...easyRows]);

    // Anyone who left while the words loaded: the others go back to the head of the queue.
    if (players.some((p) => this.preparing.get(p.playerId) !== p)) {
      for (const p of players) {
        if (this.preparing.get(p.playerId) !== p) continue;
        this.preparing.delete(p.playerId);
        this.queue.set(p.playerId, p);
        this.startTicker();
      }
      return;
    }

    const seats: LaunchPlayer[] = ids.map((id) => ({ playerId: id, name: this.players.get(id)?.name ?? 'Player', isBot: false }));
    if (seats.length === 1) seats.push({ playerId: 'bot', name: this.botName(seats[0].name), isBot: true });
    const roomId = randomUUID();
    const room: LaunchDuelRoom = new LaunchDuelRoom(
      roomId, [seats[0], seats[1]], level, draft, overtime,
      {
        onChange: () => { for (const id of ids) if (this.roomOf.get(id) === room) this.sendState(id); },
        onMark: (id, word, isCorrect) => void this.mark(id, word, isCorrect).catch(logError('marking')),
        onOver: (reason) => {
          console.log(`[LaunchDuelEvent] over room=${roomId} level=${level} bot=${players.length === 1} reason=${reason}`);
          // A player who is gone when it ends has no result to come back to.
          for (const id of ids) if (!this.players.has(id) && this.roomOf.get(id) === room) this.roomOf.delete(id);
        },
      },
      this.clock, this.random,
    );
    for (const id of ids) {
      this.preparing.delete(id);
      this.roomOf.set(id, room);
      this.sendState(id);
    }
  }

  /** An ordinary name from the Arena's filler pool, so a bot looks like any stranger. */
  private botName(taken: string): string {
    const names = SYNTHETIC_NAMES.filter((n) => n !== taken);
    return names[Math.floor(this.random() * names.length)];
  }

  private async toWords(rows: LaunchWordRow[]): Promise<LaunchWord[]> {
    const groups = await this.deps.glossGroups.findMeaningGroupIds([...new Set(rows.map(glossKeyOf).filter(Boolean))]);
    const byKey = new Map(groups.map((g) => [g.glossKey, g.meaningGroupId]));
    return rows.map((r) => toLaunchWord(r, byKey)).filter((w): w is LaunchWord => w !== null);
  }

  /**
   * Record a mark. The player may have no card for the word, so a hidden `tracked` row is made
   * for it on its first mark (docs/PROVISIONAL_CARDS.md § "Tracked rows"). Cooldowns and every
   * other mark rule are FlashcardMarkService's.
   */
  private async mark(userId: string, word: string, isCorrect: boolean): Promise<void> {
    const cardId = await this.deps.words.ensureWordCard(userId, word);
    if (cardId === null) return;
    await this.deps.marks.applyMark({
      userId, cardId, isCorrect, markType: 'reading', surface: MARK_SURFACE,
    });
  }

  /** Step out of a FINISHED duel. A live one cannot be left this way: leaving just stops acting. */
  private leaveFinished(userId: string): void {
    const room = this.roomOf.get(userId);
    if (!room?.isOver) return;
    this.roomOf.delete(userId);
    if (!room.humanIds.some((id) => this.roomOf.get(id) === room)) room.dispose();
  }

  // ── Snapshots ─────────────────────────────────────────────────────────────────────────

  private sendState(userId: string): void {
    this.players.get(userId)?.conn.send({ type: 'state', view: this.viewFor(userId) });
  }

  private viewFor(userId: string): LaunchView {
    const serverNow = this.clock.now();
    const inRoom = this.roomOf.get(userId)?.viewFor(userId);
    if (inRoom) return { phase: inRoom.phase, serverNow, queue: null, room: inRoom.room };
    const waiting = this.queue.get(userId) ?? this.preparing.get(userId);
    return {
      phase: waiting ? 'queue' : 'idle',
      serverNow,
      queue: waiting ? { joinedAt: waiting.joinedAt } : null,
      room: null,
    };
  }
}
