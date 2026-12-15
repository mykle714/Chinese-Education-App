import type { PoolClient } from 'pg';
import {
  SENTENCE_TILES_CHAT_MAX_CHARS,
  SENTENCE_TILES_CHAT_MAX_MESSAGES,
  SENTENCE_TILES_DAILY_JUDGE_LIMIT,
  SENTENCE_TILES_FREE_WORDS,
  SENTENCE_TILES_GLOBAL_DAILY_JUDGE_LIMIT,
  SENTENCE_TILES_MAX_ACTIVE_GAMES,
  SENTENCE_TILES_NON_TURN_KINDS,
  SENTENCE_TILES_TURNS_PER_PLAYER,
} from '../contracts/sentenceTiles.js';
import type {
  SentenceTilesChatMessageView,
  SentenceTilesDirection,
  SentenceTilesGameSummary,
  SentenceTilesGameView,
  SentenceTilesMoveResponse,
  SentenceTilesMoveView,
  SentenceTilesPlacement,
  SentenceTilesRackTile,
  SentenceTilesVerdictView,
  SentenceTilesWordInfo,
} from '../contracts/sentenceTiles.js';
import type { LongDefinitionPart } from '../contracts/wire.js';
import type {
  ISentenceTilesDAL,
  SentenceTilesGameRow,
  SentenceTilesGameState,
  SentenceTilesMessageRow,
  SentenceTilesMoveRow,
  SentenceTilesVerdictRow,
} from '../dal/interfaces/ISentenceTilesDAL.js';
import type { IUserBlockDAL } from '../dal/interfaces/IUserBlockDAL.js';
import type { BlockSeveranceHook } from './FollowsService.js';
import type { IDictionaryDAL } from '../dal/interfaces/IDictionaryDAL.js';
import { dbManager } from '../dal/base/DatabaseManager.js';
import {
  ConflictError,
  DALError,
  ForbiddenError,
  NotFoundError,
  RateLimitError,
  ValidationError,
  type TransactionRunner,
} from '../types/dal.js';
import { resolveDisplayDefinition, resolveDisplayPronunciation } from '../utils/definitions.js';
import { ALL_TILES, authoredReading, bagOf, dealRack, refillInPlace, tilePoints } from './sentenceTiles/bag.js';
import { PlayRuleError, lineKey, resolvePlay, scoreLine } from './sentenceTiles/rules.js';
import { judgeLine, SENTENCE_JUDGE_VERSION } from './sentenceTiles/sentenceJudge.js';

/**
 * Sentence Tiles — game policy (docs/SENTENCE_TILES_GAME.md).
 *
 * A correspondence game between two friends. playerA (the challenger) creates the game and
 * plays the opening; the game stays invisible to the opponent until then ('draft'). The
 * opponent's first move of any kind is the accept ('pending' → 'active'); they may decline
 * instead. The server holds both racks; a client only ever sees its own rack. Tiles are drawn
 * from four bottomless POS bags (sentenceTiles/bag.ts), and the game ends after
 * SENTENCE_TILES_TURNS_PER_PLAYER turns each (advanceTurn).
 *
 * ── A draft is not a game ──
 * A game with no move played is not a legal state; the 'draft' row exists only because the
 * challenger needs a dealt rack to compose the opening. It is scrapped (hard-deleted, like an
 * empty new doc) the moment the challenger leaves it — the page's DELETE on leave
 * (discardDraft) — and, as a backstop for a killed app, every list read and every new game
 * sweeps the caller's leftover drafts (deleteDrafts). No list ever shows a draft, and a
 * withdraw on a draft is a discard, not a 'cancelled' row.
 *
 * ── One open game per pair (owner, 2026-12-09) ──
 * Two players may have only ONE game between them that is pending or active, whoever started
 * it. Checked under the pair's advisory lock (lockUsers) at both points a game becomes open:
 * creating it (createGame), and the draft's opening move turning it 'pending' (playTiles /
 * pass on a draft) — the second catches two friends who each drafted a challenge to the other
 * at the same time. A draft itself doesn't count (invisible to the opponent, scrapped on leave).
 * assertNoOpenGameBetween; ISentenceTilesDAL → countOpenGamesBetween.
 *
 * ── Who may play (testing phase) ──
 * Feature testers only (`users.isFeatureTester`), checked on every endpoint. Both players must
 * be testers and accepted friends.
 *
 * ── AI spend protection (§ "Abuse protection") ──
 * Only a line never judged before costs a model call; every verdict is cached by line. Before a
 * call, in order:
 *   1. the line is built server-side from rack + board tiles (no client text reaches the model);
 *   2. the rolling 24 h global ceiling has room;
 *   3. the game has no judge call in flight (claimJudge — one atomic UPDATE with a version check);
 *   4. the player's daily budget has room (reserveJudgeCall — one atomic conditional upsert).
 * There is no per-turn rejection cap (removed by the owner 2026-12-09, when the daily budget
 * dropped to 10): a player may retry a turn's line until their daily checks run out.
 * A call that never reached Anthropic is refunded. The global write limiter
 * (middleware/rateLimits.ts → writeLimiter) bounds raw request volume behind all of this.
 *
 * ── Concurrency ──
 * Every state change runs in a transaction holding the game row (`FOR UPDATE`). A play is
 * judged OUTSIDE any transaction (a model call takes seconds), then applied in a second one
 * that re-checks the version it was judged against; if the game moved on meanwhile the play is
 * refused with a 409.
 *
 * LAYER: service. Depends on ISentenceTilesDAL, IUserBlockDAL (a block forbids games both
 * ways, migration 219), IDictionaryDAL (word display facts), a user lookup (tester flag), and
 * a TransactionRunner. Implements BlockSeveranceHook: FollowsService.block ends the pair's
 * open games through it.
 */

