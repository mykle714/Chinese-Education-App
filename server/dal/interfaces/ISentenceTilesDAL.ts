import type { PoolClient } from 'pg';
import type {
  SentenceTilesBoardTile,
  SentenceTilesMoveKind,
  SentenceTilesStatus,
} from '../../contracts/sentenceTiles.js';

/**
 * Data-access contract for Sentence Tiles (migration 204, docs/SENTENCE_TILES_GAME.md
 * § "Data model"): `sentence_tile_games`, `sentence_tile_moves`, `sentence_tile_verdicts`,
 * `sentence_tile_judge_usage`, `sentence_tile_topic_verdicts` (migration 222).
 *
 * NO POLICY HERE. Whose turn it is, what a legal play is and every limit live in
 * SentenceTilesService; the DAL only reads and writes rows. Methods that take a PoolClient are
 * meant to run inside the service's transaction (docs/BACKEND_LAYERING.md § 3).
 */

/** A full `sentence_tile_games` row (the rack / bag columns migration 222 retired are not read). */
export interface SentenceTilesGameRow {
  id: string;
  language: string;
  playerAId: string;
  /** NULL = an open stranger seat (migration 221), or, with a NULL matchLevel, a solo game (migration 223). */
  playerBId: string | null;
  status: SentenceTilesStatus;
  turnUserId: string | null;
  board: SentenceTilesBoardTile[];
  /** What each player can spend on their current or next turn. */
  creditsA: number;
  creditsB: number;
  /** The topic of the turn being played (sentenceTiles/topics.ts). */
  currentTopicId: string | null;
  scoreA: number;
  scoreB: number;
  version: number;
  judgeStartedAt: Date | null;
  winnerId: string | null;
  /** The creator's level (1–6) for a "vs Strangers" game; NULL for a challenge or a solo game (migration 221). */
  matchLevel: number | null;
  createdAt: Date;
  updatedAt: Date;
  finishedAt: Date | null;
}

/** The mutable part of a game, written back whole after a move. */
export type SentenceTilesGameState = Pick<
  SentenceTilesGameRow,
  'status' | 'turnUserId' | 'board' | 'creditsA' | 'creditsB' | 'currentTopicId' | 'scoreA' | 'scoreB' | 'winnerId'
> & { finished: boolean };

export interface SentenceTilesMoveRow {
  id: number;
  gameId: string;
  userId: string;
  turnNumber: number;
  kind: SentenceTilesMoveKind;
  placements: unknown[] | null;
  lineWords: string[] | null;
  points: number;
  /** play / rejected: the verdict this move got (migration 209). NULL for other kinds and pre-209 moves. */
  verdictId: number | null;
  /** The topic the turn was played on (migration 222). */
  topicId: string | null;
  creditsSpent: number;
  topicVerdictId: number | null;
  createdAt: Date;
}

export interface SentenceTilesVerdictRow {
  /** Row id. Absent only on a verdict not yet stored (saveVerdict's input). */
  id?: number;
  language: string;
  line: string;
  legal: boolean;
  reason: string | null;
  /** Judge v4+: the most natural way to say the line, with any words (migration 209). */
  naturalPhrasing: string | null;
  /** Judge v4+: one free-grammar-particle tip (migration 209). */
  grammarTip: string | null;
  model: string;
  /** The judge setup that made the verdict (sentenceJudge.ts → SENTENCE_JUDGE_VERSION). */
  judgeVersion: number;
}

/** One `sentence_tile_topic_verdicts` row (migration 222). */
export interface SentenceTilesTopicVerdictRow {
  /** Absent only on a rating not yet stored. */
  id?: number;
  language: string;
  line: string;
  topicId: string;
  /** topicJudge.ts → TOPIC_JUDGE_VERSION. */
  judgeVersion: number;
  rating: number;
  reason: string | null;
  model: string;
}

/** One `sentence_tile_messages` row (migration 217). */
export interface SentenceTilesMessageRow {
  id: number;
  gameId: string;
  userId: string;
  body: string;
  createdAt: Date;
}

export interface SentenceTilesPlayerIdentity {
  userId: string;
  name: string | null;
  username: string;
}

