import { randomInt } from 'node:crypto';
import { SENTENCE_TILES_FREE_WORD_SET, SENTENCE_TILES_MAX_WORD_CHARS, SENTENCE_TILES_RACK_SIZE, SENTENCE_TILES_RACK_SPLIT } from '../../contracts/sentenceTiles.js';
import type { SentenceTilesBagId, SentenceTilesRackTile } from '../../contracts/sentenceTiles.js';
import { ZH_FORCED_COUNTS, ZH_TILES, type TileDef } from './tileSet.zh.js';

/**
 * Sentence Tiles — the four bottomless POS bags and dealing racks from them
 * (docs/SENTENCE_TILES_GAME.md § "Tiles and the bags").
 *
 * ── The bags (owner, 2026-12-02) ──
 * Every tile-set word belongs to exactly one bag, by its POS (`bagOf`):
 *   noun (noun, pronoun) · verb · describer (adjective, adverb) · misc (the hand-authored
 *   conjunctions, prepositions, measure words, numbers and demonstratives — see MISC_EXTRA_TILES).
 * The free grammar words (SENTENCE_TILES_FREE_WORDS) are in no bag, and neither are the tile set's
 * interjections, onomatopoeia and particles (你好 再见 哈哈 等等 …; owner, 2026-12-02 — see
 * UNDEALT_POS): they rarely sit inside a sentence.
 * Nor are UNDEALT_WORDS (owner, 2026-12-08): bolt-on replies (对 谢谢 没事 …) that make any line
 * legal as an opener, and the clause-joining conjunctions, which make lines too long.
 * A bag is BOTTOMLESS: it is the whole tile set's slice for that POS, never depleted, and a word
 * can come up any number of times (twice in one rack included). Nothing about the bags is stored
 * per game.
 *
 * ── Odds within a bag (owner, 2026-12-02) ──
 * 1. CORE words — the pilot's function-word skeleton, ZH_FORCED_COUNTS (我 你 他 是 有 不 很 好 …),
 *    minus the free grammar words — get a FIXED share of their bag, chosen so a rack holds each
 *    one as often as the old 100-tile bag dealt it:
 *        share = copies × RACK_SIZE / PILOT_BAG_SIZE / (rack slots for that bag)
 *    e.g. 是 (2 copies, verb, 3 slots) = 8% of verb draws; 我 (3, noun, 3 slots) = 12% of
 *    noun draws. Without this the ~1,000 words sharing one of three point values drown them
 *    out (是 fell to 0.4% of verbs and racks lost their subjects and copulas).
 * 2. Every other word splits the rest of its bag by playability: weight `11 − points` (points are
 *    `1 + round(9 × (1 − play rate))`, § 2), so 10 for a 1-point word down to 1 for a 10-pointer.
 *    The hand-authored misc words have authored points (4 easy / 8 hard), weighted the same way.
 * No other rule shapes a draw (owner, 2026-12-02): the misc bag's old conjunction rules — a fixed
 * 25% share and at most one per rack — and the interjection down-weight are gone.
 * ZH_POS_QUOTA in tileSet.zh.ts is no longer read.
 *
 * ── Racks ──
 * A rack is dealt in SENTENCE_TILES_RACK_SPLIT's slot order (noun 4, misc 2, verb 3,
 * describer 3). A slot keeps its bag for the game: a played or swapped tile is replaced, in its own
 * slot, by a draw from the bag of the word that left (`refillInPlace`). That also works for racks
 * dealt from the old finite bag (before 2026-12-02), which keep their own mix.
 *
 * ── Tile ids ──
 * Random integers (`newTileId`), unique among the game's live tiles (both racks + the board). An
 * id says nothing about its word; the client only uses it to name a rack tile in a play or swap.
 *
 * LAYER: pure service helper (no I/O). Randomness is injectable so tests are deterministic.
 */

/** Uniform integer in [0, max). Defaults to crypto, so draws can't be predicted from a seed. */
export type RandomInt = (max: number) => number;
const cryptoRandomInt: RandomInt = (max) => randomInt(max);

/**
 * A hand-authored misc word: a tile like the generated ones, plus the reading and meaning its
 * tile shows (SentenceTilesService.wordInfo prefers these over det). det's FIRST sense and
 * default reading are often the wrong ones for these words (被 → "quilt", 跟 → "heel"), which is
 * why the free words author theirs too (the measure word 只 is zhī, det's default is zhǐ).
 */
export interface AuthoredTile extends TileDef {
  pinyin: string;
  definition: string;
}