/** The slice of IUserDAL this service reads. */
export interface SentenceTilesUserLookup {
  findById(userId: string): Promise<{ isFeatureTester?: boolean } | null>;
}

/** A judge marker older than this is treated as abandoned (server restart mid-call). */
const JUDGE_STALE_SECONDS = 60;
/** Games returned by the list. */
const LIST_LIMIT = 50;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SentenceTilesService implements BlockSeveranceHook {
  /** word → display facts, loaded once per process for the whole tile set (see wordInfo). */
  private wordInfoPromise: Promise<Map<string, SentenceTilesWordInfo>> | null = null;

  constructor(
    private dal: ISentenceTilesDAL,
    private blockDAL: IUserBlockDAL,
    private dictionaryDAL: IDictionaryDAL,
    private userDAL: SentenceTilesUserLookup,
    private txRunner: TransactionRunner = dbManager
  ) {}

  // ───────────────────────────────────────────────────────────────────────────
  // Reads
  // ───────────────────────────────────────────────────────────────────────────

  async listGames(userId: string): Promise<SentenceTilesGameSummary[]> {
    await this.assertTester(userId);
    // Backstop sweep: a draft the page never got to discard (app killed, request lost).
    await this.dal.deleteDrafts(userId, null, JUDGE_STALE_SECONDS);
    const rows = await this.dal.listGamesForUser(userId, LIST_LIMIT);
    return rows.map(({ game, opponent }) => {
      const isA = game.playerAId === userId;
      return {
        id: game.id,
        status: game.status,
        opponent: { ...opponent, score: isA ? game.scoreB : game.scoreA },
        yourScore: isA ? game.scoreA : game.scoreB,
        youAreChallenger: isA,
        isYourTurn: game.turnUserId === userId,
        winnerId: game.winnerId,
        updatedAt: new Date(game.updatedAt).toISOString(),
      };
    });
  }

  /**
   * The game as `userId` may see it. With `sinceVersion`, returns null when nothing changed —
   * the heartbeat poll's cheap path (the controller answers 204).
   *
   * `sinceChatId` (the newest chat message id on screen) widens "nothing changed" to the chat
   * too: a message does not bump `version` (§ "Chat" — `version` is the moves' optimistic lock),
   * so the poll also compares the thread's newest id. Omitted, only the version is compared.
   */
  async getGame(
    userId: string,
    gameId: string,
    usageDate: string,
    sinceVersion?: number,
    sinceChatId?: number
  ): Promise<SentenceTilesGameView | null> {
    await this.assertTester(userId);
    const game = await this.loadParticipantGame(userId, gameId);
    if (sinceVersion !== undefined && game.version === sinceVersion) {
      if (sinceChatId === undefined) return null;
      if ((await this.dal.latestMessageId(game.id)) === sinceChatId) return null;
    }
    return this.buildView(userId, game, usageDate);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Chat (migration 217, docs/SENTENCE_TILES_GAME.md § "Chat")
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Post a free-text message to the game's thread. Either player, while the game is `draft`,
   * `pending` or `active`; an ended game's thread is read-only.
   *
   * A DRAFT may carry messages (owner, 2026-12-12): the challenger writes alongside their opening,
   * and the opponent reads them once the challenge arrives (a draft is invisible to them until
   * then — loadParticipantGame). A draft that is never sent is hard-deleted (deleteDrafts), and its
   * messages go with it (`sentence_tile_messages."gameId"` ON DELETE CASCADE).
   * Returns the whole thread so the client can swap it in without touching the game state.
   * Abuse bounds: the length cap, the per-game message cap, and the global writeLimiter.
   */
  async sendMessage(userId: string, gameId: string, rawBody: unknown): Promise<SentenceTilesChatMessageView[]> {
    await this.assertTester(userId);
    const game = await this.loadParticipantGame(userId, gameId);
    if (!['draft', 'pending', 'active'].includes(game.status)) throw new ValidationError('This game is over');
    const body = typeof rawBody === 'string' ? rawBody.trim() : '';
    if (!body) throw new ValidationError('Message is empty');
    if (body.length > SENTENCE_TILES_CHAT_MAX_CHARS) {
      throw new ValidationError(`Messages can be at most ${SENTENCE_TILES_CHAT_MAX_CHARS} characters`);
    }
    // A COUNT then INSERT without a lock can overshoot by a message or two under a race; the cap
    // only bounds storage, so that slack is harmless.
    if ((await this.dal.countMessages(game.id)) >= SENTENCE_TILES_CHAT_MAX_MESSAGES) {
      throw new ValidationError('This chat is full');
    }
    await this.dal.insertMessage(game.id, userId, body);
    return (await this.dal.listMessages(game.id)).map(chatMessageView);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Lifecycle
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * BlockSeveranceHook: cancel every unfinished game between the pair, inside the block's
   * transaction (FollowsService.block). No winner — a block is a safety exit, not a forfeit.
   */
  async endSharedStateForBlock(userA: string, userB: string, client: PoolClient): Promise<void> {
    await this.dal.cancelOpenGamesBetween(userA, userB, client);
  }

  /**
   * Create a draft against another player and deal both racks. The challenger moves first.
   * Anyone not blocked either way may be challenged (migration 219; it had to be a friend
   * until then). A block answers the same as an unknown account, so it is never disclosed.
   */
  async createGame(userId: string, opponentId: string, usageDate: string): Promise<SentenceTilesGameView> {
    await this.assertTester(userId);
    if (typeof opponentId !== 'string' || !UUID_RE.test(opponentId)) throw new ValidationError('opponentId is required');
    if (opponentId === userId) throw new ValidationError("You can't challenge yourself");

    const [opponent, blocked] = await Promise.all([
      this.userDAL.findById(opponentId),
      this.blockDAL.isBlockedEitherWay(userId, opponentId),
    ]);
    if (!opponent || blocked) throw new NotFoundError('User not found');
    if (!opponent.isFeatureTester) {
      throw new ValidationError("Sentence Tiles is still in testing; your friend can't play yet");
    }

    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      // The cap is a COUNT, so it is checked under an advisory lock on both users
      // (docs/API_ABUSE_HARDENING.md § 1a).
      await this.dal.lockUsers([userId, opponentId], client);
      // At most one draft per challenger: starting a new game scraps any one left behind.
      await this.dal.deleteDrafts(userId, null, JUDGE_STALE_SECONDS, client);
      await this.assertNoOpenGameBetween(userId, opponentId, null, client);
      if ((await this.dal.countUnfinishedGames(userId, client)) >= SENTENCE_TILES_MAX_ACTIVE_GAMES) {
        throw new ValidationError(`You already have ${SENTENCE_TILES_MAX_ACTIVE_GAMES} games going. Finish one first.`);
      }
      if ((await this.dal.countUnfinishedGames(opponentId, client)) >= SENTENCE_TILES_MAX_ACTIVE_GAMES) {
        throw new ValidationError('Your friend has too many games going right now.');
      }
      // Bottomless bags (2026-12-02): nothing to compose up front, so the stored `bag` stays empty
      // for new games (the column is vestigial — docs/DEFERRED_WORK.md).
      const taken = new Set<number>();
      const rackA = dealRack(taken);
      const rackB = dealRack(taken);
      return this.dal.insertGame(
        { language: 'zh', playerAId: userId, playerBId: opponentId, turnUserId: userId, rackA, rackB, bag: [] },
        client
      );
    });
    return this.buildView(userId, game, usageDate);
  }

  /** The opponent turns down a challenge they have not answered yet. */
  async decline(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesMoveResponse> {
    return this.endEarly(userId, gameId, usageDate, (game) => {
      if (game.status !== 'pending' || game.playerBId !== userId) throw new ValidationError('There is no challenge to decline');
      return 'declined';
    });
  }

  /**
   * The challenger withdraws a challenge the opponent has seen but not accepted. A draft is
   * never withdrawn — it is discarded (discardDraft), leaving no row behind.
   */
  async cancel(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesMoveResponse> {
    return this.endEarly(userId, gameId, usageDate, (game) => {
      if (game.status !== 'pending' || game.playerAId !== userId) {
        throw new ValidationError('Only an unaccepted challenge can be withdrawn');
      }
      return 'cancelled';
    });
  }

  /**
   * Scrap the caller's draft: the challenger left it without an opening move. Idempotent and
   * silent — a game that is not the caller's draft (already sent, already gone, someone else's)
   * is left alone — because the client fires it blind on leave (page unmount / pagehide).
   */
  async discardDraft(userId: string, gameId: string): Promise<void> {
    await this.assertTester(userId);
    if (typeof gameId !== 'string' || !UUID_RE.test(gameId)) return;
    await this.dal.deleteDrafts(userId, gameId, JUDGE_STALE_SECONDS);
  }

  /** Concede an active game. The opponent wins. */
  async resign(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      if (g.status !== 'active') throw new ValidationError('Only a game in progress can be resigned');
      const turnNumber = (await this.dal.countCompletedTurns(g.id, client)) + 1;
      await this.dal.insertMove(
        { gameId: g.id, userId, turnNumber, kind: 'resign', placements: null, lineWords: null, points: 0 },
        client
      );
      return this.dal.saveState(
        g.id,
        { ...stateOf(g), status: 'finished', turnUserId: null, winnerId: otherPlayer(g, userId), finished: true },
        client
      );
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Moves
  // ───────────────────────────────────────────────────────────────────────────

  /** Place tiles. The line is judged (cache first), then applied or logged as rejected. */
  async playTiles(
    userId: string,
    gameId: string,
    placements: SentenceTilesPlacement[],
    direction: SentenceTilesDirection,
    usageDate: string
  ): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);

    // ── Phase 1: validate against a snapshot (no lock; phase 3 re-checks the version) ──
    const snapshot = await this.loadParticipantGame(userId, gameId);
    assertYourMove(snapshot, userId);
    // An opening that couldn't be sent anyway shouldn't spend a judge call (re-checked under lock below).
    if (snapshot.status === 'draft') await this.assertNoOpenGameBetween(snapshot.playerAId, snapshot.playerBId, snapshot.id);
    const turnNumber = (await this.dal.countCompletedTurns(snapshot.id)) + 1;
    const { lineWords } = this.resolveOrThrow(snapshot, userId, placements, direction, turnNumber);
    const key = lineKey(lineWords);

    // ── Phase 2: the verdict — cached (from the CURRENT judge version only), or one guarded model call ──
    const verdict =
      (await this.dal.findVerdict(snapshot.language, key, SENTENCE_JUDGE_VERSION)) ??
      (await this.judgeFresh(snapshot, userId, lineWords, usageDate));

    // ── Phase 3: apply against the locked row, if it has not moved on ──
    let points = 0;
    let moveId = 0;
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      if (g.version !== snapshot.version) {
        await this.dal.releaseJudge(g.id, client);
        throw new ConflictError('The game changed while your line was being judged. Reload and try again.');
      }
      const resolved = this.resolveOrThrow(g, userId, placements, direction, turnNumber);
      // The opening turns a draft 'pending': one open game per pair (header).
      if (g.status === 'draft' && verdict.legal) await this.openDraftOrThrow(g, client);

      if (!verdict.legal) {
        moveId = await this.dal.insertMove(
          {
            gameId: g.id, userId, turnNumber, kind: 'rejected',
            placements: resolved.placed.map(({ tileId, row, col, word }) => ({ tileId, row, col, word })),
            lineWords, points: 0, verdictId: verdict.id ?? null,
          },
          client
        );
        await this.dal.releaseJudge(g.id, client);
        return g; // a rejection does not change the game, so no version bump
      }

      points = scoreLine(lineWords);
      const isA = g.playerAId === userId;
      // Free grammar tiles (tileId null) came from no rack slot, so they refill nothing.
      const placedIds = new Set(resolved.placed.flatMap((t) => (t.tileId === null ? [] : [t.tileId])));
      // Each placed tile's slot gets a new draw from the same POS bag, so the kept tiles stay where they were.
      const rack = refillInPlace(isA ? g.rackA : g.rackB, placedIds, liveTileIds(g));

      const state: SentenceTilesGameState = {
        ...stateOf(g),
        board: [...g.board, ...resolved.placed],
        rackA: isA ? rack : g.rackA,
        rackB: isA ? g.rackB : rack,
        scoreA: g.scoreA + (isA ? points : 0),
        scoreB: g.scoreB + (isA ? 0 : points),
        scorelessTurns: 0,
      };
      moveId = await this.dal.insertMove(
        {
          gameId: g.id, userId, turnNumber, kind: 'play',
          placements: resolved.placed.map(({ tileId, row, col, word }) => ({ tileId, row, col, word })),
          lineWords, points, verdictId: verdict.id ?? null,
        },
        client
      );
      return this.dal.saveState(g.id, advanceTurn(g, userId, state, turnNumber), client);
    });

    const [view, verdictView] = await Promise.all([
      this.buildView(userId, game, usageDate),
      this.buildVerdictView({ id: moveId, userId, turnNumber, kind: verdict.legal ? 'play' : 'rejected', lineWords, points }, verdict),
    ]);
    return { outcome: verdict.legal ? 'accepted' : 'rejected', verdict: verdictView, game: view };
  }

  /**
   * Reopen one judged move's verdict popup from the moves log (GET …/:id/moves/:moveId/verdict).
   * Plays from either player are open; a rejected attempt only to the player who made it, the
   * rule the game view's move list follows. A move made before migration 209 has no `verdictId`,
   * so it gets the newest verdict for its line (possibly a later judge version than it got).
   */
  async getMoveVerdict(userId: string, gameId: string, moveId: number): Promise<SentenceTilesVerdictView> {
    await this.assertTester(userId);
    const game = await this.loadParticipantGame(userId, gameId);
    if (!Number.isSafeInteger(moveId) || moveId <= 0) throw new NotFoundError('Move not found');
    const move = await this.dal.findMove(game.id, moveId);
    const visible = move && (move.kind === 'play' || (move.kind === 'rejected' && move.userId === userId));
    if (!move || !visible || !move.lineWords?.length) throw new NotFoundError('Move not found');
    const verdict =
      (move.verdictId !== null ? await this.dal.findVerdictById(move.verdictId) : null) ??
      (await this.dal.findLatestVerdict(game.language, lineKey(move.lineWords)));
    if (!verdict) throw new NotFoundError('No ruling is stored for this line');
    return this.buildVerdictView({ ...move, lineWords: move.lineWords }, verdict);
  }

  /**
   * The FREE swap (owner, 2026-12-09): trade any rack tiles for fresh draws from the same POS
   * bags, once per turn, WITHOUT using the turn — the player then plays or passes. Logged as kind
   * 'swap' (migration 212), which SENTENCE_TILES_NON_TURN_KINDS keeps out of the turn count. A
   * second swap on the same turn is refused. (Before 2026-12-09 a swap was the turn-ending
   * 'exchange'; those rows stay in history.) It never changes the game's status, so a swap
   * alone neither sends a draft challenge nor accepts a pending one.
   */
  async exchange(userId: string, gameId: string, tileIds: number[], usageDate: string): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);
    if (!Array.isArray(tileIds) || tileIds.length === 0 || !tileIds.every(Number.isInteger)) {
      throw new ValidationError('Pick at least one tile to exchange');
    }
    if (new Set(tileIds).size !== tileIds.length) throw new ValidationError('A tile was picked twice');

    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      assertYourMove(g, userId);
      const isA = g.playerAId === userId;
      const rack = isA ? g.rackA : g.rackB;
      const returning = tileIds.map((id) => rack.find((t) => t.id === id));
      if (returning.some((t) => !t)) throw new ValidationError('That tile is not in your rack');
      const turnNumber = (await this.dal.countCompletedTurns(g.id, client)) + 1;
      // One free swap per turn (owner, 2026-12-09); Swap is disabled after it until the next turn.
      if ((await this.dal.countTurnMoves(g.id, userId, turnNumber, 'swap', client)) > 0) {
        throw new ValidationError('You already used your free swap this turn. Play or pass.');
      }
      // The bags are bottomless, so a swap always succeeds; the returned tiles simply leave the game.
      const newRack = refillInPlace(rack, new Set(tileIds), liveTileIds(g));

      await this.dal.insertMove(
        {
          gameId: g.id, userId, turnNumber, kind: 'swap',
          placements: (returning as SentenceTilesRackTile[]).map((t) => ({ tileId: t.id, word: t.word })),
          lineWords: null, points: 0,
        },
        client
      );
      // The FREE swap does not use the turn: the turn stays with this player (no advanceTurn) and
      // it is not a scoreless turn. saveState still bumps `version`, so the opponent's heartbeat
      // picks up the new move-log row.
      const state: SentenceTilesGameState = {
        ...stateOf(g),
        rackA: isA ? newRack : g.rackA,
        rackB: isA ? g.rackB : newRack,
      };
      return this.dal.saveState(g.id, state, client);
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  /** Skip the turn. Scores nothing; uses up the turn. */
  async pass(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      assertYourMove(g, userId);
      // A pass as the opening also sends the draft: one open game per pair (header).
      if (g.status === 'draft') await this.openDraftOrThrow(g, client);
      const turnNumber = (await this.dal.countCompletedTurns(g.id, client)) + 1;
      await this.dal.insertMove(
        { gameId: g.id, userId, turnNumber, kind: 'pass', placements: null, lineWords: null, points: 0 },
        client
      );
      const state: SentenceTilesGameState = { ...stateOf(g), scorelessTurns: g.scorelessTurns + 1 };
      return this.dal.saveState(g.id, advanceTurn(g, userId, state, turnNumber), client);
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Internals
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * One guarded model call for a line with no cached verdict (checks 3–5 of the header).
   * Returns the stored verdict; throws when a guard refuses or the judge is unavailable.
   */
  private async judgeFresh(
    game: SentenceTilesGameRow,
    userId: string,
    lineWords: string[],
    usageDate: string
  ): Promise<SentenceTilesVerdictRow> {
    if ((await this.dal.countVerdictsLastDay()) >= SENTENCE_TILES_GLOBAL_DAILY_JUDGE_LIMIT) {
      throw new RateLimitError('Judging is paused for today. Lines that were judged before still work.');
    }
    if (!(await this.dal.claimJudge(game.id, game.version, JUDGE_STALE_SECONDS))) {
      throw new ConflictError('Your last line is still being judged.');
    }
    if (!(await this.dal.reserveJudgeCall(userId, usageDate, SENTENCE_TILES_DAILY_JUDGE_LIMIT))) {
      await this.dal.releaseJudge(game.id);
      throw new RateLimitError(
        `You've used today's ${SENTENCE_TILES_DAILY_JUDGE_LIMIT} new-line checks. Lines that were judged before still work.`
      );
    }

    const result = await judgeLine(lineWords);
    if (result.kind === 'unavailable') {
      if (!result.billed) await this.dal.refundJudgeCall(userId, usageDate);
      await this.dal.releaseJudge(game.id);
      throw new DALError('Judging is unavailable right now. Try again in a minute.', 'ERR_JUDGE_UNAVAILABLE', 503);
    }
    // The judge marker stays set until phase 3's saveState / releaseJudge clears it, so a second
    // submission cannot slip in between the verdict and the apply.
    return this.dal.saveVerdict({
      language: game.language,
      line: lineKey(lineWords),
      legal: result.legal,
      reason: result.reason,
      naturalPhrasing: result.naturalPhrasing,
      grammarTip: result.grammarTip,
      model: result.model,
      judgeVersion: result.judgeVersion,
      requestedBy: userId,
    });
  }

  /** resolvePlay with the mover's rack, translating rule failures to 400s. */
  private resolveOrThrow(
    game: SentenceTilesGameRow,
    userId: string,
    placements: SentenceTilesPlacement[],
    direction: SentenceTilesDirection,
    turnNumber: number
  ) {
    try {
      return resolvePlay(game.board, game.playerAId === userId ? game.rackA : game.rackB, placements, direction, turnNumber);
    } catch (error) {
      if (error instanceof PlayRuleError) throw new ValidationError(error.message);
      throw error;
    }
  }

  /** Shared body of decline / cancel: end an unaccepted game without a winner. */
  private async endEarly(
    userId: string,
    gameId: string,
    usageDate: string,
    decide: (game: SentenceTilesGameRow) => 'declined' | 'cancelled'
  ): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      const status = decide(g);
      return this.dal.saveState(g.id, { ...stateOf(g), status, turnUserId: null, winnerId: null, finished: true }, client);
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  /** Testing phase: every endpoint is feature-tester only. */
  /**
   * One open game per pair (header): refuse when the two players already have a pending or
   * active game. `excludeGameId` is the draft being opened. Callers that are about to make a game
   * open hold the pair's advisory lock (lockUsers) so two requests can't both pass.
   */
  private async assertNoOpenGameBetween(userA: string, userB: string, excludeGameId: string | null, client?: any): Promise<void> {
    if ((await this.dal.countOpenGamesBetween(userA, userB, excludeGameId, client)) > 0) {
      throw new ValidationError('You already have a game going with this player. Finish it first.');
    }
  }

  /** A draft's opening move is about to send it: take the pair's lock, then check the pair rule. */
  private async openDraftOrThrow(g: SentenceTilesGameRow, client: any): Promise<void> {
    await this.dal.lockUsers([g.playerAId, g.playerBId], client);
    await this.assertNoOpenGameBetween(g.playerAId, g.playerBId, g.id, client);
  }

  private async assertTester(userId: string): Promise<void> {
    const user = await this.userDAL.findById(userId);
    if (!user?.isFeatureTester) throw new ForbiddenError('Sentence Tiles is only open to feature testers right now');
  }

  /** The game, if the caller plays in it and may see it. A draft is hidden from the opponent. */
  private async loadParticipantGame(userId: string, gameId: string): Promise<SentenceTilesGameRow> {
    if (typeof gameId !== 'string' || !UUID_RE.test(gameId)) throw new NotFoundError('Game not found');
    const game = await this.dal.findGame(gameId);
    if (!game || !canSee(game, userId)) throw new NotFoundError('Game not found');
    return game;
  }

  private async requireGameForUpdate(userId: string, gameId: string, client: any): Promise<SentenceTilesGameRow> {
    if (typeof gameId !== 'string' || !UUID_RE.test(gameId)) throw new NotFoundError('Game not found');
    const game = await this.dal.findGame(gameId, client, true);
    if (!game || !canSee(game, userId)) throw new NotFoundError('Game not found');
    return game;
  }

  /**
   * Pinyin + dd for every tile word, read from det once per process. The free grammar words
   * (SENTENCE_TILES_FREE_WORDS) and the hand-authored misc words (bag.ts → MISC_EXTRA_TILES) use
   * their authored reading instead of det's default sense, which for 得 / 过 / 地 is the content
   * word (dé "to get", …) and for 被 / 跟 is "quilt" / "heel".
   */
  private wordInfo(): Promise<Map<string, SentenceTilesWordInfo>> {
    if (!this.wordInfoPromise) {
      this.wordInfoPromise = this.dictionaryDAL
        .findMultipleByWord1(ALL_TILES.map((t) => t.word), 'zh')
        .then((entries) => {
          const map = new Map<string, SentenceTilesWordInfo>();
          for (const e of entries) {
            if (map.has(e.word1)) continue; // first row per headword (the DAL's relevance order)
            map.set(e.word1, {
              pinyin: resolveDisplayPronunciation(e) ?? e.pronunciation ?? '',
              definition: resolveDisplayDefinition({ definition: e.definitions?.[0], definitionClusters: e.definitionClusters }),
              points: tilePoints(e.word1),
            });
          }
          // Authored misc words win over det, and need no det row at all.
          for (const t of ALL_TILES) {
            const authored = authoredReading(t.word);
            if (authored) map.set(t.word, { ...authored, points: tilePoints(t.word) });
          }
          for (const f of SENTENCE_TILES_FREE_WORDS) map.set(f.word, { pinyin: f.pinyin, definition: f.definition, points: 0 });
          return map;
        })
        .catch((error) => {
          this.wordInfoPromise = null; // retry on the next read rather than caching a failure
          throw error;
        });
    }
    return this.wordInfoPromise;
  }

  /**
   * The verdict popup's contents for one judged move. The line is one foreign part whose segments
   * are its TILES (pinyin + dd from wordInfo), so the popup shows the same word boundaries as the
   * board. The judge's three texts go through the shared mixed English/Chinese segmenter
   * (IDictionaryDAL.segmentTexts — the Compare panel's and Voice's path) so their Chinese renders
   * as inline cpcd; if it fails the popup still opens, with the plain strings.
   */
  private async buildVerdictView(
    move: Pick<SentenceTilesMoveRow, 'id' | 'userId' | 'turnNumber' | 'kind' | 'points'> & { lineWords: string[] },
    verdict: SentenceTilesVerdictRow
  ): Promise<SentenceTilesVerdictView> {
    const reason = verdict.reason ?? '';
    const texts = [reason, verdict.naturalPhrasing ?? '', verdict.grammarTip ?? ''];
    const [segmented, info] = await Promise.all([
      this.dictionaryDAL.segmentTexts(texts, 'zh').catch((error) => {
        console.warn('[sentence-tiles] verdict segmentation failed:', error?.message ?? error);
        return texts.map(() => null);
      }),
      this.wordInfo().catch(() => new Map<string, SentenceTilesWordInfo>()),
    ]);
    const lineMetadata: Record<string, { pronunciation?: string; definition?: string }> = {};
    for (const w of move.lineWords) {
      const facts = info.get(w);
      lineMetadata[w] = { pronunciation: facts?.pinyin || undefined, definition: facts?.definition || undefined };
    }
    const lineParts: LongDefinitionPart[] = [
      { type: 'foreign', foreignText: move.lineWords.join(''), _segments: move.lineWords, segmentMetadata: lineMetadata },
    ];
    return {
      moveId: move.id,
      userId: move.userId,
      turnNumber: move.turnNumber,
      // The MOVE decides the outcome: a pre-209 move's fallback verdict may come from a later
      // judge version that ruled the other way, and the board reflects what actually happened.
      legal: move.kind === 'play',
      points: move.points,
      lineWords: move.lineWords,
      lineParts,
      reason,
      reasonParts: segmented[0] ?? null,
      naturalPhrasing: verdict.naturalPhrasing,
      naturalParts: verdict.naturalPhrasing ? (segmented[1] ?? null) : null,
      grammarTip: verdict.grammarTip,
      grammarTipParts: verdict.grammarTip ? (segmented[2] ?? null) : null,
    };
  }

  private async buildView(userId: string, game: SentenceTilesGameRow, usageDate: string): Promise<SentenceTilesGameView> {
    const isA = game.playerAId === userId;
    const opponentId = isA ? game.playerBId : game.playerAId;
    const [identities, moves, judgeUsedToday, messages, info] = await Promise.all([
      this.dal.getPlayerIdentities([userId, opponentId]),
      this.dal.listMoves(game.id),
      this.dal.getJudgeUsage(userId, usageDate),
      this.dal.listMessages(game.id),
      this.wordInfo().catch(() => new Map<string, SentenceTilesWordInfo>()),
    ]);
    const identity = (id: string) => identities.find((p) => p.userId === id) ?? { userId: id, name: null, username: '' };
    const rack = isA ? game.rackA : game.rackB;
    const completedTurns = moves.filter((m) => !SENTENCE_TILES_NON_TURN_KINDS.has(m.kind)).length;
    const finished = game.turnUserId === null;
    const turnNumber = finished ? Math.max(1, completedTurns) : completedTurns + 1;

    const words: Record<string, SentenceTilesWordInfo> = {};
    const fallback = (word: string): SentenceTilesWordInfo => ({ pinyin: '', definition: '', points: tilePoints(word) });
    for (const t of [...rack, ...game.board]) words[t.word] = info.get(t.word) ?? fallback(t.word);
    for (const m of moves) for (const w of m.lineWords ?? []) words[w] ??= info.get(w) ?? fallback(w);

    const moveViews: SentenceTilesMoveView[] = moves
      // The opponent's rejected attempts are private; your own show in your log.
      .filter((m) => m.kind !== 'rejected' || m.userId === userId)
      .map((m) => ({
        id: m.id,
        turnNumber: m.turnNumber,
        userId: m.userId,
        kind: m.kind,
        lineWords: m.lineWords,
        points: m.points,
        tileCount: m.kind === 'exchange' || m.kind === 'swap' ? (m.placements?.length ?? 0) : 0,
        createdAt: new Date(m.createdAt).toISOString(),
      }));

    return {
      id: game.id,
      status: game.status,
      version: game.version,
      language: game.language,
      you: { ...identity(userId), score: isA ? game.scoreA : game.scoreB },
      opponent: { ...identity(opponentId), score: isA ? game.scoreB : game.scoreA, rackCount: (isA ? game.rackB : game.rackA).length },
      youAreChallenger: isA,
      isYourTurn: game.turnUserId === userId,
      turnNumber,
      // Each slot's bag rides along so the client can colour the rack's zones.
      rack: rack.map((t) => ({ ...t, bag: bagOf(t.word) })),
      board: game.board,
      turnLimit: SENTENCE_TILES_TURNS_PER_PLAYER * 2,
      freeSwapUsed: moves.some((m) => m.kind === 'swap' && m.userId === userId && m.turnNumber === completedTurns + 1),
      judgeUsedToday,
      moves: moveViews,
      winnerId: game.winnerId,
      words,
      chat: messages.map(chatMessageView),
      createdAt: new Date(game.createdAt).toISOString(),
      updatedAt: new Date(game.updatedAt).toISOString(),
    };
  }
}

