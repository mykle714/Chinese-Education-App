/**
 * Sentence Tiles — the wire contract and the rule constants both halves read
 * (docs/SENTENCE_TILES_GAME.md).
 *
 * A correspondence word-tile game for two players, or one (solo mode). On each turn a player gets a random TOPIC and 750
 * CREDITS, buys any dictionary words with them, and lays one straight line of tiles through the
 * words already on the board. One AI judge rules whether the line is a natural Chinese sentence; a
 * second rates how well it fits the topic, which scales the points. Lives in server/contracts/
 * because the client reads the same rules it renders against (see featureFlags.ts for why
 * contracts live here).
 *
 * The server is authoritative: every word the client sends is checked against the dictionary and
 * priced on the server before any judge sees it.
 *
 * Referenced by: server/services/SentenceTilesService.ts, server/services/sentenceTiles/rules.ts,
 * server/controllers/SentenceTilesController.ts, src/api/sentenceTiles.ts,
 * src/features/sentenceTiles/*.
 */

import type { LongDefinitionPart } from './wire.js';

// ── Rules ────────────────────────────────────────────────────────────────────

/** A two-player board is BOARD_SIZE × BOARD_SIZE cells; one tile per cell, whatever its character count. */
export const SENTENCE_TILES_BOARD_SIZE = 13;
/** A solo board's side (owner, 2026-12-19): smaller, so one player can fill it. Keep both sizes odd: the centre is one cell. */
export const SENTENCE_TILES_SOLO_BOARD_SIZE = 9;
/** The centre cell of a board (row = col = this). The first line on an empty board must cover it. */
export const sentenceTilesCentre = (boardSize: number): number => Math.floor(boardSize / 2);
/**
 * The longest word (in characters) that can be a tile. A 1–2-character word prints as a row with
 * its pinyin (SENTENCE_TILES_ROW_WORD_CHARS); 3–4 characters use the compact block layout. Longer
 * dictionary entries (names, idioms with commas) do not fit a square.
 */
export const SENTENCE_TILES_MAX_WORD_CHARS = 4;
export const SENTENCE_TILES_ROW_WORD_CHARS = 2;

/**
 * Credits a player starts with and receives for each turn, in every mode (owner, 2026-12-20; 500 before). Unspent credits carry over, so a
 * short turn or a pass saves toward a longer or rarer sentence. A typical sentence costs
 * 300–550; joining two clauses, up to about 750
 * (server/services/sentenceTiles/wordPrices.ts).
 */
export const SENTENCE_TILES_CREDITS_PER_TURN = 750;

/**
 * Share of a line's points kept for a topic rating of 1–5: 0, 0.25, 0.5, 0.75, 1 (owner,
 * 2026-12-19).
 */
export function topicMultiplier(rating: number): number {
  return (Math.min(5, Math.max(1, rating)) - 1) / 4;
}

/** Can this text be a tile at all? All Han, short enough for a square. (Being a real word is det's call.) */
export function isTileShaped(word: string): boolean {
  return /^\p{Script=Han}+$/u.test(word) && [...word].length <= SENTENCE_TILES_MAX_WORD_CHARS;
}

/**
 * Turns each player gets. The game ends after the last one (2 × this completed moves: plays
 * and passes; rejected lines don't count) and the higher score wins.
 */
export const SENTENCE_TILES_TURNS_PER_PLAYER = 10;
/**
 * Turns in a solo game, unless the player finishes it sooner. Meant to be loose: the board should
 * usually fill up first. To be tuned once real games show how many turns that takes.
 */
export const SENTENCE_TILES_SOLO_TURNS = 20;
/** The first line on an empty board must hold at least this many tiles. */
export const SENTENCE_TILES_MIN_OPENING_TILES = 2;
// ── Free grammar tiles (docs/SENTENCE_TILES_GAME.md § "Free grammar tiles") ──────

/** One free word: picked from the quick dictionary like any other; costs and scores nothing. */
export interface SentenceTilesFreeWord {
  word: string;
  /** The GRAMMAR reading. Authored here, not read from det: det's default sense for 得 / 过 / 地 is the content-word one (dé "to get", guò "to cross", dì "ground"). */
  pinyin: string;
  /** The info strip's definition when the tile is tapped. */
  definition: string;
}

/**
 * Free grammar words any player may place, as many as they like, on any turn (owner, 2026-12-02):
 * the particles, the measure words, and everyday HELPER words a line needs to sound natural
 * (都 也 就 很 不 还, owner 2026-12-09). They cost no credits and score 0 wherever they sit, and a
 * play must still use at least one bought word.
 */