/**
 * MISC_EXTRA_TILES (owner, 2026-12-02) — the misc bag's words beyond 对, hand-authored because the
 * generated tile set has none: the pilot's raters scored function words like these 1–2 on
 * connectivity (a conjunction needs a clause on each side, a measure word needs a number and a
 * noun — connectivity-rubric.md), under the tile set's ≥ 3 floor.
 * POINTS (owner, 2026-12-02): EASY = 4 (numbers, demonstratives, 和 跟 给 从 往 离 比
 * 或者 还是), HARD = 8 (把 被 除了 为了 关于 and the clause-joining conjunctions).
 * Every POS here falls to `misc` in bagForPos. 1–2 characters only (SENTENCE_TILES_MAX_WORD_CHARS).
 * Left out: 而 / 如 (literary), 不管 (needs 都), 比如 (introduces examples, not a clause).
 */
const EASY = 4;
const HARD = 8;
const extra = (word: string, pos: string, points: number, pinyin: string, definition: string): AuthoredTile =>
  ({ word, pos, points, connectivity: 2, pinyin, definition });
const MISC_EXTRA_TILES: readonly AuthoredTile[] = [
  // Conjunctions
  extra('和', 'conjunction', EASY, 'hé', 'and (joins nouns)'),
  extra('或者', 'conjunction', EASY, 'huò zhě', 'or (in statements)'),
  extra('还是', 'conjunction', EASY, 'hái shi', 'or (in questions)'),
  extra('但是', 'conjunction', HARD, 'dàn shì', 'but'),
  extra('可是', 'conjunction', HARD, 'kě shì', 'but'),
  extra('不过', 'conjunction', HARD, 'bú guò', 'but, however'),
  extra('因为', 'conjunction', HARD, 'yīn wèi', 'because'),
  extra('所以', 'conjunction', HARD, 'suǒ yǐ', 'so, therefore'),
  extra('然后', 'conjunction', HARD, 'rán hòu', 'then, after that'),
  extra('如果', 'conjunction', HARD, 'rú guǒ', 'if'),
  extra('虽然', 'conjunction', HARD, 'suī rán', 'although'),
  extra('还有', 'conjunction', HARD, 'hái yǒu', 'and also'),
  extra('要是', 'conjunction', HARD, 'yào shi', 'if'),
  extra('不然', 'conjunction', HARD, 'bù rán', 'otherwise'),
  extra('而且', 'conjunction', HARD, 'ér qiě', 'and also, moreover'),
  extra('只要', 'conjunction', HARD, 'zhǐ yào', 'as long as'),
  extra('不但', 'conjunction', HARD, 'bú dàn', 'not only'),
  // Prepositions (coverbs)
  extra('跟', 'preposition', EASY, 'gēn', 'with'),
  extra('给', 'preposition', EASY, 'gěi', 'for, to'),
  extra('从', 'preposition', EASY, 'cóng', 'from'),
  extra('往', 'preposition', EASY, 'wǎng', 'toward'),
  extra('离', 'preposition', EASY, 'lí', 'away from (distance)'),
  extra('比', 'preposition', EASY, 'bǐ', 'than (comparison)'),
  extra('把', 'preposition', HARD, 'bǎ', 'puts the object before the verb'),
  extra('被', 'preposition', HARD, 'bèi', 'by (passive)'),
  extra('除了', 'preposition', HARD, 'chú le', 'except, besides'),
  extra('为了', 'preposition', HARD, 'wèi le', 'in order to'),
  extra('关于', 'preposition', HARD, 'guān yú', 'about, concerning'),
  // Measure words left the bag for the free tiles (owner, 2026-12-09: "too hard to use without
  // the correct noun") — SENTENCE_TILES_FREE_WORDS, group 'measure'. A rack dealt earlier that
  // still holds one refills that slot from misc (bagOf's fallback).
  // Numbers
  extra('一', 'numeral', EASY, 'yī', 'one'),
  extra('两', 'numeral', EASY, 'liǎng', 'two (before a measure word)'),
  extra('三', 'numeral', EASY, 'sān', 'three'),
  extra('几', 'numeral', EASY, 'jǐ', 'how many; a few'),
  // Demonstratives
  extra('那', 'demonstrative', EASY, 'nà', 'that'),
  extra('那个', 'demonstrative', EASY, 'nà ge', 'that one'),
  extra('这个', 'demonstrative', EASY, 'zhè ge', 'this one'),
];
const MISC_EXTRA_BY_WORD: ReadonlyMap<string, AuthoredTile> = new Map(MISC_EXTRA_TILES.map((t) => [t.word, t]));

/**
 * The tile set's POS that no bag deals (owner, 2026-12-02): greetings and set phrases (你好 再见
 * 对了 有了), 哈哈, and 等等 (its only non-free particle). They stay in ALL_TILES, so a rack or
 * board dealt before still shows and scores them; a slot they leave refills from misc.
 */
const UNDEALT_POS: ReadonlySet<string> = new Set(['interjection', 'onomatopoeia', 'particle']);

