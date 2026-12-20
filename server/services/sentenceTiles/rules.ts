import {
  SENTENCE_TILES_BOARD_SIZE,
  SENTENCE_TILES_FREE_WORD_SET,
  SENTENCE_TILES_MIN_OPENING_TILES,
  SENTENCE_TILES_SOLO_BOARD_SIZE,
  SENTENCE_TILES_SOLO_TURNS,
  SENTENCE_TILES_TURNS_PER_PLAYER,
  isTileShaped,
  sentenceTilesCentre,
  topicMultiplier,
} from '../../contracts/sentenceTiles.js';
import type {
  SentenceTilesBoardTile,
  SentenceTilesDirection,
  SentenceTilesPlacement,
} from '../../contracts/sentenceTiles.js';
import { wordPrice, type WordPrice } from './wordPrices.js';

/**
 * Sentence Tiles — the placement and scoring rules (docs/SENTENCE_TILES_GAME.md § "Rules").
 *
 * Decides whether a set of placements is a geometrically legal play and which LINE it forms.
 * Whether that line is a real sentence is the judges' business, and whether each word is in the
 * dictionary is SentenceTilesService's (it needs the DB); this file only checks a word's shape.
 *
 *   - Every placed tile goes onto an empty in-bounds cell.
 *   - At least one placed tile is a bought word: free words alone can't make a play.
 *   - All placements share one row (across) or one column (down).
 *   - The run from the first to the last placement has no gaps: every cell between them is
 *     either being placed or already occupied.
 *   - The LINE is that run extended in both directions through adjacent board tiles. Only this
 *     line is judged; tiles that end up side by side across it are not (crossing rule lifted,
 *     owner's decision 2026-11-21).
 *   - On an empty board the line covers the centre cell and holds ≥ 2 tiles. Otherwise it
 *     includes at least one tile already on the board.
 *
 * LAYER: pure service helper (no I/O). Throws PlayRuleError with a player-facing message.
 */

export class PlayRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlayRuleError';
  }
}

export interface ResolvedPlay {
  /** Every tile in the line, in reading order, with whether it was placed this turn. */
  line: { row: number; col: number; word: string; isNew: boolean }[];
  /** The tiles placed this turn. */
  placed: SentenceTilesBoardTile[];
  /** The line's words in reading order. */
  lineWords: string[];
}

const cellKey = (row: number, col: number) => `${row},${col}`;

/**
 * Validate `placements` against the board. Returns the line it forms, or throws
 * PlayRuleError. `turn` stamps the placed tiles; `size` is the board's side (boardSizeOf).
 */
export function resolvePlay(
  board: readonly SentenceTilesBoardTile[],
  placements: readonly SentenceTilesPlacement[],
  direction: SentenceTilesDirection,
  turn: number,
  size: number,
): ResolvedPlay {
  if (!Array.isArray(placements) || placements.length === 0) {
    throw new PlayRuleError('Place at least one tile.');
  }
  if (placements.length > size) throw new PlayRuleError('Too many tiles.');
  if (direction !== 'across' && direction !== 'down') throw new PlayRuleError('Pick across or down.');

  const occupied = new Map(board.map((t) => [cellKey(t.row, t.col), t]));
  const newCells = new Map<string, SentenceTilesBoardTile>();

  for (const p of placements) {
    const { word, row, col } = p ?? ({} as SentenceTilesPlacement);
    if (typeof word !== 'string' || !isTileShaped(word)) throw new PlayRuleError('That word can\'t be a tile.');
    if (![row, col].every(Number.isInteger)) throw new PlayRuleError('Bad placement.');
    if (row < 0 || col < 0 || row >= size || col >= size) {
      throw new PlayRuleError('A tile is off the board.');
    }
    const key = cellKey(row, col);
    if (occupied.has(key) || newCells.has(key)) throw new PlayRuleError('That square is taken.');
    newCells.set(key, { row, col, word, turn });
  }

  const placed = [...newCells.values()];
  if (placed.every((t) => SENTENCE_TILES_FREE_WORD_SET.has(t.word))) throw new PlayRuleError('Use at least one word that isn\'t free.');
  const across = direction === 'across';
  const fixed = across ? placed[0].row : placed[0].col;
  if (!placed.every((t) => (across ? t.row : t.col) === fixed)) {
    throw new PlayRuleError('Tiles must sit in one straight line.');
  }

  // Walk the line: from the first placement back over board tiles, then forward to the end.
  const at = (i: number) => (across ? cellKey(fixed, i) : cellKey(i, fixed));
  const tileAt = (i: number) => newCells.get(at(i)) ?? occupied.get(at(i));
  const positions = placed.map((t) => (across ? t.col : t.row));
  let start = Math.min(...positions);
  let end = Math.max(...positions);
  for (let i = start; i <= end; i++) {
    if (!tileAt(i)) throw new PlayRuleError('The line has a gap.');
  }
  while (start > 0 && tileAt(start - 1)) start--;
  while (end < size - 1 && tileAt(end + 1)) end++;

  const line: ResolvedPlay['line'] = [];
  for (let i = start; i <= end; i++) {
    const t = tileAt(i)!;
    line.push({ row: t.row, col: t.col, word: t.word, isNew: newCells.has(at(i)) });
  }

  if (board.length === 0) {
    const centre = sentenceTilesCentre(size);
    const coversCentre = placed.some((t) => t.row === centre && t.col === centre);
    if (!coversCentre) throw new PlayRuleError('The first line must cover the centre square.');
    if (line.length < SENTENCE_TILES_MIN_OPENING_TILES) {
      throw new PlayRuleError(`The first line needs at least ${SENTENCE_TILES_MIN_OPENING_TILES} tiles.`);
    }
  } else if (!line.some((t) => !t.isNew)) {
    throw new PlayRuleError('Your line must run through a tile already on the board.');
  }

  return { line, placed, lineWords: line.map((t) => t.word) };
}

/**
 * What the words placed this turn cost and score. Tiles already on the board are free to run
 * through and score nothing: otherwise one cheap word added to a long line would collect the
 * whole line's points again.
 */
export function pricePlay(placed: readonly Pick<SentenceTilesBoardTile, 'word'>[]): WordPrice {
  return placed.reduce<WordPrice>(
    (sum, { word }) => {
      const price = wordPrice(word);
      return { cost: sum.cost + price.cost, points: sum.points + price.points };
    },
    { cost: 0, points: 0 }
  );
}

/** Points kept for a topic rating of 1–5; no rating (a turn without a topic) keeps them all. */
export function scorePlay(basePoints: number, rating: number | null): number {
  return rating === null ? basePoints : Math.round(basePoints * topicMultiplier(rating));
}

/** A solo game: no opponent, and not an open "vs Strangers" seat, which has a match level (migration 223). */
export function isSoloGame(game: { playerBId: string | null; matchLevel: number | null }): boolean {
  return game.playerBId === null && game.matchLevel === null;
}

/** The side of the game's board, in cells. */
export function boardSizeOf(game: { playerBId: string | null; matchLevel: number | null }): number {
  return isSoloGame(game) ? SENTENCE_TILES_SOLO_BOARD_SIZE : SENTENCE_TILES_BOARD_SIZE;
}

/** The game's last turn number. */
export function turnLimitOf(game: { playerBId: string | null; matchLevel: number | null }): number {
  return isSoloGame(game) ? SENTENCE_TILES_SOLO_TURNS : SENTENCE_TILES_TURNS_PER_PLAYER * 2;
}

/** The cache / training-log key for a line: words joined with '|' (tiles are indivisible). */
export function lineKey(lineWords: readonly string[]): string {
  return lineWords.join('|');
}