export const SENTENCE_TILES_FREE_WORDS: readonly SentenceTilesFreeWord[] = [
  { word: '了', pinyin: 'le', definition: 'completed action / change of state' },
  { word: '的', pinyin: 'de', definition: "possessive / modifier particle ('s, of)" },
  { word: '吗', pinyin: 'ma', definition: 'yes/no question particle' },
  { word: '吧', pinyin: 'ba', definition: 'suggestion / assumption particle (…, OK? / …, right?)' },
  { word: '呢', pinyin: 'ne', definition: '"and what about…?" / ongoing-situation particle' },
  { word: '得', pinyin: 'de', definition: 'links a verb to how well / how much (跑得快 "runs fast")' },
  { word: '地', pinyin: 'de', definition: 'adverbial particle, before a verb (慢慢地走 "walk slowly")' },
  { word: '着', pinyin: 'zhe', definition: 'ongoing action or lasting state' },
  { word: '过', pinyin: 'guo', definition: 'past experience ("have ever done")' },
  { word: '啊', pinyin: 'a', definition: 'exclamation / softening particle' },
  // Helper words (not particles), owner 2026-12-09.
  { word: '都', pinyin: 'dōu', definition: 'all / both, after a plural subject (我们都去 "we all go")' },
  { word: '也', pinyin: 'yě', definition: 'also / too, before the verb (我也去 "I am going too")' },
  { word: '就', pinyin: 'jiù', definition: 'then / right away / just (我现在就去 "I am going right now")' },
  { word: '很', pinyin: 'hěn', definition: 'very; often just links a subject to an adjective (我很好 "I am well")' },
  { word: '不', pinyin: 'bù', definition: 'not / no, before a verb or adjective (我不去 "I am not going")' },
  { word: '还', pinyin: 'hái', definition: 'still / also / even more (他还在 "he is still here")' },
  // Measure words (owner, 2026-12-09).
  { word: '个', pinyin: 'gè', definition: 'measure word for most things (一个人 "a person")' },
  { word: '本', pinyin: 'běn', definition: 'measure word for books (两本书 "two books")' },
  { word: '只', pinyin: 'zhī', definition: 'measure word for animals (一只猫 "a cat")' },
  { word: '杯', pinyin: 'bēi', definition: 'cup of (一杯茶 "a cup of tea")' },
  { word: '次', pinyin: 'cì', definition: 'time(s), occurrence (去过三次 "have been three times")' },
  { word: '些', pinyin: 'xiē', definition: 'some, a few (这些书 "these books")' },
];

/** The free words as a lookup set. */
export const SENTENCE_TILES_FREE_WORD_SET: ReadonlySet<string> = new Set(SENTENCE_TILES_FREE_WORDS.map((f) => f.word));

// ── AI spend limits (docs/SENTENCE_TILES_GAME.md § "Abuse protection") ──────────

/**
 * Plays needing a fresh judgement that one player may send per local day. One play is one check,
 * whether it needs one judge or both; so is one tap of solo mode's AI button. Shared by every
 * mode. 30 since 2026-12-19 (owner; was 10, too few for a solo game). It exists to bound what
 * testers can spend during development, so revisit it at release.
 */
export const SENTENCE_TILES_DAILY_JUDGE_LIMIT = 30;
/** Unfinished games (draft / pending / active) one player may be in at once. */
export const SENTENCE_TILES_MAX_ACTIVE_GAMES = 8;
/** Judge calls (both judges) across ALL players in a rolling 24 hours before judging pauses. */
export const SENTENCE_TILES_GLOBAL_DAILY_JUDGE_LIMIT = 1000;

/** How often an open game page asks "has anything changed?" (ms). Paused while hidden. */
export const SENTENCE_TILES_POLL_MS = 10_000;

/**
 * Chat (docs/SENTENCE_TILES_GAME.md § "Chat", migration 217). A message's longest length after
 * trimming — mirrored by the table's CHECK — and the most messages one game's thread may hold,
 * which bounds both storage and the thread every game read carries.
 */
export const SENTENCE_TILES_CHAT_MAX_CHARS = 300;
export const SENTENCE_TILES_CHAT_MAX_MESSAGES = 300;

// ── Wire types ───────────────────────────────────────────────────────────────

export type SentenceTilesStatus = 'draft' | 'pending' | 'active' | 'finished' | 'declined' | 'cancelled';
export type SentenceTilesDirection = 'across' | 'down';
/**
 * `exchange` and `swap` traded rack tiles. Nothing writes them since racks went away (2026-12-19,
 * migration 222); they remain in older games' history.
 */
export type SentenceTilesMoveKind = 'play' | 'exchange' | 'swap' | 'pass' | 'resign' | 'rejected';

