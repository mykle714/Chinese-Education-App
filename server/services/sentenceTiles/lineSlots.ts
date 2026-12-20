import { sentenceTilesCentre } from '../../contracts/sentenceTiles.js';
import type { SentenceTilesBoardTile, SentenceTilesDirection, SentenceTilesPlacement } from '../../contracts/sentenceTiles.js';

/**
 * Sentence Tiles — where a new line could go (docs/SENTENCE_TILES_GAME.md § 4b).
 *
 * The line finder's model writes sentences but never sees coordinates: it gets SLOTS, each some
 * fixed words with the number of free squares around them, and answers with the whole line.
 * This file lists the slots and turns an answer back into placements.
 *
 * LAYER: pure service helper (no I/O). Caller: SentenceTilesService.suggestLine. The result is
 * still checked by rules.ts → resolvePlay, the one authority on what is legal.
 */

export interface LineSlot {
  direction: SentenceTilesDirection;
  /** The row (across) or column (down) the line lies in. */
  fixed: number;
  /** Position along the line of the first fixed word. */
  start: number;
  /** The fixed stretch: words already on the board, with null for each free square between them. Empty on an empty board. */
  pattern: (string | null)[];
  /** Most words that fit before / after the pattern without touching another tile. */
  before: number;
  after: number;
}

/** A longer free gap between two runs than this is not worth bridging. */
const MAX_BRIDGE_GAP = 4;

/** Every slot on a `size` × `size` board: one per run of neighbouring tiles, plus one per bridgeable pair of runs. */
export function findLineSlots(board: readonly SentenceTilesBoardTile[], size: number): LineSlot[] {
  if (board.length === 0) {
    return [{ direction: 'across', fixed: sentenceTilesCentre(size), start: 0, pattern: [], before: 0, after: size }];
  }
  const words = new Map(board.map((t) => [`${t.row},${t.col}`, t.word]));
  const slots: LineSlot[] = [];
  for (const direction of ['across', 'down'] as const) {
    for (let fixed = 0; fixed < size; fixed++) {
      const at = (i: number) => words.get(direction === 'across' ? `${fixed},${i}` : `${i},${fixed}`) ?? null;
      const runs: { start: number; end: number }[] = [];
      for (let i = 0; i < size; i++) {
        if (at(i) === null) continue;
        if (runs.length > 0 && runs[runs.length - 1].end === i - 1) runs[runs.length - 1].end = i;
        else runs.push({ start: i, end: i });
      }
      // A line may not touch the next run (that would pull it into the line), so one square stays
      // empty on that side. The sentinels -2 and size + 1 make the board's edge cost no square.
      const slot = (first: number, last: number): LineSlot => ({
        direction, fixed, start: runs[first].start,
        pattern: Array.from({ length: runs[last].end - runs[first].start + 1 }, (_, k) => at(runs[first].start + k)),
        before: runs[first].start - (runs[first - 1]?.end ?? -2) - 2,
        after: (runs[last + 1]?.start ?? size + 1) - runs[last].end - 2,
      });
      runs.forEach((run, i) => {
        const alone = slot(i, i);
        if (alone.before + alone.after > 0) slots.push(alone);
        if (i + 1 < runs.length && runs[i + 1].start - run.end - 1 <= MAX_BRIDGE_GAP) slots.push(slot(i, i + 1));
      });
    }
  }
  return slots;
}

/**
 * The `limit` most promising slots: room for new words counts for, a long fixed phrase counts
 * against (it is already a sentence, and hard to extend). The random part varies the choice
 * between two asks on the same board.
 */
export function pickLineSlots(slots: readonly LineSlot[], limit: number, random: () => number = Math.random): LineSlot[] {
  const score = (s: LineSlot) => {
    const gap = s.pattern.filter((w) => w === null).length;
    return Math.min(8, s.before + gap + s.after) - 2 * (s.pattern.length - gap) + 3 * random();
  };
  return slots.map((s) => ({ s, score: score(s) })).sort((a, b) => b.score - a.score).slice(0, limit).map(({ s }) => s);
}

/** The new tiles that make `words` (the WHOLE line, fixed words included) in this slot, or null when it doesn't fit. */
export function placeLine(slot: LineSlot, words: readonly string[]): SentenceTilesPlacement[] | null {
  const cell = (i: number, word: string): SentenceTilesPlacement =>
    slot.direction === 'across' ? { word, row: slot.fixed, col: i } : { word, row: i, col: slot.fixed };
  if (slot.pattern.length === 0) {
    if (words.length === 0 || words.length > slot.after) return null;
    // Centred, so it covers the centre square (`fixed` is the centre row).
    const start = slot.fixed - Math.floor(words.length / 2);
    return words.map((w, i) => cell(start + i, w));
  }
  for (let lead = 0; lead <= slot.before; lead++) {
    const tail = words.length - lead - slot.pattern.length;
    if (tail < 0 || tail > slot.after) continue;
    if (!slot.pattern.every((w, k) => w === null || w === words[lead + k])) continue;
    const placements = words.flatMap((w, i) => ((slot.pattern[i - lead] ?? null) === null ? [cell(slot.start - lead + i, w)] : []));
    return placements.length > 0 ? placements : null;
  }
  return null;
}

/** The slot as the model reads it: "up to 3 words, then 喜欢, then exactly 2 words, then 猫, then up to 4 words". */
export function describeSlot(slot: LineSlot): string {
  if (slot.pattern.length === 0) return 'the board is empty: any 2 to 8 words';
  const parts: string[] = [];
  const free = (n: number) => `${n} word${n === 1 ? '' : 's'}`;
  if (slot.before > 0) parts.push(`up to ${free(slot.before)}`);
  let gap = 0;
  for (const w of slot.pattern) {
    if (w === null) { gap++; continue; }
    if (gap > 0) parts.push(`exactly ${free(gap)}`);
    gap = 0;
    parts.push(`[${w}]`);
  }
  if (slot.after > 0) parts.push(`up to ${free(slot.after)}`);
  return parts.join(', then ');
}
