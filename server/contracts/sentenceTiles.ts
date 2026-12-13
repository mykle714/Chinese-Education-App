/**
 * Sentence Tiles — the wire contract and the rule constants both halves read
 * (docs/SENTENCE_TILES_GAME.md).
 *
 * A two-player correspondence word-tile game between friends: each tile is one HSK 1–3 det word,
 * a play is a straight line of tiles, and the line must read as a natural Chinese sentence —
 * judged by an AI call on the server. Lives in server/contracts/ because the client reads the
 * same board size / rack size / limits it renders against (see featureFlags.ts for why
 * contracts live here).
 *
 * The server is authoritative for everything: the client sends tile ids + cells, never words.
 *
 * Referenced by: server/services/SentenceTilesService.ts, server/services/sentenceTiles/rules.ts,
 * server/controllers/SentenceTilesController.ts, src/api/sentenceTiles.ts,
 * src/features/sentenceTiles/*.
 */

import type { LongDefinitionPart } from './wire.js';

// ── Rules ────────────────────────────────────────────────────────────────────

/** The board is BOARD_SIZE × BOARD_SIZE cells; one tile per cell, whatever its character count. */
export const SENTENCE_TILES_BOARD_SIZE = 13;
/** The centre cell (row = col = this). The first line on an empty board must cover it. */
export const SENTENCE_TILES_CENTRE = 6;
/**
 * Tiles per rack. The pilot (round 3) measured 11 (it beat 9 and matched 13); the owner raised it
 * to 12 on 2026-11-22 so the rack lays out as two even rows of 6. Games dealt before the change
 * keep 11 (slots are refilled in place, never added).
 */
export const SENTENCE_TILES_RACK_SIZE = 12;
/**
 * The longest word (in characters) a bag may deal (owner, 2026-12-02). Tiles show the word in a
 * single cpcd ROW with its pinyin inside the tile, and a 3–4-character row does not fit a square.
 * The generated tile set (tileSet.zh.ts) still lists the longer words; bag.ts → POOLS skips them.
 * Racks dealt before the cap keep any longer words they hold (TileFace falls back to the block
 * layout for those).
 */
export const SENTENCE_TILES_MAX_WORD_CHARS = 2;
/**
 * The four BOTTOMLESS bags a tile is drawn from, by its word's part of speech (owner,
 * 2026-12-02). A bag never runs out and repeats are allowed; within a bag a word's odds follow
 * its playability (server/services/sentenceTiles/bag.ts → drawWord).
 *   noun (nouns + pronouns) · verb · describer (adjectives + adverbs) · misc (interjections,
 *   prepositions, conjunctions, everything else). The free grammar words are in no bag.
 * (`misc` was `function` and held the pronouns until the owner moved them to `noun` the same day.)
 */
export type SentenceTilesBagId = 'noun' | 'verb' | 'describer' | 'misc';

/**
 * How a rack is split across the bags, in rack-slot order (sums to RACK_SIZE): 4 noun, 2 misc,
 * 3 verb, 3 describer since 2026-12-09 (owner: more nouns, fewer misc). History: 3 each from
 * 2026-12-02, briefly 4 / 2 / 4 / 2 before that. Each slot keeps its bag for the whole game: a
 * played or swapped tile is replaced from the bag it came from, so a game dealt under an older
 * split keeps that split.
 * The ORDER is the client's layout: the rack shows two rows of 6, so noun + misc fill the top
 * row and verb + describer the bottom (verb left, owner 2026-12-09), and every bag's coloured band sits inside one row
 * (src/features/sentenceTiles/RackZones.tsx). Keep each row's counts summing to 6.
 */
export const SENTENCE_TILES_RACK_SPLIT: readonly { bag: SentenceTilesBagId; count: number }[] = [
  { bag: 'noun', count: 4 },
  { bag: 'misc', count: 2 },
  { bag: 'verb', count: 3 },
  { bag: 'describer', count: 3 },
];