/**
 * Single words no bag deals, whatever their POS (owner, 2026-12-08). Like UNDEALT_POS they stay in
 * ALL_TILES, so a rack or board dealt before still shows and scores them.
 *  - BOLT-ONS: replies and exclamations the judge reads as a stand-alone opener before an imagined
 *    comma (sentenceJudge.ts → the "opening greeting or interjection" rule), so "对，" or "谢谢，"
 *    makes any line legal without doing work in it. 快点 and 早 are kept (owner).
 *  - CLAUSE CONNECTORS: conjunctions that join two clauses and so push a line toward two
 *    sentences' length. 和 / 或者 / 还是 stay: they mostly join nouns.
 * 对 was a core word (ZH_FORCED_COUNTS); leaving the pool also drops its fixed misc share.
 */
const UNDEALT_WORDS: ReadonlySet<string> = new Set([
  // Bolt-ons
  '对', '谢谢', '没事', '不行', '加油', '行', '算了',
  // Clause connectors
  '但是', '可是', '不过', '因为', '所以', '然后', '如果', '虽然', '还有', '要是', '不然', '而且', '只要', '不但',
]);

/**
 * Every word a bag can deal or a rack can hold: the generated tile set plus the hand-authored misc
 * words (which win over a tile-set entry for the same word). SentenceTilesService.wordInfo loads
 * display facts for exactly this list.
 */
export const ALL_TILES: readonly TileDef[] = [...ZH_TILES.filter((t) => !MISC_EXTRA_BY_WORD.has(t.word)), ...MISC_EXTRA_TILES];

/** The authored reading + meaning for a hand-authored misc word, or null (use det's). */
export function authoredReading(word: string): { pinyin: string; definition: string } | null {
  const t = MISC_EXTRA_BY_WORD.get(word);
  return t ? { pinyin: t.pinyin, definition: t.definition } : null;
}

const TILE_BY_WORD: ReadonlyMap<string, TileDef> = new Map(ALL_TILES.map((t) => [t.word, t]));

/** Tile ids are drawn from [TILE_ID_FLOOR, TILE_ID_CEIL): above the old 0–99 range, inside int32. */
const TILE_ID_FLOOR = 1_000;
const TILE_ID_CEIL = 2_000_000_000;

/**
 * A tile's face value, or 0 for a word the tile set does not know (never dealt). A free
 * grammar word is worth 0 wherever it sits — a free tile, or a bag copy left over in a game
 * dealt before the words became free (2026-12-02).
 */
export function tilePoints(word: string): number {
  if (SENTENCE_TILES_FREE_WORD_SET.has(word)) return 0;
  return TILE_BY_WORD.get(word)?.points ?? 0;
}

/** The bag a POS draws from. */
export function bagForPos(pos: string): SentenceTilesBagId {
  // Pronouns stand where nouns do (subject / object), so they share the noun bag (owner, 2026-12-02).
  if (pos === 'noun' || pos === 'pronoun') return 'noun';
  if (pos === 'verb') return 'verb';
  if (pos === 'adjective' || pos === 'adverb') return 'describer';
  // Everything else, including MISC_EXTRA_TILES' conjunction / preposition / numeral /
  // demonstrative.
  return 'misc';
}

/** The bag a word belongs to (and so the bag its rack slot refills from). Unknown words → misc. */
export function bagOf(word: string): SentenceTilesBagId {
  const tile = TILE_BY_WORD.get(word);
  return tile ? bagForPos(tile.pos) : 'misc';
}

/** The old finite bag's size: the core shares in (1) are measured against it. */
const PILOT_BAG_SIZE = 100;
/** Weights are turned into integers at this resolution so a draw is one crypto randomInt. */
const WEIGHT_SCALE = 1_000_000;

/** Rack slots per bag (from SENTENCE_TILES_RACK_SPLIT). */
const SLOTS_PER_BAG: ReadonlyMap<SentenceTilesBagId, number> = new Map(SENTENCE_TILES_RACK_SPLIT.map((s) => [s.bag, s.count]));

/** A bag's words with their cumulative weights, for one binary-searched weighted draw. */
interface WeightedPool {
  words: string[];
  cumulative: number[];
  total: number;
}

/** Playability weight: 10 for a 1-point word down to 1 for a 10-point word (see the header). */
export function drawWeight(points: number): number {
  return Math.max(1, 11 - points);
}

/** A core word's fixed share of its bag (0 for a non-core word). See the header, (1). */
export function coreShare(word: string): number {
  const copies = SENTENCE_TILES_FREE_WORD_SET.has(word) ? 0 : (ZH_FORCED_COUNTS[word] ?? 0);
  if (copies === 0) return 0;
  const slots = SLOTS_PER_BAG.get(bagOf(word)) ?? SENTENCE_TILES_RACK_SIZE;
  return (copies * SENTENCE_TILES_RACK_SIZE) / PILOT_BAG_SIZE / slots;
}

