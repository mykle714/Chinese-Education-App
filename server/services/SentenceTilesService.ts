import type { PoolClient } from 'pg';
import {
  SENTENCE_TILES_CHAT_MAX_CHARS,
  SENTENCE_TILES_CHAT_MAX_MESSAGES,
  SENTENCE_TILES_CREDITS_PER_TURN,
  SENTENCE_TILES_TEXT_MAX_CHARS,
  SENTENCE_TILES_DAILY_JUDGE_LIMIT,
  SENTENCE_TILES_FREE_WORDS,
  SENTENCE_TILES_FREE_WORD_SET,
  SENTENCE_TILES_GLOBAL_DAILY_JUDGE_LIMIT,
  SENTENCE_TILES_MAX_ACTIVE_GAMES,
  SENTENCE_TILES_NON_TURN_KINDS,
  isTileShaped,
} from '../contracts/sentenceTiles.js';
import type {
  SentenceTilesChatMessageView,
  SentenceTilesDirection,
  SentenceTilesGameSummary,
  SentenceTilesGameView,
  SentenceTilesSegmentResponse,
  SentenceTilesLookupResponse,
  SentenceTilesMatchResponse,
  SentenceTilesMoveResponse,
  SentenceTilesMoveView,
  SentenceTilesPlacement,
  SentenceTilesSuggestResponse,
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
  SentenceTilesTopicVerdictRow,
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
import type { DictionaryEntry } from '../types/index.js';
import { AUTHORED_WORDS } from './sentenceTiles/authoredWords.js';
import { proposeLines, type ProposedLine } from './sentenceTiles/lineFinder.js';
import { findLineSlots, pickLineSlots, placeLine } from './sentenceTiles/lineSlots.js';
import { PlayRuleError, boardSizeOf, isSoloGame, lineKey, pricePlay, resolvePlay, scorePlay, turnLimitOf } from './sentenceTiles/rules.js';
import { judgeLine, SENTENCE_JUDGE_VERSION } from './sentenceTiles/sentenceJudge.js';
import { judgeTopic, TOPIC_JUDGE_VERSION } from './sentenceTiles/topicJudge.js';
import { drawTopicId, findTopic, type SentenceTilesTopic } from './sentenceTiles/topics.js';
import { wordPrice } from './sentenceTiles/wordPrices.js';

/**
 * Sentence Tiles — game policy (docs/SENTENCE_TILES_GAME.md).
 *
 * A correspondence game between two players. playerA (the challenger) creates the game and
 * plays the opening; the game stays invisible to the opponent until then ('draft'). The
 * opponent's first move of any kind is the accept ('pending' → 'active'); they may decline
 * instead. The game ends after SENTENCE_TILES_TURNS_PER_PLAYER turns
 * each (advanceTurn). A solo game has one player and its own ending (below).
 *
 * ── Topics and credits (owner, 2026-12-19; migration 222) ──
 * There are no racks. Each turn draws a random topic for its player (topics.ts), and the player
 * buys any dictionary words with credits (wordPrices.ts). A player's balance starts at one turn's
 * credits and gains another turn's worth whenever they complete a turn (advanceTurn), so a stored
 * balance is always what they can spend on their current or next turn. A rejected line spends
 * nothing. An accepted one spends its credits and the turn even if its topic rating zeroes it.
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
 * ── "vs Strangers" (owner, 2026-12-19; migration 221) ──
 * matchStranger seats the caller in the longest-waiting open game at exactly their level (they
 * play second), or else creates a draft with an OPEN SEAT (playerBId NULL, matchLevel set) and
 * the caller plays first. The opening makes it 'pending' with nobody's turn (turnUserId NULL)
 * until someone joins, which makes it 'active' at once: joining is the accept, so a joined
 * stranger game can be resigned but not declined. One waiting stranger game per player.
 *
 * ── Solo (owner, 2026-12-19; migration 223) ──
 * One player, no opponent (rules.ts → isSoloGame), a smaller board (boardSizeOf): every turn is theirs, each with a new topic and
 * credits, for the highest score. The opening turns the draft straight to 'active'. It ends after
 * SENTENCE_TILES_SOLO_TURNS, or when they say so (finishSolo); both count for their best score.
 * One solo game at a time: startSolo reopens the one in progress. suggestLine, the AI button, finds
 * a line for them, in solo only.
 *
 * ── Who may play (testing phase) ──
 * Feature testers only (`users.isFeatureTester`), checked on every endpoint. Both players must
 * be testers, and neither may have blocked the other.
 *
 * ── AI spend protection (§ "Abuse protection") ──
 * Two judges: naturalness (cached by line), then, for an accepted line, topic fit (cached by line
 * + topic). Only a ruling not in its cache costs a model call, and a play takes ONE check from the
 * player's daily budget whether it needs one call or both (JudgeTicket). A suggestion takes one
 * check too, and leaves its rulings cached, so playing it takes none. Before the first
 * call, in order:
 *   1. every placed word must be a dictionary headword of ≤ 4 Han characters, and affordable;
 *   2. the rolling 24 h global ceiling has room;
 *   3. the game has no judge call in flight (claimJudge — one atomic UPDATE with a version check);
 *   4. the player's daily budget has room (reserveJudgeCall — one atomic conditional upsert).
 * There is no per-turn rejection cap (removed by the owner 2026-12-09, when the daily budget
 * dropped from 40): a player may retry a turn's line until their daily checks run out.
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
 * ways, migration 219), IDictionaryDAL (word display facts), a user lookup (tester flag), a
 * level lookup ("vs Strangers"), and a TransactionRunner. Implements BlockSeveranceHook: FollowsService.block ends the pair's
 * open games through it.
 */

/** The slice of IUserDAL this service reads. */
export interface SentenceTilesUserLookup {
  findById(userId: string): Promise<{ isFeatureTester?: boolean } | null>;
}

/** The player-level estimate "vs Strangers" matches on (StarterPacksService). */
export interface SentenceTilesLevelLookup {
  estimateLevel(userId: string, language: string): Promise<number>;
}

/** The quick dictionary's search (DictionaryService.searchDictionary). */
export interface SentenceTilesWordSearch {
  searchDictionary(
    term: string, language: string, limit: number, offset: number, rankBy: 'english-first'
  ): Promise<{ entries: DictionaryEntry[]; total: number }>;
}

/**
 * One play's claim on the judges. The first model call takes the game's in-flight marker and one
 * of the player's daily checks; a second call in the same play reuses both.
 */
interface JudgeTicket {
  game: SentenceTilesGameRow;
  userId: string;
  usageDate: string;
  claimed: boolean;
  billed: boolean;
}

/** The game's one language (docs/SENTENCE_TILES_GAME.md → Language scope). */
const LANGUAGE = 'zh';
/** A judge marker older than this is treated as abandoned (server restart mid-call). Covers two calls in a row. */
const JUDGE_STALE_SECONDS = 120;
/** Games returned by the list. */
const LIST_LIMIT = 50;
/** Quick-dictionary results per page, and the longest search term accepted. */
const LOOKUP_PAGE_SIZE = 20;
const LOOKUP_TERM_MAX_CHARS = 60;
/** suggestLine: slots offered to the model, proposals judged at most, and the topic rating that ends the search. */
const SUGGEST_MAX_SLOTS = 30;
const SUGGEST_MAX_JUDGED = 4;
const SUGGEST_GOOD_RATING = 3;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SentenceTilesService implements BlockSeveranceHook {
  /** word → display facts + price, filled as words are seen (see wordInfo). */
  private wordInfoCache = new Map<string, SentenceTilesWordInfo>();

  constructor(
    private dal: ISentenceTilesDAL,
    private blockDAL: IUserBlockDAL,
    private dictionaryDAL: IDictionaryDAL,
    private userDAL: SentenceTilesUserLookup,
    private levels: SentenceTilesLevelLookup,
    private wordSearch: SentenceTilesWordSearch,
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
        isSolo: isSoloGame(game),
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

  /**
   * The quick dictionary: any dictionary word, discoverable or not, with its price. English,
   * pinyin or Chinese in. A word too long for a tile is listed but marked unplayable.
   */
  async lookupWords(userId: string, rawTerm: string, page: number): Promise<SentenceTilesLookupResponse> {
    await this.assertTester(userId);
    const term = rawTerm.trim().slice(0, LOOKUP_TERM_MAX_CHARS);
    if (!term) return { words: [], page: 1, totalPages: 0 };
    const safePage = Math.max(1, page);
    const { entries, total } = await this.wordSearch.searchDictionary(
      term, LANGUAGE, LOOKUP_PAGE_SIZE, (safePage - 1) * LOOKUP_PAGE_SIZE, 'english-first'
    );
    const seen = new Set<string>();
    const words = entries.flatMap((e) => {
      if (seen.has(e.word1)) return []; // two det rows for one headword
      seen.add(e.word1);
      return [{ word: e.word1, playable: isTileShaped(e.word1), ...wordFacts(e.word1, e) }];
    });
    return { words, page: safePage, totalPages: Math.ceil(total / LOOKUP_PAGE_SIZE) };
  }

  /**
   * The sentence box: split text into its tiles with the app's shared gsa
   * (IDictionaryDAL.segmentTexts), each with its price. Anything that can't be a tile is left out:
   * punctuation, Latin letters (pinyin still being typed), a character the dictionary doesn't have.
   */
  async segmentText(userId: string, rawText: string): Promise<SentenceTilesSegmentResponse> {
    await this.assertTester(userId);
    const text = rawText.trim().slice(0, SENTENCE_TILES_TEXT_MAX_CHARS);
    if (!text) return { words: [] };
    const [parts] = await this.dictionaryDAL.segmentTexts([text], LANGUAGE);
    const segments = (parts ?? []).flatMap((p) => (p.type === 'foreign' ? p._segments ?? [] : [])).filter(isTileShaped);
    const info = await this.wordInfo(segments);
    return {
      words: segments.flatMap((word) => {
        const facts = info.get(word);
        return facts ? [{ word, playable: true, ...facts }] : [];
      }),
    };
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
    if (isSoloGame(game)) throw new ValidationError('A solo game has no chat');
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
   * Create a draft against another player. The challenger moves first.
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
      return this.insertDraft(userId, opponentId, null, client);
    });
    return this.buildView(userId, game, usageDate);
  }

  /** "vs Strangers" (header): join an open game at the caller's level, else start one. */
  async matchStranger(userId: string, usageDate: string): Promise<SentenceTilesMatchResponse> {
    await this.assertTester(userId);
    const level = await this.levels.estimateLevel(userId, LANGUAGE);

    const { outcome, game } = await this.txRunner.executeInTransaction(
      async (tx): Promise<{ outcome: SentenceTilesMatchResponse['outcome']; game: SentenceTilesGameRow }> => {
        const client = tx.getClient();
        await this.dal.lockMatchmaking(client);
        await this.dal.lockUsers([userId], client);
        await this.dal.deleteDrafts(userId, null, JUDGE_STALE_SECONDS, client);

        const atCap = (await this.dal.countUnfinishedGames(userId, client)) >= SENTENCE_TILES_MAX_ACTIVE_GAMES;
        if (!atCap) {
          const joined = await this.dal.claimOpenSeat(userId, LANGUAGE, level, client);
          if (joined) return { outcome: 'joined', game: joined };
        }
        const waiting = await this.dal.findOwnOpenSeat(userId, client);
        if (waiting) return { outcome: 'waiting', game: waiting };
        if (atCap) {
          throw new ValidationError(`You already have ${SENTENCE_TILES_MAX_ACTIVE_GAMES} games going. Finish one first.`);
        }
        return { outcome: 'created', game: await this.insertDraft(userId, null, level, client) };
      }
    );
    return { outcome, game: await this.buildView(userId, game, usageDate) };
  }

  /** Solo: reopen the caller's solo game in progress, else start a new one. */
  async startSolo(userId: string, usageDate: string): Promise<SentenceTilesGameView> {
    await this.assertTester(userId);
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      await this.dal.lockUsers([userId], client);
      await this.dal.deleteDrafts(userId, null, JUDGE_STALE_SECONDS, client);
      const current = await this.dal.findActiveSolo(userId, client);
      if (current) return current;
      if ((await this.dal.countUnfinishedGames(userId, client)) >= SENTENCE_TILES_MAX_ACTIVE_GAMES) {
        throw new ValidationError(`You already have ${SENTENCE_TILES_MAX_ACTIVE_GAMES} games going. Finish one first.`);
      }
      return this.insertDraft(userId, null, null, client);
    });
    return this.buildView(userId, game, usageDate);
  }

  /** Solo: the player calls the game done. Its score counts like any finished game's. */
  async finishSolo(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesMoveResponse> {
    await this.assertTester(userId);
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      if (!isSoloGame(g) || g.status !== 'active') throw new ValidationError('Only a solo game in progress can be finished');
      return this.dal.saveState(g.id, { ...stateOf(g), status: 'finished', turnUserId: null, finished: true }, client);
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  /** Insert a draft; the creator moves first. `opponentId` null = an open stranger seat at `matchLevel`, or solo when that is null too. */
  private insertDraft(
    userId: string,
    opponentId: string | null,
    matchLevel: number | null,
    client: PoolClient
  ): Promise<SentenceTilesGameRow> {
    return this.dal.insertGame(
      {
        language: LANGUAGE, playerAId: userId, playerBId: opponentId, turnUserId: userId, matchLevel,
        creditsA: SENTENCE_TILES_CREDITS_PER_TURN, creditsB: SENTENCE_TILES_CREDITS_PER_TURN,
        currentTopicId: drawTopicId(new Set()),
      },
      client
    );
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
      if (g.status !== 'active' || isSoloGame(g)) throw new ValidationError('Only a game in progress against someone can be resigned');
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

  /** Place tiles. The line is judged (cache first), rated against the topic, then applied or logged as rejected. */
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
    if (snapshot.status === 'draft' && snapshot.playerBId) await this.assertNoOpenGameBetween(snapshot.playerAId, snapshot.playerBId, snapshot.id);
    const turnNumber = (await this.dal.countCompletedTurns(snapshot.id)) + 1;
    const { lineWords, placed } = resolveOrThrow(snapshot, placements, direction, turnNumber);
    await this.assertRealWords(placed.map((t) => t.word));
    const price = pricePlay(placed);
    const isA = snapshot.playerAId === userId;
    const credits = isA ? snapshot.creditsA : snapshot.creditsB;
    if (price.cost > credits) {
      throw new ValidationError(`That line costs ${price.cost} credits and you have ${credits}.`);
    }

    // ── Phase 2: the rulings — each cached (CURRENT judge version only), or a guarded model call ──
    const ticket: JudgeTicket = { game: snapshot, userId, usageDate, claimed: false, billed: false };
    const { verdict, topicVerdict } = await this.judgeBoth(ticket, lineWords);

    // ── Phase 3: apply against the locked row, if it has not moved on ──
    const points = verdict.legal ? scorePlay(price.points, topicVerdict?.rating ?? null) : 0;
    const creditsSpent = verdict.legal ? price.cost : 0;
    // Each word's price rides along, so a move still adds up after the prices are rebuilt.
    const loggedPlacements = placed.map(({ row, col, word }) => ({ row, col, word, ...wordPrice(word) }));
    const move = {
      userId, turnNumber, kind: verdict.legal ? ('play' as const) : ('rejected' as const),
      placements: loggedPlacements, lineWords, points, creditsSpent, topicId: snapshot.currentTopicId,
      verdictId: verdict.id ?? null, topicVerdictId: topicVerdict?.id ?? null,
    };
    let moveId = 0;
    const game = await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const g = await this.requireGameForUpdate(userId, gameId, client);
      if (g.version !== snapshot.version) {
        await this.dal.releaseJudge(g.id, client);
        throw new ConflictError('The game changed while your line was being judged. Reload and try again.');
      }
      // Same version = same board, credits and topic as the snapshot, so phase 1's result still holds.
      // The opening turns a draft 'pending': one open game per pair (header).
      if (g.status === 'draft' && verdict.legal) await this.openDraftOrThrow(g, client);

      moveId = await this.dal.insertMove({ gameId: g.id, ...move }, client);
      if (!verdict.legal) {
        await this.dal.releaseJudge(g.id, client);
        return g; // a rejection does not change the game, so no version bump
      }
      const state: SentenceTilesGameState = {
        ...stateOf(g),
        board: [...g.board, ...placed],
        creditsA: g.creditsA - (isA ? creditsSpent : 0),
        creditsB: g.creditsB - (isA ? 0 : creditsSpent),
        scoreA: g.scoreA + (isA ? points : 0),
        scoreB: g.scoreB + (isA ? 0 : points),
      };
      return this.dal.saveState(g.id, await this.nextTurn(g, userId, state, turnNumber, client), client);
    });

    const [view, verdictView] = await Promise.all([
      this.buildView(userId, game, usageDate),
      this.buildVerdictView({ id: moveId, ...move }, verdict, topicVerdict),
    ]);
    return { outcome: verdict.legal ? 'accepted' : 'rejected', verdict: verdictView, game: view };
  }

  /**
   * Solo's AI button: find a line the player could lay now, and hand it over unplayed. One model
   * call proposes lines (lineFinder.ts); those that fit the rules, the dictionary and the credits go
   * through the same judges as a played line, best first, until one is accepted and on topic. An
   * accepted but off-topic line is the fallback. Takes one daily check however many calls it makes.
   */
  async suggestLine(userId: string, gameId: string, usageDate: string): Promise<SentenceTilesSuggestResponse> {
    await this.assertTester(userId);
    const game = await this.loadParticipantGame(userId, gameId);
    if (!isSoloGame(game)) throw new ValidationError('The AI only finds lines in solo games');
    assertYourMove(game, userId);
    const slots = pickLineSlots(findLineSlots(game.board, boardSizeOf(game)), SUGGEST_MAX_SLOTS);
    if (slots.length === 0) throw new ValidationError('There is no room left for another line.');

    const ticket: JudgeTicket = { game, userId, usageDate, claimed: false, billed: false };
    await this.claimJudging(ticket);
    try {
      const proposed = await proposeLines(slots, findTopic(game.currentTopicId)?.text ?? null, game.creditsA);
      ticket.billed ||= proposed.kind === 'lines' || proposed.billed;
      if (proposed.kind === 'unavailable') return await this.failJudging(ticket);

      let best: { placements: SentenceTilesPlacement[]; rating: number } | null = null;
      for (const { placements, lineWords } of (await this.playableLines(game, proposed.lines)).slice(0, SUGGEST_MAX_JUDGED)) {
        let rulings: Awaited<ReturnType<typeof this.judgeBoth>>;
        try {
          rulings = await this.judgeBoth(ticket, lineWords);
        } catch (error) {
          if (best) break; // a judge dropped out, but there is already a line to offer
          throw error;
        }
        if (!rulings.verdict.legal) continue;
        const rating = rulings.topicVerdict?.rating ?? 5;
        if (!best || rating > best.rating) best = { placements, rating };
        if (rating >= SUGGEST_GOOD_RATING) break;
      }
      if (!best) throw new ValidationError("The AI couldn't find a line this time. Try again, or play your own.");
      const [info, judgeUsedToday] = await Promise.all([
        this.wordInfo(best.placements.map((p) => p.word)),
        this.dal.getJudgeUsage(userId, usageDate),
      ]);
      return { placements: best.placements, words: Object.fromEntries(info), judgeUsedToday };
    } finally {
      // Unlike a play, no state change follows to clear the in-flight marker.
      await this.dal.releaseJudge(game.id);
    }
  }

  /** The proposals that could really be played: a legal placement of dictionary words, within the credits. */
  private async playableLines(
    game: SentenceTilesGameRow,
    proposed: ProposedLine[]
  ): Promise<{ placements: SentenceTilesPlacement[]; lineWords: string[] }[]> {
    const known = await this.wordInfo(proposed.flatMap((p) => p.words));
    const seen = new Set<string>();
    return proposed.flatMap(({ slot, words }) => {
      const placements = placeLine(slot, words);
      if (!placements || seen.has(lineKey(words))) return [];
      seen.add(lineKey(words));
      if (!placements.every((p) => known.has(p.word))) return [];
      if (pricePlay(placements).cost > game.creditsA) return [];
      try {
        const { lineWords } = resolvePlay(game.board, placements, slot.direction, 0, boardSizeOf(game));
        return lineKey(lineWords) === lineKey(words) ? [{ placements, lineWords }] : [];
      } catch {
        return []; // breaks a placement rule
      }
    });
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
    const topicVerdict = move.topicVerdictId !== null ? await this.dal.findTopicVerdictById(move.topicVerdictId) : null;
    return this.buildVerdictView({ ...move, lineWords: move.lineWords }, verdict, topicVerdict);
  }

  /** Skip the turn. Scores nothing and uses up the turn, but still earns the next turn's credits. */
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
        { gameId: g.id, userId, turnNumber, kind: 'pass', placements: null, lineWords: null, points: 0, topicId: g.currentTopicId },
        client
      );
      return this.dal.saveState(g.id, await this.nextTurn(g, userId, stateOf(g), turnNumber, client), client);
    });
    return { outcome: 'accepted', game: await this.buildView(userId, game, usageDate) };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Internals
  // ───────────────────────────────────────────────────────────────────────────

  /** advanceTurn, with a fresh topic this game has not used yet. */
  private async nextTurn(
    g: SentenceTilesGameRow,
    userId: string,
    state: SentenceTilesGameState,
    turnNumber: number,
    client: PoolClient
  ): Promise<SentenceTilesGameState> {
    const used = new Set((await this.dal.listMoves(g.id, client)).flatMap((m) => (m.topicId ? [m.topicId] : [])));
    if (g.currentTopicId) used.add(g.currentTopicId);
    return advanceTurn(g, userId, state, turnNumber, drawTopicId(used));
  }

  /** Every word placed must be a dictionary headword (free words are on our own list). */
  private async assertRealWords(words: string[]): Promise<void> {
    const bought = words.filter((w) => !SENTENCE_TILES_FREE_WORD_SET.has(w));
    const info = await this.wordInfo(bought);
    const unknown = bought.find((w) => !info.has(w));
    if (unknown) throw new ValidationError(`${unknown} isn't in the dictionary.`);
  }

  /** Both rulings on a line, each from its cache or a fresh call. The topic is rated only for an accepted line. */
  private async judgeBoth(
    ticket: JudgeTicket,
    lineWords: string[]
  ): Promise<{ verdict: SentenceTilesVerdictRow; topicVerdict: SentenceTilesTopicVerdictRow | null }> {
    const { language, currentTopicId } = ticket.game;
    const key = lineKey(lineWords);
    const verdict =
      (await this.dal.findVerdict(language, key, SENTENCE_JUDGE_VERSION)) ?? (await this.judgeFresh(ticket, lineWords));
    // Null topic: a game row without one, or a topic since removed from the list. It scores in full.
    const topic = findTopic(currentTopicId);
    if (!verdict.legal || !topic) return { verdict, topicVerdict: null };
    const topicVerdict =
      (await this.dal.findTopicVerdict(language, key, topic.id, TOPIC_JUDGE_VERSION)) ??
      (await this.judgeTopicFresh(ticket, lineWords, topic));
    return { verdict, topicVerdict };
  }

  /** The guards before a play's first model call (header, checks 2–4). A second call reuses the claim. */
  private async claimJudging(ticket: JudgeTicket): Promise<void> {
    if (ticket.claimed) return;
    const { game, userId, usageDate } = ticket;
    if ((await this.dal.countVerdictsLastDay()) >= SENTENCE_TILES_GLOBAL_DAILY_JUDGE_LIMIT) {
      throw new RateLimitError('Judging is paused for today. Please try again tomorrow.');
    }
    if (!(await this.dal.claimJudge(game.id, game.version, JUDGE_STALE_SECONDS))) {
      throw new ConflictError('Your last line is still being judged.');
    }
    if (!(await this.dal.reserveJudgeCall(userId, usageDate, SENTENCE_TILES_DAILY_JUDGE_LIMIT))) {
      await this.dal.releaseJudge(game.id);
      throw new RateLimitError(`You've used today's ${SENTENCE_TILES_DAILY_JUDGE_LIMIT} AI checks.`);
    }
    ticket.claimed = true;
  }

  /** A judge gave no answer: free the game, refund the check if no call this play was billed, and say so. */
  private async failJudging(ticket: JudgeTicket): Promise<never> {
    if (!ticket.billed) await this.dal.refundJudgeCall(ticket.userId, ticket.usageDate);
    await this.dal.releaseJudge(ticket.game.id);
    throw new DALError('Judging is unavailable right now. Try again in a minute.', 'ERR_JUDGE_UNAVAILABLE', 503);
  }

  // In both judge calls below the in-flight marker stays set afterwards, until phase 3's saveState /
  // releaseJudge clears it, so a second submission cannot slip in between the ruling and the apply.

  /** Ask the naturalness judge about a line with no cached verdict, and store its ruling. */
  private async judgeFresh(ticket: JudgeTicket, lineWords: string[]): Promise<SentenceTilesVerdictRow> {
    await this.claimJudging(ticket);
    const result = await judgeLine(lineWords);
    ticket.billed ||= result.kind === 'verdict' || result.billed;
    if (result.kind === 'unavailable') return this.failJudging(ticket);
    return this.dal.saveVerdict({
      language: ticket.game.language,
      line: lineKey(lineWords),
      legal: result.legal,
      reason: result.reason,
      naturalPhrasing: result.naturalPhrasing,
      grammarTip: result.grammarTip,
      model: result.model,
      judgeVersion: result.judgeVersion,
      requestedBy: ticket.userId,
    });
  }

  /** Ask the topic judge about an accepted line with no cached rating, and store it. */
  private async judgeTopicFresh(ticket: JudgeTicket, lineWords: string[], topic: SentenceTilesTopic): Promise<SentenceTilesTopicVerdictRow> {
    await this.claimJudging(ticket);
    const result = await judgeTopic(lineWords, topic.text);
    ticket.billed ||= result.kind === 'rating' || result.billed;
    if (result.kind === 'unavailable') return this.failJudging(ticket);
    return this.dal.saveTopicVerdict({
      language: ticket.game.language,
      line: lineKey(lineWords),
      topicId: topic.id,
      judgeVersion: result.judgeVersion,
      rating: result.rating,
      reason: result.reason,
      model: result.model,
      requestedBy: ticket.userId,
    });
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
    if (!g.playerBId) return; // open stranger seat: no pair yet (claimOpenSeat checks the pair on joining)
    await this.dal.lockUsers([g.playerAId, g.playerBId], client);
    await this.assertNoOpenGameBetween(g.playerAId, g.playerBId, g.id, client);
  }

  /** Testing phase: every endpoint is feature-tester only. */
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
   * Display facts + price for these words, from det (any row, discoverable or not). A word the
   * dictionary doesn't have is absent from the map. Cached for the life of the process, so a
   * heartbeat costs no det read; the cache only ever holds real words that were on a board, played or typed.
   */
  private async wordInfo(words: Iterable<string>): Promise<Map<string, SentenceTilesWordInfo>> {
    const wanted = [...new Set(words)];
    const missing = wanted.filter((w) => !this.wordInfoCache.has(w));
    if (missing.length > 0) {
      const entries = await this.dictionaryDAL.findMultipleByWord1(missing, LANGUAGE);
      // First row per headword wins (the DAL's relevance order).
      const byWord = new Map<string, DictionaryEntry>();
      for (const e of entries) if (!byWord.has(e.word1)) byWord.set(e.word1, e);
      for (const w of missing) {
        const known = byWord.has(w) || SENTENCE_TILES_FREE_WORD_SET.has(w) || AUTHORED_WORDS.has(w);
        // Misses are not cached: they are client-sent text, and would grow the cache without bound.
        if (known) this.wordInfoCache.set(w, wordFacts(w, byWord.get(w)));
      }
    }
    const out = new Map<string, SentenceTilesWordInfo>();
    for (const w of wanted) {
      const info = this.wordInfoCache.get(w);
      if (info) out.set(w, info);
    }
    return out;
  }

  /**
   * The verdict popup's contents for one judged move. The line is one foreign part whose segments
   * are its TILES (pinyin + dd from wordInfo), so the popup shows the same word boundaries as the
   * board. The judges' texts go through the shared mixed English/Chinese segmenter
   * (IDictionaryDAL.segmentTexts — the Compare panel's and Voice's path) so their Chinese renders
   * as inline cpcd; if it fails the popup still opens, with the plain strings.
   */
  private async buildVerdictView(
    move: Pick<SentenceTilesMoveRow, 'id' | 'userId' | 'turnNumber' | 'kind' | 'points' | 'placements' | 'creditsSpent' | 'topicId'> & { lineWords: string[] },
    verdict: SentenceTilesVerdictRow,
    topicVerdict: SentenceTilesTopicVerdictRow | null
  ): Promise<SentenceTilesVerdictView> {
    const reason = verdict.reason ?? '';
    const texts = [reason, verdict.naturalPhrasing ?? '', verdict.grammarTip ?? '', topicVerdict?.reason ?? ''];
    const topic = findTopic(move.topicId);
    const [segmented, info] = await Promise.all([
      this.dictionaryDAL.segmentTexts(texts, 'zh').catch((error) => {
        console.warn('[sentence-tiles] verdict segmentation failed:', error?.message ?? error);
        return texts.map(() => null);
      }),
      this.wordInfo(move.lineWords).catch(() => new Map<string, SentenceTilesWordInfo>()),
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
      basePoints: placedPoints(move.placements) ?? move.points,
      creditsSpent: move.creditsSpent,
      topicRating: topic && topicVerdict
        ? { topic: topic.text, rating: topicVerdict.rating, reason: topicVerdict.reason ?? '', reasonParts: segmented[3] ?? null }
        : null,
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
    const isSolo = isSoloGame(game);
    const [identities, moves, judgeUsedToday, messages, soloBest] = await Promise.all([
      this.dal.getPlayerIdentities(opponentId ? [userId, opponentId] : [userId]),
      this.dal.listMoves(game.id),
      this.dal.getJudgeUsage(userId, usageDate),
      this.dal.listMessages(game.id),
      isSolo ? this.dal.bestSoloScore(userId, game.id) : null,
    ]);
    const identity = (id: string) => identities.find((p) => p.userId === id) ?? { userId: id, name: null, username: '' };
    const completedTurns = moves.filter((m) => !SENTENCE_TILES_NON_TURN_KINDS.has(m.kind)).length;
    // By status, not `turnUserId === null`: a game waiting for a stranger has no turn either.
    const finished = !['draft', 'pending', 'active'].includes(game.status);
    const turnNumber = finished ? Math.max(1, completedTurns) : completedTurns + 1;

    const shown = new Set([...game.board.map((t) => t.word), ...moves.flatMap((m) => m.lineWords ?? [])]);
    const info = await this.wordInfo(shown).catch(() => new Map<string, SentenceTilesWordInfo>());
    const words: Record<string, SentenceTilesWordInfo> = {};
    for (const w of shown) words[w] = info.get(w) ?? { pinyin: '', definition: '', ...wordPrice(w) };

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
        topic: findTopic(m.topicId)?.text ?? null,
        tileCount: m.kind === 'exchange' || m.kind === 'swap' ? (m.placements?.length ?? 0) : 0,
        createdAt: new Date(m.createdAt).toISOString(),
      }));

    return {
      id: game.id,
      isSolo,
      soloBest,
      status: game.status,
      version: game.version,
      language: game.language,
      you: { ...identity(userId), score: isA ? game.scoreA : game.scoreB },
      opponent: { ...(opponentId ? identity(opponentId) : { userId: null, name: null, username: '' }), score: isA ? game.scoreB : game.scoreA },
      youAreChallenger: isA,
      isYourTurn: game.turnUserId === userId,
      turnNumber,
      // Only the player on turn sees the topic: the opponent reads it in the move log once played.
      topic: game.turnUserId === userId ? (findTopic(game.currentTopicId)?.text ?? null) : null,
      credits: isA ? game.creditsA : game.creditsB,
      board: game.board,
      boardSize: boardSizeOf(game),
      turnLimit: turnLimitOf(game),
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

/** A word's display facts and price. An authored reading (free words, AUTHORED_WORDS) wins over det's. */
function wordFacts(word: string, entry: DictionaryEntry | undefined): SentenceTilesWordInfo {
  const authored =
    SENTENCE_TILES_FREE_WORDS.find((f) => f.word === word) ?? AUTHORED_WORDS.get(word);
  return {
    pinyin: authored?.pinyin ?? (entry ? (resolveDisplayPronunciation(entry) ?? entry.pronunciation ?? '') : ''),
    definition:
      authored?.definition ??
      (entry ? resolveDisplayDefinition({ definition: entry.definitions?.[0], definitionClusters: entry.definitionClusters }) : ''),
    ...wordPrice(word),
  };
}

/** What a move's words were worth when played, or null for a move logged before prices existed. */
function placedPoints(placements: unknown[] | null): number | null {
  const points = (placements ?? []).map((p) => (p as { points?: unknown } | null)?.points);
  return points.length > 0 && points.every((n): n is number => typeof n === 'number') ? points.reduce((a, b) => a + b, 0) : null;
}

/** resolvePlay, translating rule failures to 400s. */
function resolveOrThrow(
  game: SentenceTilesGameRow,
  placements: SentenceTilesPlacement[],
  direction: SentenceTilesDirection,
  turnNumber: number
) {
  try {
    return resolvePlay(game.board, placements, direction, turnNumber, boardSizeOf(game));
  } catch (error) {
    if (error instanceof PlayRuleError) throw new ValidationError(error.message);
    throw error;
  }
}

function chatMessageView(m: SentenceTilesMessageRow): SentenceTilesChatMessageView {
  return { id: m.id, userId: m.userId, body: m.body, createdAt: new Date(m.createdAt).toISOString() };
}

/** The other player, or null while a stranger game's seat is open and in a solo game. */
function otherPlayer(game: SentenceTilesGameRow, userId: string): string | null {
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
    status: g.status, turnUserId: g.turnUserId, board: g.board, creditsA: g.creditsA, creditsB: g.creditsB,
    currentTopicId: g.currentTopicId, scoreA: g.scoreA, scoreB: g.scoreB, winnerId: g.winnerId, finished: false,
  };
}

