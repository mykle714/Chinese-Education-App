import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  getAllSubstrings,
  segmentWithDict,
  splitHanRuns,
  SEGMENTATION_MAX_TOKEN_CHARS,
  type SegmentMeta,
} from '../dal/shared/segmentString.js';

/**
 * PROPERTY-BASED tests for the server gsa (`server/dal/shared/segmentString.ts` →
 * `segmentWithDict`, `getAllSubstrings`, `splitHanRuns`). The example suite
 * (segmentString.test.ts) pins specific segmentations; these state what EVERY
 * segmentation must satisfy, over random dictionaries and random strings. The rules
 * asserted are the ones the `segmentWithDict` JSDoc promises:
 *   - longest length tier first, 4 → 1 (`SEGMENTATION_MAX_TOKEN_CHARS`);
 *   - multi-char tokens come from the dictionary and never from `excludeTokens`;
 *   - single characters are the last-resort fallback (never excluded);
 *   - classifier tokens are forced boundaries ("any occurrence is extracted as its own
 *     segment");
 *   - the front-most listed priority segment wins outright.
 *
 * The client port (src/reading/documentSegmentation.ts) has its own property file,
 * src/__tests__/documentSegmentation.property.test.ts.
 */

// A tiny Han alphabet so random strings actually contain random dictionary words.
const HAN = ['我', '你', '的', '是', '没', '治', '愈', '伤', '中', '国'];

const hanWordArb = fc
  .array(fc.constantFrom(...HAN), { minLength: 1, maxLength: 5 })
  .map((cs) => cs.join(''));

/** Minimal SegmentMeta — the segmenter only reads `frequencyScore`. */
function meta(frequencyScore: number | null): SegmentMeta {
  return { pronunciation: '', definition: '', definitions: [], frequencyScore };
}

/** A random det as `buildDictMap` would produce it: word → meta (null score allowed). */
const dictArb = fc
  .array(fc.tuple(hanWordArb, fc.option(fc.integer({ min: 0, max: 5 }), { nil: null })), { maxLength: 25 })
  .map((pairs) => new Map(pairs.map(([w, s]) => [w, meta(s)])));

const strArb = fc.array(fc.constantFrom(...HAN), { maxLength: 16 }).map((cs) => cs.join(''));
const excludeArb = fc.array(hanWordArb, { maxLength: 5 }).map((ws) => new Set(ws));

/** Every multi-char dict word that may legally match inside `str`. */
function matchableLengths(str: string, dict: Map<string, SegmentMeta>, excl: Set<string>): number[] {
  return [...dict.keys()]
    .filter((w) => [...w].length > 1 && [...w].length <= SEGMENTATION_MAX_TOKEN_CHARS)
    .filter((w) => !excl.has(w) && str.includes(w))
    .map((w) => [...w].length);
}