/**
 * Move kinds that do NOT use up a turn: a rejected line (try again) and the free swap. The turn
 * number is "completed moves of any OTHER kind + 1". Read by SentenceTilesService.buildView and
 * mirrored in SentenceTilesDAL.countCompletedTurns' SQL — keep the two in step.
 */
export const SENTENCE_TILES_NON_TURN_KINDS: ReadonlySet<SentenceTilesMoveKind> = new Set(['rejected', 'swap']);

/** A tile on the board. `turn` is the turn number that placed it (lets the client tint it by player). */
export interface SentenceTilesBoardTile {
  row: number;
  col: number;
  word: string;
  turn: number;
}

/** A word's display facts (pinyin + dd) and its price (0 / 0 for a free word). */
export interface SentenceTilesWordInfo {
  pinyin: string;
  definition: string;
  /** Credits to place it. */
  cost: number;
  /** Points it scores when placed, before the topic multiplier. */
  points: number;
}

/** One quick-dictionary result. `playable` false = too long (or not Chinese characters) for a tile. */
export interface SentenceTilesLookupWord extends SentenceTilesWordInfo {
  word: string;
  playable: boolean;
}

/** GET /api/sentenceTiles/words?term=&page= */
export interface SentenceTilesLookupResponse {
  words: SentenceTilesLookupWord[];
  page: number;
  totalPages: number;
}

/** Longest text the sentence box takes: past a full hand of 12 tiles, punctuation included. */
export const SENTENCE_TILES_TEXT_MAX_CHARS = 60;

/** GET /api/sentenceTiles/segment?text= — the text's words in order, repeats included, all playable. */
export interface SentenceTilesSegmentResponse {
  words: SentenceTilesLookupWord[];
}

export interface SentenceTilesPlayerView {
  userId: string;
  name: string | null;
  username: string;
  score: number;
}

/**
 * The other player, as the caller sees them. `userId` is null while a "vs Strangers" game's seat
 * is open (nobody has joined yet, migration 221); name and username are then empty.
 */
export interface SentenceTilesOpponentView extends Omit<SentenceTilesPlayerView, 'userId'> {
  userId: string | null;
}

export interface SentenceTilesMoveView {
  /** The move's row id: GET …/:id/moves/:moveId/verdict reopens a play's / rejection's verdict popup. */
  id: number;
  turnNumber: number;
  userId: string;
  kind: SentenceTilesMoveKind;
  /** play / rejected: the line in reading order. */
  lineWords: string[] | null;
  points: number;
  /** The topic the turn was played on; null for older games. */
  topic: string | null;
  /** exchange / swap: how many tiles went back. */
  tileCount: number;
  createdAt: string;
}

/** One chat message (migration 217). `id` grows with every message in the app, so it orders a thread. */
export interface SentenceTilesChatMessageView {
  id: number;
  /** The sender: compare with `you.userId` to tell your messages from the opponent's. */
  userId: string;
  body: string;
  createdAt: string;
}

/** POST /api/sentenceTiles/games/:id/messages */
export interface SentenceTilesSendMessageBody {
  body: string;
}

/** POST …/messages returns the thread alone, so a send never replaces the game state on screen. */
export interface SentenceTilesChatResponse {
  chat: SentenceTilesChatMessageView[];
}

/** GET /api/sentenceTiles/games/:id — the whole game as the caller may see it. */
export interface SentenceTilesGameView {
  id: string;
  /** One player, every turn theirs (§ "Solo"). `opponent.userId` is then null, as in an open stranger seat. */
  isSolo: boolean;
  /** Solo only: the caller's best score in their OTHER finished solo games; null when there are none. */
  soloBest: number | null;
  status: SentenceTilesStatus;
  version: number;
  language: string;
  you: SentenceTilesPlayerView;
  opponent: SentenceTilesOpponentView;
  /** True when the caller is playerA, who created the game and plays the opening. */
  youAreChallenger: boolean;
  isYourTurn: boolean;
  /** 1-based number of the turn being played now (or the last one, once finished). */
  turnNumber: number;
  /** The topic to write about: set only when it is the caller's turn. */
  topic: string | null;
  /** What the caller can spend this turn (or on their next one, while waiting). */
  credits: number;
  board: SentenceTilesBoardTile[];
  /** The board's side, in cells: SENTENCE_TILES_BOARD_SIZE, or SENTENCE_TILES_SOLO_BOARD_SIZE. */
  boardSize: number;
  /** The game's last turn number (2 × SENTENCE_TILES_TURNS_PER_PLAYER, or SENTENCE_TILES_SOLO_TURNS); it ends once that turn is played. */
  turnLimit: number;
  /** Checks the caller has used today / the daily cap. */
  judgeUsedToday: number;
  /** Newest last. */
  moves: SentenceTilesMoveView[];
  winnerId: string | null;
  /** Pinyin + dd + points for every word on the board and in the move log. */
  words: Record<string, SentenceTilesWordInfo>;
  /** The players' chat thread, oldest first (§ "Chat"). Read-only once the game is over. */
  chat: SentenceTilesChatMessageView[];
  createdAt: string;
  updatedAt: string;
}

