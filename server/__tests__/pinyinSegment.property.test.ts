import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { segmentPinyin } from '../utils/pinyinSegment.js';
import { numberedToTonedSyllable } from '../utils/pinyinTones.js';

/**
 * PROPERTY-BASED tests for the spaceless-pinyin tiler (`server/utils/pinyinSegment.ts` →
 * `segmentPinyin`; docs/DICTIONARY_AI_FALLBACK_SEARCH.md). The module promises:
 *   - EVERY valid tiling is returned, not one greedy parse (capped at 50);
 *   - whitespace- and case-insensitive input;
 *   - a tone digit binds to the syllable it follows;
 *   - tone MARKS are lifted to digits on the token that contains the marked vowel
 *     (the inverse of `numberedToTonedSyllable`, server/utils/pinyinTones.ts).
 *
 * The syllabary itself is private to the module, so the generators draw from a
 * hand-picked subset that is heavy on the ambiguous "starter" syllables the module
 * header calls out (an, ang, en, er, ou, e, o, a) and on ü-as-v spellings.
 */

const SYLLABLES = [
  'a', 'an', 'ang', 'ao', 'e', 'en', 'er', 'o', 'ou', 'ai',
  'xi', 'xian', 'xia', 'ji', 'jian', 'shen', 'shi', 'zhuang', 'zhong', 'guo',
  'ni', 'hao', 'nv', 'lv', 'lve', 'nve', 'li', 'liu', 'hui', 'tou',
  'chang', 'cheng', 'ge', 'ming', 'pi', 'yuan', 'wan', 'er', 'kang', 'dian',
];

/** Tiling cap from the module (MAX_TILINGS). Not exported, so restated here. */
const MAX_TILINGS = 50;

const sylSeqArb = fc.array(fc.constantFrom(...SYLLABLES), { minLength: 1, maxLength: 4 });
const toneArb = fc.constantFrom('', '1', '2', '3', '4', '5');
const numberedSeqArb = sylSeqArb.chain((syls) =>
  fc.array(toneArb, { minLength: syls.length, maxLength: syls.length }).map((tones) =>
    syls.map((s, i) => s + tones[i])
  )
);

/** Same token, digit removed. */
const stripDigit = (t: string) => t.replace(/[0-5]$/, '');
const TOKEN_SHAPE = /^[a-z]+[0-5]?$/;

describe('segmentPinyin properties', () => {
  it('a joined syllable sequence always tiles, and its own split is among the tilings', async () => {
    await fc.assert(
      fc.property(numberedSeqArb, (seq) => {
        const tilings = segmentPinyin(seq.join(''));
        expect(tilings.length).toBeGreaterThan(0);
        // The cap can in principle cut the original out; only assert membership below it.
        if (tilings.length < MAX_TILINGS) expect(tilings).toContainEqual(seq);
      }),
      { numRuns: 500 }
    );
  });

  it('every tiling re-spells the normalized input, token by token, with at most one trailing digit each', async () => {
    await fc.assert(
      fc.property(numberedSeqArb, (seq) => {
        const input = seq.join('');
        for (const tiling of segmentPinyin(input)) {
          expect(tiling.join('')).toBe(input);
          for (const t of tiling) expect(t).toMatch(TOKEN_SHAPE);
        }
      }),
      { numRuns: 500 }
    );
  });

  it('returns distinct tilings, never more than the cap', async () => {
    await fc.assert(
      fc.property(numberedSeqArb, (seq) => {
        const tilings = segmentPinyin(seq.join(''));
        expect(tilings.length).toBeLessThanOrEqual(MAX_TILINGS);
        expect(new Set(tilings.map((t) => t.join('|'))).size).toBe(tilings.length);
      }),
      { numRuns: 300 }
    );
  });

  it('is insensitive to whitespace and letter case', async () => {
    await fc.assert(
      fc.property(numberedSeqArb, fc.array(fc.boolean(), { minLength: 30, maxLength: 30 }), (seq, flips) => {
        const input = seq.join('');
        // Upper-case some letters and sprinkle spaces between some characters.
        let messy = '';
        [...input].forEach((ch, i) => {
          messy += flips[i] ? ch.toUpperCase() : ch;
          if (flips[(i + 7) % flips.length]) messy += ' ';
        });
        expect(segmentPinyin(messy)).toEqual(segmentPinyin(input));
      }),
      { numRuns: 300 }
    );
  });

  it('tone-marked input tiles to the same numbered tokens (marks lifted onto their own syllable)', async () => {
    // Tones 1–4 only: a neutral tone carries no mark, so it has no numbered twin to recover.
    const markedSeqArb = sylSeqArb.chain((syls) =>
      fc
        .array(fc.constantFrom('1', '2', '3', '4'), { minLength: syls.length, maxLength: syls.length })
        .map((tones) => syls.map((s, i) => s + tones[i]))
    );
    await fc.assert(
      fc.property(markedSeqArb, (seq) => {
        const marked = seq.map(numberedToTonedSyllable).join('');
        const tilings = segmentPinyin(marked);
        if (tilings.length < MAX_TILINGS) expect(tilings).toContainEqual(seq);
        // Whatever the tiling, the marks are digits now and the letters still re-spell the input.
        const plain = seq.map(stripDigit).join('');
        for (const tiling of tilings) expect(tiling.map(stripDigit).join('')).toBe(plain);
      }),
      { numRuns: 300 }
    );
  });

  it('a trailing initial that cannot end a syllable makes the string untileable', async () => {
    await fc.assert(
      // q/x/k/b never end a syllable and are not syllables alone. (Not `v`: "xia"+"nv"
      // legitimately absorbs a trailing v out of "xian".)
      fc.property(numberedSeqArb, fc.constantFrom('q', 'x', 'k', 'b'), (seq, bad) => {
        expect(segmentPinyin(seq.join('') + bad)).toEqual([]);
      }),
      { numRuns: 200 }
    );
  });
});