describe('segmentWithDict properties', () => {
  it('pieces tile the input exactly — concatenation is the input, no empty piece', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, excludeArb, (str, dict, excl) => {
        const pieces = segmentWithDict(str, dict, excl);
        expect(pieces.join('')).toBe(str);
        for (const p of pieces) expect(p.length).toBeGreaterThan(0);
      }),
      { numRuns: 500 }
    );
  });

  it('every multi-char piece is a dictionary word that is not excluded, and at most 4 chars', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, excludeArb, (str, dict, excl) => {
        for (const p of segmentWithDict(str, dict, excl)) {
          const len = [...p].length;
          expect(len).toBeLessThanOrEqual(SEGMENTATION_MAX_TOKEN_CHARS);
          if (len > 1) {
            expect(dict.has(p)).toBe(true);
            expect(excl.has(p)).toBe(false);
          }
        }
      }),
      { numRuns: 500 }
    );
  });

  it('the longest piece is exactly as long as the longest matchable dict word (length tiers run 4 → 1)', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, excludeArb, (str, dict, excl) => {
        const pieces = segmentWithDict(str, dict, excl);
        const longestPiece = Math.max(0, ...pieces.map((p) => [...p].length));
        const longestMatch = Math.max(str.length > 0 ? 1 : 0, ...matchableLengths(str, dict, excl));
        expect(longestPiece).toBe(longestMatch);
      }),
      { numRuns: 500 }
    );
  });

  it('with no matchable multi-char word, the input falls back to single characters', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, (str, dict) => {
        // Exclude every multi-char word: only the single-char fallback remains.
        const excl = new Set([...dict.keys()].filter((w) => [...w].length > 1));
        expect(segmentWithDict(str, dict, excl)).toEqual([...str]);
      }),
      { numRuns: 300 }
    );
  });

  it('depends only on the dictionary CONTENTS, not on Map insertion order', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, excludeArb, (str, dict, excl) => {
        const reversed = new Map([...dict.entries()].reverse());
        expect(segmentWithDict(str, reversed, excl)).toEqual(segmentWithDict(str, dict, excl));
      }),
      { numRuns: 300 }
    );
  });

  it('every occurrence of a single-char classifier token becomes its own piece', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, fc.subarray(HAN, { maxLength: 3 }), (str, dict, classifiers) => {
        const classifierSet = new Set(classifiers);
        const pieces = segmentWithDict(str, dict, undefined, undefined, classifierSet);
        expect(pieces.join('')).toBe(str);
        // No multi-char piece may swallow a classifier character.
        for (const p of pieces) {
          if ([...p].length > 1) for (const ch of p) expect(classifierSet.has(ch)).toBe(false);
        }
      }),
      { numRuns: 300 }
    );
  });

  it('the highest-ranked priority segment present in the string (and in the dict) is emitted as a piece', async () => {
    await fc.assert(
      fc.property(strArb, dictArb, fc.array(hanWordArb, { maxLength: 4 }), (str, dict, priority) => {
        const pieces = segmentWithDict(str, dict, undefined, priority);
        expect(pieces.join('')).toBe(str);
        const top = priority.find(
          (w) => [...w].length <= SEGMENTATION_MAX_TOKEN_CHARS && dict.has(w) && str.includes(w)
        );
        if (top !== undefined) expect(pieces).toContain(top);
      }),
      { numRuns: 300 }
    );
  });
});

describe('getAllSubstrings properties', () => {
  it('returns every substring up to maxLen exactly once, longest first', async () => {
    await fc.assert(
      fc.property(strArb, fc.integer({ min: 1, max: 6 }), (str, maxLen) => {
        const subs = getAllSubstrings(str, maxLen);
        expect(new Set(subs).size).toBe(subs.length); // deduplicated

        const chars = [...str];
        const expected = new Set<string>();
        for (let i = 0; i < chars.length; i++) {
          for (let len = 1; len <= maxLen && i + len <= chars.length; len++) {
            expected.add(chars.slice(i, i + len).join(''));
          }
        }
        expect(new Set(subs)).toEqual(expected);

        for (let i = 1; i < subs.length; i++) {
          expect([...subs[i]].length).toBeLessThanOrEqual([...subs[i - 1]].length);
        }
      }),
      { numRuns: 300 }
    );
  });
});

describe('splitHanRuns properties', () => {
  // Mixed prose: Latin, digits, spaces, ASCII + CJK punctuation, fullwidth forms, Han.
  const mixedArb = fc
    .array(fc.constantFrom(...HAN, 'a', 'Z', ' ', '1', ',', '.', '。', '、', '《', '》', 'Ａ', 'é', '!'), {
      maxLength: 40,
    })
    .map((cs) => cs.join(''));

  it('runs concatenate back to the input, strictly alternate, and only han runs hold Han', async () => {
    await fc.assert(
      fc.property(mixedArb, (text) => {
        const runs = splitHanRuns(text);
        expect(runs.map((r) => r.value).join('')).toBe(text);
        for (const r of runs) expect(r.value.length).toBeGreaterThan(0);
        for (let i = 1; i < runs.length; i++) {
          // "Adjacent text runs are merged so the result strictly alternates text/han."
          // Two han runs can only be adjacent if a regex match split them, which a greedy
          // `+` never does — so alternation must hold for both types.
          expect(runs[i].type).not.toBe(runs[i - 1].type);
        }
        for (const r of runs) {
          expect(/\p{Script=Han}/u.test(r.value)).toBe(r.type === 'han');
        }
      }),
      { numRuns: 500 }
    );
  });
});