// ── Pure helpers ──────────────────────────────────────────────────────────────

function chatMessageView(m: SentenceTilesMessageRow): SentenceTilesChatMessageView {
  return { id: m.id, userId: m.userId, body: m.body, createdAt: new Date(m.createdAt).toISOString() };
}

function otherPlayer(game: SentenceTilesGameRow, userId: string): string {
  return game.playerAId === userId ? game.playerBId : game.playerAId;
}

/** A draft is the challenger's alone; every other status is visible to both players. */
function canSee(game: SentenceTilesGameRow, userId: string): boolean {
  if (game.playerAId === userId) return true;
  return game.playerBId === userId && game.status !== 'draft';
}

/** Refuse a move unless the game is live and it is the caller's turn. */
function assertYourMove(game: SentenceTilesGameRow, userId: string): void {
  if (!['draft', 'pending', 'active'].includes(game.status)) throw new ValidationError('This game is over');
  if (game.turnUserId !== userId) throw new ValidationError("It's not your turn");
}

function stateOf(g: SentenceTilesGameRow): SentenceTilesGameState {
  return {
    status: g.status, turnUserId: g.turnUserId, board: g.board, rackA: g.rackA, rackB: g.rackB, bag: g.bag,
    scoreA: g.scoreA, scoreB: g.scoreB, scorelessTurns: g.scorelessTurns, winnerId: g.winnerId, finished: false,
  };
}