export interface ISentenceTilesDAL {
  /**
   * Serialize game creation for these users (pg_advisory_xact_lock, ids sorted so concurrent
   * A→B / B→A requests cannot deadlock). Held until the transaction ends.
   */
  lockUsers(userIds: string[], client: PoolClient): Promise<void>;

  /**
   * Serialize "vs Strangers" matching app-wide until the transaction ends, so two waiting
   * players can't each claim the other's open seat at once (two games for one pair). Take it
   * BEFORE lockUsers; no other path takes it.
   */
  lockMatchmaking(client: PoolClient): Promise<void>;

  /**
   * Seat `userId` as playerB in the longest-waiting open stranger game at exactly `level`, and
   * make it active on their turn. Skips their own games, creators blocked either way, and
   * creators they already have an open game with. Null when no game fits.
   */
  claimOpenSeat(userId: string, language: string, level: number, client: PoolClient): Promise<SentenceTilesGameRow | null>;

  /** The user's own stranger game still waiting for someone to join, or null. */
  findOwnOpenSeat(userId: string, client: PoolClient): Promise<SentenceTilesGameRow | null>;

  /** The user's solo game in progress, or null (migration 223). */
  findActiveSolo(userId: string, client: PoolClient): Promise<SentenceTilesGameRow | null>;

  /** The user's best score over their finished solo games, leaving out one game; null when there are none. */
  bestSoloScore(userId: string, excludeGameId: string): Promise<number | null>;

  /**
   * Games the user is in whose status is draft / pending / active — minus other players'
   * drafts against them, which they cannot see (and which are scrapped soon anyway).
   */
  countUnfinishedGames(userId: string, client?: PoolClient): Promise<number>;

  /**
   * Games between these two players, either way round, that are pending or active (the
   * one-open-game-per-pair rule, SentenceTilesService → assertNoOpenGameBetween). Drafts don't
   * count: they are invisible to the opponent and scrapped on leave. `excludeGameId` leaves out
   * the draft being opened.
   */
  countOpenGamesBetween(userA: string, userB: string, excludeGameId: string | null, client?: PoolClient): Promise<number>;

  /**
   * End every unfinished game (draft, pending, active) between two players, either way round,
   * as `cancelled` with no winner — the BLOCK's effect on Sentence Tiles (migration 219,
   * SentenceTilesService.endSharedStateForBlock). Returns how many games ended.
   */
  cancelOpenGamesBetween(userA: string, userB: string, client: PoolClient): Promise<number>;

  /**
   * Hard-delete the challenger's drafts (games with no move played; their moves cascade).
   * `gameId` narrows it to one game; null sweeps them all. A draft whose opening is with the
   * judge right now (`judgeStartedAt` newer than `staleSeconds`) is kept. Returns the count.
   */
  deleteDrafts(challengerId: string, gameId: string | null, staleSeconds: number, client?: PoolClient): Promise<number>;

  insertGame(
    game: Pick<SentenceTilesGameRow, 'language' | 'playerAId' | 'playerBId' | 'turnUserId' | 'creditsA' | 'creditsB' | 'currentTopicId' | 'matchLevel'>,
    client: PoolClient
  ): Promise<SentenceTilesGameRow>;

  /** One game, or null. `forUpdate` row-locks it for the rest of the transaction. */
  findGame(id: string, client?: PoolClient, forUpdate?: boolean): Promise<SentenceTilesGameRow | null>;

  /** Write the mutable state back, bump `version`, clear `judgeStartedAt`. Returns the new row. */
  saveState(id: string, state: SentenceTilesGameState, client: PoolClient): Promise<SentenceTilesGameRow>;

  /**
   * Mark a judge call in flight. Succeeds only when the game is still at `expectedVersion` and
   * no call started in the last `staleSeconds`. Returns false if someone else holds it.
   */
  claimJudge(id: string, expectedVersion: number, staleSeconds: number, client?: PoolClient): Promise<boolean>;

  /** Clear the in-flight marker without changing anything else (judge failed or was refused). */
  releaseJudge(id: string, client?: PoolClient): Promise<void>;