const POOLS: ReadonlyMap<SentenceTilesBagId, WeightedPool> = (() => {
  // Group each bag's words (free words, UNDEALT_POS and UNDEALT_WORDS are in no bag). Words longer than
  // SENTENCE_TILES_MAX_WORD_CHARS are never dealt: a tile shows its word as one cpcd row with
  // pinyin, which only fits 1–2 characters (owner, 2026-12-02). Every core word is 1–2 chars.
  const members = new Map<SentenceTilesBagId, TileDef[]>();
  for (const t of ALL_TILES) {
    if (SENTENCE_TILES_FREE_WORD_SET.has(t.word) || UNDEALT_POS.has(t.pos) || UNDEALT_WORDS.has(t.word)) continue;
    if ([...t.word].length > SENTENCE_TILES_MAX_WORD_CHARS) continue;
    const bag = bagForPos(t.pos);
    members.set(bag, [...(members.get(bag) ?? []), t]);
  }
  const pools = new Map<SentenceTilesBagId, WeightedPool>();
  for (const [bag, tiles] of members) {
    // Core words' fixed shares come off the top.
    const coreTotal = tiles.reduce((sum, t) => sum + coreShare(t.word), 0);
    // A bag whose core shares already fill it leaves nothing for the rest; guard so the
    // remaining words never get a negative share.
    const rest = Math.max(0, 1 - coreTotal);
    const restWeight = tiles.filter((t) => coreShare(t.word) === 0).reduce((sum, t) => sum + drawWeight(t.points), 0);
    const pool: WeightedPool = { words: [], cumulative: [], total: 0 };
    for (const t of tiles) {
      const core = coreShare(t.word);
      const share = core > 0 ? core : restWeight > 0 ? (rest * drawWeight(t.points)) / restWeight : 0;
      const weight = Math.round(share * WEIGHT_SCALE);
      if (weight <= 0) continue;
      pool.total += weight;
      pool.words.push(t.word);
      pool.cumulative.push(pool.total);
    }
    pools.set(bag, pool);
  }
  return pools;
})();

/** Every word in a bag (tests and analysis). */
export function bagWords(bag: SentenceTilesBagId): readonly string[] {
  return POOLS.get(bag)?.words ?? [];
}

/** One word from `bag`, weighted by playability. */
export function drawWord(bag: SentenceTilesBagId, rand: RandomInt = cryptoRandomInt): string {
  const pool = POOLS.get(bag);
  if (!pool || pool.total === 0) throw new Error(`Sentence Tiles: the ${bag} bag is empty`);
  const r = rand(pool.total); // 0 … total-1
  // First index whose cumulative weight exceeds r.
  let lo = 0;
  let hi = pool.cumulative.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pool.cumulative[mid] > r) hi = mid;
    else lo = mid + 1;
  }
  return pool.words[lo];
}

/** A random tile id not in `taken`; adds it to `taken`. */
export function newTileId(taken: Set<number>, rand: RandomInt = cryptoRandomInt): number {
  for (;;) {
    const id = TILE_ID_FLOOR + rand(TILE_ID_CEIL - TILE_ID_FLOOR);
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}

/** A fresh rack in SENTENCE_TILES_RACK_SPLIT's slot order. `taken` = ids already live in the game (mutated). */
export function dealRack(taken: Set<number>, rand: RandomInt = cryptoRandomInt): SentenceTilesRackTile[] {
  const rack: SentenceTilesRackTile[] = [];
  for (const { bag, count } of SENTENCE_TILES_RACK_SPLIT) {
    for (let i = 0; i < count; i++) {
      rack.push({ id: newTileId(taken, rand), word: drawWord(bag, rand) });
    }
  }
  return rack;
}

/**
 * Replace the tiles in `removeIds` with fresh draws IN THEIR OWN RACK SLOTS, each from the bag of
 * the word it replaces, so kept tiles never move and the rack's POS split holds (the client
 * renders the rack by position — docs/SENTENCE_TILES_GAME.md § "Pages" → rack). The bags never
 * run out, so the rack never shrinks. `taken` = ids live in the game (mutated).
 * Callers: SentenceTilesService.playTiles / exchange.
 */
export function refillInPlace(
  rack: readonly SentenceTilesRackTile[],
  removeIds: ReadonlySet<number>,
  taken: Set<number>,
  rand: RandomInt = cryptoRandomInt
): SentenceTilesRackTile[] {
  return rack.map((t) => (removeIds.has(t.id) ? { id: newTileId(taken, rand), word: drawWord(bagOf(t.word), rand) } : t));
}