/** Every tile id live in the game (both racks + the board), so a new draw never reuses one. */
function liveTileIds(g: SentenceTilesGameRow): Set<number> {
  const ids = new Set<number>();
  for (const t of [...g.rackA, ...g.rackB]) ids.add(t.id);
  for (const t of g.board) if (t.tileId !== null) ids.add(t.tileId);
  return ids;
}

/**
 * After a completed move by `userId` (turn `turnNumber`: a play, swap or pass): step the
 * challenge lifecycle (draft → pending on the challenger's opening, pending → active on the
 * opponent's first move — the accept), then either end the game or pass the turn.
 *
 * Ending (§ "Ending", owner 2026-12-02): the game ends once turn 2 × TURNS_PER_PLAYER has been
 * played, and the higher score wins (equal = draw). Nothing is added or taken for the tiles left
 * in a rack. This replaced the finite-bag endings (going out, and 4 scoreless turns in a row):
 * with bottomless bags a rack never empties, and the turn limit already bounds a stalled game.
 * A game dealt earlier that is already past the limit ends on its next completed move.
 * `scorelessTurns` is still counted but no longer ends anything.
 */
export function advanceTurn(
  g: SentenceTilesGameRow,
  userId: string,
  state: SentenceTilesGameState,
  turnNumber: number
): SentenceTilesGameState {
  let status = state.status;
  if (status === 'draft') status = 'pending';
  else if (status === 'pending' && userId === g.playerBId) status = 'active';

  if (turnNumber < SENTENCE_TILES_TURNS_PER_PLAYER * 2) {
    return { ...state, status, turnUserId: otherPlayer(g, userId) };
  }
  const { scoreA, scoreB } = state;
  const winnerId = scoreA === scoreB ? null : scoreA > scoreB ? g.playerAId : g.playerBId;
  return { ...state, status: 'finished', turnUserId: null, winnerId, finished: true };
}