/**
 * Turns each player gets. The game ends after the last one (2 × this completed moves: plays,
 * swaps and passes; rejected lines don't count) and the higher score wins. Replaced the
 * finite-bag endings on 2026-12-02: with bottomless bags nobody can "go out".
 */
export const SENTENCE_TILES_TURNS_PER_PLAYER = 10;
/** The first line on an empty board must hold at least this many tiles. */
export const SENTENCE_TILES_MIN_OPENING_TILES = 2;
/** A line of at least this many tiles earns LONG_LINE_BONUS (fires on ~15% of rack-11 turns). */
export const SENTENCE_TILES_LONG_LINE_TILES = 6;
export const SENTENCE_TILES_LONG_LINE_BONUS = 10;

// ── Free grammar tiles (docs/SENTENCE_TILES_GAME.md § "Free grammar tiles") ──────

/**
 * The Free menu's TABS (owner, 2026-12-09): the particles, the measure words, and misc (the
 * helper words 都 也 就 很 不 还). Order = the tab order. GrammarTray shows one tab at a time.
 */
export const SENTENCE_TILES_FREE_GROUPS = [
  { id: 'particle', label: 'Particles' },
  { id: 'measure', label: 'Measure words' },
  { id: 'misc', label: 'Misc' },
] as const;
export type SentenceTilesFreeGroup = (typeof SENTENCE_TILES_FREE_GROUPS)[number]['id'];

/** One free word: spawned from the Free menu, never drawn from the bag. */
export interface SentenceTilesFreeWord {
  word: string;
  /** Which tab of the Free menu it sits in. */
  group: SentenceTilesFreeGroup;
  /** The GRAMMAR reading. Authored here, not read from det: det's default sense for 得 / 过 / 地 is the content-word one (dé "to get", guò "to cross", dì "ground"). */
  pinyin: string;
  /** One- or two-word caption under the tile in the Grammar menu. */
  label: string;
  /** The info strip's definition when the tile is tapped. */
  definition: string;
}

/**
 * Free grammar words any player may place, as many as they like, on any turn (owner, 2026-12-02):
 * the particles, plus everyday HELPER words a line needs to sound natural (都 也 就 很 不 还,
 * owner 2026-12-09: "include words that are needed to make sentences sound more natural"). A word moved here leaves
 * its bag automatically (bag.ts → POOLS skips this set) and scores 0.
 * They score 0 wherever they sit, are in no bag, and a play must still use at least one
 * rack tile (so 吗 alone can't re-score a long line already on the board). The server checks
 * every free placement against this list, so it is still true that no client text reaches the
 * judge. Order within a group = the menu's order.
 *
 * MEASURE WORDS (owner, 2026-12-09) are free too, on their own tab: in the bag they were too
 * hard to use, since each needs the right noun (and usually a number) around it. They were misc
 * tiles (bag.ts → MISC_EXTRA_TILES) until then.
 */