/**
 * After a completed move by `userId` (turn `turnNumber`: a play or pass): step the challenge
 * lifecycle (draft → pending on the challenger's opening, pending → active on the opponent's first
 * move — the accept), then either end the game or pass the turn. Passing it banks the next turn's
 * credits for the player who just moved, and sets `nextTopicId` as the other player's topic.
 *
 * In a solo game the next turn is the same player's, and the opening makes it 'active' at once.
 *
 * Ending (§ "Ending"): the game ends once its last turn (rules.ts → turnLimitOf) has been played, and
 * the higher score wins (equal = draw; a solo game has no winner). Unspent credits count for nothing.
 */
export function advanceTurn(
  g: SentenceTilesGameRow,
  userId: string,
  state: SentenceTilesGameState,
  turnNumber: number,
  nextTopicId: string
): SentenceTilesGameState {
  const solo = isSoloGame(g);
  let status = state.status;
  if (status === 'draft') status = solo ? 'active' : 'pending';
  else if (status === 'pending' && userId === g.playerBId) status = 'active';

  if (turnNumber < turnLimitOf(g)) {
    const movedA = userId === g.playerAId;
    return {
      ...state,
      status,
      turnUserId: solo ? userId : otherPlayer(g, userId),
      currentTopicId: nextTopicId,
      creditsA: state.creditsA + (movedA ? SENTENCE_TILES_CREDITS_PER_TURN : 0),
      creditsB: state.creditsB + (movedA ? 0 : SENTENCE_TILES_CREDITS_PER_TURN),
    };
  }
  const { scoreA, scoreB } = state;
  const winnerId = solo || scoreA === scoreB ? null : scoreA > scoreB ? g.playerAId : g.playerBId;
  return { ...state, status: 'finished', turnUserId: null, winnerId, finished: true };
}