  /** The user's games, newest activity first, with the OTHER player's identity (`userId` null while a stranger seat is open). */
  listGamesForUser(
    userId: string,
    limit: number
  ): Promise<{ game: SentenceTilesGameRow; opponent: Omit<SentenceTilesPlayerIdentity, 'userId'> & { userId: string | null } }[]>;

  getPlayerIdentities(userIds: string[]): Promise<SentenceTilesPlayerIdentity[]>;

  /** Insert a move; returns its id. `verdictId` is set on play / rejected moves only. */
  insertMove(
    move: Pick<SentenceTilesMoveRow, 'gameId' | 'userId' | 'turnNumber' | 'kind' | 'placements' | 'lineWords' | 'points'> &
      Partial<Pick<SentenceTilesMoveRow, 'verdictId' | 'topicId' | 'creditsSpent' | 'topicVerdictId'>>,
    client?: PoolClient
  ): Promise<number>;

  /** Every move of a game, oldest first. */
  listMoves(gameId: string, client?: PoolClient): Promise<SentenceTilesMoveRow[]>;

  /** One move of one game, or null (a move id from another game misses). */
  findMove(gameId: string, moveId: number): Promise<SentenceTilesMoveRow | null>;

  /** Moves that ended a turn (anything but SENTENCE_TILES_NON_TURN_KINDS: 'rejected', 'swap'). The current turn number is this + 1. */
  countCompletedTurns(gameId: string, client?: PoolClient): Promise<number>;

  /** The cached verdict for `line` made by judge version `judgeVersion`; other versions miss. */
  findVerdict(language: string, line: string, judgeVersion: number): Promise<SentenceTilesVerdictRow | null>;

  /** A verdict by id, whatever its judge version. */
  findVerdictById(id: number): Promise<SentenceTilesVerdictRow | null>;

  /**
   * The newest-version verdict for `line` — the fallback for a move made before migration 209,
   * which has no `verdictId`. It may be from a later judge version than the one the move got.
   */
  findLatestVerdict(language: string, line: string): Promise<SentenceTilesVerdictRow | null>;

  /** Insert a verdict; a concurrent insert of the same line + judge version wins and is returned instead. */
  saveVerdict(
    verdict: SentenceTilesVerdictRow & { requestedBy: string }
  ): Promise<SentenceTilesVerdictRow>;

  /** The cached topic rating for `line` on `topicId` made by this judge version, or null. */
  findTopicVerdict(language: string, line: string, topicId: string, judgeVersion: number): Promise<SentenceTilesTopicVerdictRow | null>;

  findTopicVerdictById(id: number): Promise<SentenceTilesTopicVerdictRow | null>;

  /** Insert a rating; a concurrent insert of the same key wins and is returned instead. */
  saveTopicVerdict(verdict: SentenceTilesTopicVerdictRow & { requestedBy: string }): Promise<SentenceTilesTopicVerdictRow>;

  /** Verdicts and topic ratings created in the last 24 hours — each cost a model call (global ceiling). */
  countVerdictsLastDay(): Promise<number>;

  /**
   * Atomically take one judge call from the user's daily budget. Returns false (and changes
   * nothing) when they already hold `limit` calls for `usageDate`.
   */
  reserveJudgeCall(userId: string, usageDate: string, limit: number): Promise<boolean>;

  /** Give a reserved call back (the request never reached the model). */
  refundJudgeCall(userId: string, usageDate: string): Promise<void>;

  getJudgeUsage(userId: string, usageDate: string): Promise<number>;

  // ── Chat (migration 217, docs/SENTENCE_TILES_GAME.md § "Chat") ──

  /** Store one message (the service has already trimmed and validated `body`). */
  insertMessage(gameId: string, userId: string, body: string): Promise<SentenceTilesMessageRow>;

  /** A game's whole thread, oldest first. */
  listMessages(gameId: string): Promise<SentenceTilesMessageRow[]>;

  /** The newest message id in a game, or 0 when it has none — the heartbeat's chat marker. */
  latestMessageId(gameId: string): Promise<number>;

  /** How many messages a game holds (the per-game cap). */
  countMessages(gameId: string): Promise<number>;
}