export const SENTENCE_TILES_FREE_WORDS: readonly SentenceTilesFreeWord[] = [
  { word: '了', group: 'particle', pinyin: 'le', label: 'done', definition: 'completed action / change of state' },
  { word: '的', group: 'particle', pinyin: 'de', label: "'s", definition: "possessive / modifier particle ('s, of)" },
  { word: '吗', group: 'particle', pinyin: 'ma', label: 'yes/no?', definition: 'yes/no question particle' },
  { word: '吧', group: 'particle', pinyin: 'ba', label: '…OK?', definition: 'suggestion / assumption particle (…, OK? / …, right?)' },
  { word: '呢', group: 'particle', pinyin: 'ne', label: 'and…?', definition: '"and what about…?" / ongoing-situation particle' },
  { word: '得', group: 'particle', pinyin: 'de', label: 'degree', definition: 'links a verb to how well / how much (跑得快 "runs fast")' },
  { word: '地', group: 'particle', pinyin: 'de', label: '-ly', definition: 'adverbial particle, before a verb (慢慢地走 "walk slowly")' },
  { word: '着', group: 'particle', pinyin: 'zhe', label: '-ing', definition: 'ongoing action or lasting state' },
  { word: '过', group: 'particle', pinyin: 'guo', label: 'have done', definition: 'past experience ("have ever done")' },
  { word: '啊', group: 'particle', pinyin: 'a', label: 'ah!', definition: 'exclamation / softening particle' },
  // Helper words (not particles), owner 2026-12-09. All were Desc-bag adverbs until then (还 was
  // never dealt: not in the tile set); 都 也 不 很 就 were core words with a fixed bag share.
  { word: '都', group: 'misc', pinyin: 'dōu', label: 'all', definition: 'all / both, after a plural subject (我们都去 "we all go")' },
  { word: '也', group: 'misc', pinyin: 'yě', label: 'also', definition: 'also / too, before the verb (我也去 "I am going too")' },
  { word: '就', group: 'misc', pinyin: 'jiù', label: 'then', definition: 'then / right away / just (我现在就去 "I am going right now")' },
  { word: '很', group: 'misc', pinyin: 'hěn', label: 'very', definition: 'very; often just links a subject to an adjective (我很好 "I am well")' },
  { word: '不', group: 'misc', pinyin: 'bù', label: 'not', definition: 'not / no, before a verb or adjective (我不去 "I am not going")' },
  { word: '还', group: 'misc', pinyin: 'hái', label: 'still', definition: 'still / also / even more (他还在 "he is still here")' },
  // Measure words (owner, 2026-12-09), the misc bag's six until then.
  { word: '个', group: 'measure', pinyin: 'gè', label: 'general', definition: 'measure word for most things (一个人 "a person")' },
  { word: '本', group: 'measure', pinyin: 'běn', label: 'books', definition: 'measure word for books (两本书 "two books")' },
  { word: '只', group: 'measure', pinyin: 'zhī', label: 'animals', definition: 'measure word for animals (一只猫 "a cat")' },
  { word: '杯', group: 'measure', pinyin: 'bēi', label: 'cup', definition: 'cup of (一杯茶 "a cup of tea")' },
  { word: '次', group: 'measure', pinyin: 'cì', label: 'times', definition: 'time(s), occurrence (去过三次 "have been three times")' },
  { word: '些', group: 'measure', pinyin: 'xiē', label: 'some', definition: 'some, a few (这些书 "these books")' },
];

/** The free words as a lookup set. */
export const SENTENCE_TILES_FREE_WORD_SET: ReadonlySet<string> = new Set(SENTENCE_TILES_FREE_WORDS.map((f) => f.word));

// ── AI spend limits (docs/SENTENCE_TILES_GAME.md § "Abuse protection") ──────────

/**
 * Judge calls (cache misses only) one player may cause per local day. 10 since 2026-12-09
 * (owner; was 40). With the per-turn rejection cap gone (owner, 2026-12-09) this is the
 * per-player bound on judge spend.
 */
export const SENTENCE_TILES_DAILY_JUDGE_LIMIT = 10;
/** Unfinished games (draft / pending / active) one player may be in at once. */
export const SENTENCE_TILES_MAX_ACTIVE_GAMES = 8;
/** Judge calls across ALL players in a rolling 24 hours before judging pauses. */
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
 * `exchange` = the old turn-ending swap (written before 2026-12-09, still in history);
 * `swap` = the FREE swap (owner, 2026-12-09; migration 212): once per turn, does not use the turn.
 */
export type SentenceTilesMoveKind = 'play' | 'exchange' | 'swap' | 'pass' | 'resign' | 'rejected';

/**
 * Move kinds that do NOT use up a turn: a rejected line (try again) and the free swap. The turn
 * number is "completed moves of any OTHER kind + 1". Read by SentenceTilesService.buildView and
 * mirrored in SentenceTilesDAL.countCompletedTurns' SQL — keep the two in step.
 */
