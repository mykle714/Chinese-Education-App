import { SENTENCE_TILES_FREE_WORD_SET } from '../../contracts/sentenceTiles.js';
import { ZH_WORDS_BY_COUNT, ZH_WORD_TOTAL } from './wordCounts.zh.js';

/**
 * Sentence Tiles — what a word costs and what it is worth (docs/SENTENCE_TILES_GAME.md § 2).
 *
 * Both follow one number: how often the word appears in the app's example sentences
 * (wordCounts.zh.ts, rebuilt by scripts/sentenceTiles/build-word-counts.ts).
 *
 *   rarity = log10(COMMONEST / (per-million rate + RARE_FLOOR))      0 (的) … about 3.5 (never used)
 *   cost   = BASE + SLOPE × rarity ^ CURVE
 *   points = cost × √(cost / 100)
 *
 * - Continuous: no tiers. The log spreads the everyday words out instead of lumping them, and
 *   CURVE > 1 widens the spread: basic words are nearly free, specific ones dear (owner,
 *   2026-12-20: the straight-line prices, 33–187, varied too little; now about 10–254).
 * - Points grow faster than cost, so a less common word always earns more per credit.
 * - RARE_FLOOR levels the rare end off. A word seen a handful of times costs nearly what a word
 *   never seen does, and all unseen words cost the same: the point is to pull players away from
 *   the most common grammatical words, NOT to send them hunting for obscure ones (owner,
 *   2026-12-19). It also hides the noise in very small counts.
 *
 * LAYER: pure service helper (no I/O).
 */

const BASE = 5;
const SLOPE = 20;
/** How sharply cost climbs with rarity. 1 = a straight line; higher = more variance. */
const CURVE = 2;
/** 的's rate per million words: the top of the scale. Fixed, so a rebuild never shifts every price. */
const COMMONEST = 67_000;
/** Added to every rate, per million (about twelve appearances in the 2026-12-19 corpus). */
const RARE_FLOOR = 20;

const COUNT_BY_WORD: ReadonlyMap<string, number> = new Map(
  ZH_WORDS_BY_COUNT.flatMap(([n, words]) => words.split(' ').map((w) => [w, n] as const))
);

export interface WordPrice {
  cost: number;
  points: number;
}

const FREE: WordPrice = { cost: 0, points: 0 };

/** A word's price. Free words (SENTENCE_TILES_FREE_WORDS) cost and score nothing. */
export function wordPrice(word: string): WordPrice {
  if (SENTENCE_TILES_FREE_WORD_SET.has(word)) return FREE;
  const perMillion = ((COUNT_BY_WORD.get(word) ?? 0) / ZH_WORD_TOTAL) * 1_000_000;
  const rarity = Math.max(0, Math.log10(COMMONEST / (perMillion + RARE_FLOOR)));
  const cost = Math.round(BASE + SLOPE * rarity ** CURVE);
  return { cost, points: Math.round(cost * Math.sqrt(cost / 100)) };
}