/** One row of GET /api/sentenceTiles/games. */
export interface SentenceTilesGameSummary {
  id: string;
  isSolo: boolean;
  status: SentenceTilesStatus;
  opponent: SentenceTilesOpponentView;
  yourScore: number;
  youAreChallenger: boolean;
  isYourTurn: boolean;
  winnerId: string | null;
  updatedAt: string;
}

export interface SentenceTilesListResponse {
  games: SentenceTilesGameSummary[];
}

/** POST /api/sentenceTiles/games */
export interface SentenceTilesCreateBody {
  opponentId: string;
}

/**
 * POST /api/sentenceTiles/match ("vs Strangers"):
 *   joined  — took an open seat at the caller's level; the creator has opened, so it is the caller's turn
 *   created — none was open: a new draft, and the caller plays the opening to put it up for grabs
 *   waiting — none was open and the caller's own earlier stranger game still is: that game
 */
export interface SentenceTilesMatchResponse {
  outcome: 'joined' | 'created' | 'waiting';
  game: SentenceTilesGameView;
}

/** One placed tile. The server prices the word itself and refuses one the dictionary doesn't have. */
export interface SentenceTilesPlacement {
  word: string;
  row: number;
  col: number;
}

/** POST /api/sentenceTiles/games/:id/play */
export interface SentenceTilesPlayBody {
  placements: SentenceTilesPlacement[];
  direction: SentenceTilesDirection;
  /** The caller's IANA timezone — decides which local day the judge call counts against. */
  tz?: string;
}

/**
 * POST /api/sentenceTiles/games/:id/suggest (solo only): a line the AI found, already accepted by
 * both judges, so playing it as it stands takes no further daily check. Nothing is played yet.
 */
export interface SentenceTilesSuggestResponse {
  placements: SentenceTilesPlacement[];
  /** Display facts and price of each placed word. */
  words: Record<string, SentenceTilesWordInfo>;
  judgeUsedToday: number;
}

/** How well an accepted line fitted its topic, and what that did to its points. */
export interface SentenceTilesTopicRatingView {
  topic: string;
  /** 1 (off topic) to 5 (right on topic). */
  rating: number;
  reason: string;
  reasonParts: LongDefinitionPart[] | null;
}

/**
 * One judged line, as the verdict popup shows it (docs/SENTENCE_TILES_GAME.md § 9 → "The verdict
 * popup"). Returned with a play, and by GET /api/sentenceTiles/games/:id/moves/:moveId/verdict
 * when the moves log reopens it. Every Chinese text arrives pre-segmented for inline cpcd
 * (`*Parts`, the long-definition shape); a `*Parts` is null when segmentation failed, and the
 * client then shows the plain string.
 */
export interface SentenceTilesVerdictView {
  /** The move this verdict belongs to. */
  moveId: number;
  /** Who laid the line. */
  userId: string;
  turnNumber: number;
  legal: boolean;
  /** Points the line scored, after the topic multiplier (0 on a rejection). */
  points: number;
  /** Points of the words placed, before the topic multiplier. */
  basePoints: number;
  creditsSpent: number;
  /** Null on a rejection, and for games from before topics (migration 222). */
  topicRating: SentenceTilesTopicRatingView | null;
  lineWords: string[];
  /** The line as ONE foreign part whose segments are its tiles (pinyin from the tile words). */
  lineParts: LongDefinitionPart[];
  /** The judge's sentence: a translation on an accept, what is wrong on a rejection. */
  reason: string;
  reasonParts: LongDefinitionPart[] | null;
  /**
   * How a native speaker would most naturally say it, with ANY words: a note,
   * not a correction. Null when the line is
   * already natural, and on verdicts made before judge v4.
   */
  naturalPhrasing: string | null;
  naturalParts: LongDefinitionPart[] | null;
  /** One free-grammar-particle tip, or null. */
  grammarTip: string | null;
  grammarTipParts: LongDefinitionPart[] | null;
}

/** Every move endpoint answers with the new state, plus the verdict for a play. */
export interface SentenceTilesMoveResponse {
  /** play only: whether the judge accepted the line. Non-play moves are always 'accepted'. */
  outcome: 'accepted' | 'rejected';
  /** play: the verdict popup's contents (accepted or rejected). */
  verdict?: SentenceTilesVerdictView;
  game: SentenceTilesGameView;
}