export const SENTENCE_TILES_NON_TURN_KINDS: ReadonlySet<SentenceTilesMoveKind> = new Set(['rejected', 'swap']);

/**
 * A tile in the caller's own rack. `id` is a random integer, unique among the game's live tiles
 * (games dealt before 2026-12-02 still hold their old 0–99 ids), so it says nothing about the word.
 */
export interface SentenceTilesRackTile {
  id: number;
  word: string;
  /**
   * The bag this tile's slot draws from. Added to the caller's rack by the game view only (it is
   * derived from the word, so it is never stored); the client colours the slot's band by it.
   */
  bag?: SentenceTilesBagId;
}

/**
 * A tile on the board. `turn` is the turn number that placed it (lets the client tint the last play).
 * `tileId` is null for a free grammar tile (SENTENCE_TILES_FREE_WORDS), which never came from a bag.
 */
export interface SentenceTilesBoardTile {
  row: number;
  col: number;
  tileId: number | null;
  word: string;
  turn: number;
}

/** Display facts for a word, from det: pinyin + the display definition (dd). */
export interface SentenceTilesWordInfo {
  pinyin: string;
  definition: string;
  points: number;
}

export interface SentenceTilesPlayerView {
  userId: string;
  name: string | null;
  username: string;
  score: number;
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
  status: SentenceTilesStatus;
  version: number;
  language: string;
  you: SentenceTilesPlayerView;
  opponent: SentenceTilesPlayerView & { rackCount: number };
  /** True when the caller is playerA, who created the game and plays the opening. */
  youAreChallenger: boolean;
  isYourTurn: boolean;
  /** 1-based number of the turn being played now (or the last one, once finished). */
  turnNumber: number;
  rack: SentenceTilesRackTile[];
  board: SentenceTilesBoardTile[];
  /** The game's last turn number (2 × SENTENCE_TILES_TURNS_PER_PLAYER); it ends once that turn is played. */
  turnLimit: number;
  /** Whether the caller has used this turn's one free swap (Swap is then disabled until their next turn). */
  freeSwapUsed: boolean;
  /** Judge calls the caller has used today / the daily cap. */
  judgeUsedToday: number;
  /** Newest last. */
  moves: SentenceTilesMoveView[];
  winnerId: string | null;
  /** Pinyin + dd + points for every word on the board and in the caller's rack. */
  words: Record<string, SentenceTilesWordInfo>;
  /** The players' chat thread, oldest first (§ "Chat"). Read-only once the game is over. */
  chat: SentenceTilesChatMessageView[];
  createdAt: string;
  updatedAt: string;
}

/** One row of GET /api/sentenceTiles/games. */
export interface SentenceTilesGameSummary {
  id: string;
  status: SentenceTilesStatus;
  opponent: SentenceTilesPlayerView;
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
 * One placed tile: EITHER a rack tile (`tileId`) OR a free grammar tile (`freeWord`, one of
 * SENTENCE_TILES_FREE_WORDS). Exactly one of the two is set.
 */
export interface SentenceTilesPlacement {
  tileId?: number;
  freeWord?: string;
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

/** POST /api/sentenceTiles/games/:id/exchange */
export interface SentenceTilesExchangeBody {
  tileIds: number[];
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
  /** Points the line scored (0 on a rejection). */
  points: number;
  lineWords: string[];
  /** The line as ONE foreign part whose segments are its tiles (pinyin from the tile words). */
  lineParts: LongDefinitionPart[];
  /** The judge's sentence: a translation on an accept, what is wrong on a rejection. */
  reason: string;
  reasonParts: LongDefinitionPart[] | null;
  /**
   * How a native speaker would most naturally say it, with ANY words — the player's rack may not
   * have held them, so the popup frames it as a note, not a correction. Null when the line is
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
