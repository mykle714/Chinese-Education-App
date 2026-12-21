import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { computeSegmentSpans, segmentWithDict, spanContaining } from '../reading/documentSegmentation';

// PROPERTY-BASED tests for the Reader gsa (src/reading/documentSegmentation.ts;
// docs/READER_SEGMENTATION.md). The example suite (documentSegmentation.test.ts)
// pins specific segmentations; these state what EVERY segmentation must satisfy,
// over random dictionaries and random mixed-script documents.

// A tiny Han alphabet so random strings actually hit random dictionary words.
const HAN = ['我', '你', '的', '是', '没', '治', '愈', '伤', '中', '国'];
const NON_HAN = ['a', 'b', ' ', ',', '。', '1', 'é', '!'];

const hanWordArb = fc
    .array(fc.constantFrom(...HAN), { minLength: 1, maxLength: 4 })
    .map((cs) => cs.join(''));

/** A random det: word → frequencyScore (null allowed, as in the real table). */
const dictArb = fc
    .dictionary(hanWordArb, fc.option(fc.integer({ min: 0, max: 5 }), { nil: null }), { maxKeys: 25 })
    .map((rec) => new Map(Object.entries(rec).map(([w, frequencyScore]) => [w, { frequencyScore }])));

const hanRunArb = fc.array(fc.constantFrom(...HAN), { minLength: 0, maxLength: 16 }).map((cs) => cs.join(''));
const docArb = fc
    .array(fc.constantFrom(...HAN, ...HAN, ...NON_HAN), { maxLength: 40 })
    .map((cs) => cs.join(''));

describe('segmentWithDict properties', () => {
    it('pieces concatenate back to the input', async () => {
        await fc.assert(
            fc.property(hanRunArb, dictArb, (str, dict) => {
                expect(segmentWithDict(str, dict).join('')).toBe(str);
            }),
            { numRuns: 1000 }
        );
    });

    it('every multi-char piece is a dictionary word that is not excluded', async () => {
        await fc.assert(
            fc.property(hanRunArb, dictArb, fc.array(hanWordArb, { maxLength: 5 }), (str, dict, excl) => {
                const exclude = new Set(excl);
                for (const piece of segmentWithDict(str, dict, exclude)) {
                    const len = [...piece].length;
                    expect(len).toBeGreaterThanOrEqual(1);
                    expect(len).toBeLessThanOrEqual(4);
                    if (len > 1) {
                        expect(dict.has(piece)).toBe(true);
                        expect(exclude.has(piece)).toBe(false);
                    }
                }
            }),
            { numRuns: 1000 }
        );
    });
});

describe('computeSegmentSpans properties', () => {
    it('spans are sorted, non-overlapping, and their text matches their offsets', async () => {
        await fc.assert(
            fc.property(docArb, dictArb, (doc, dict) => {
                const spans = computeSegmentSpans(doc, dict);
                spans.forEach((s, i) => {
                    expect(s.end).toBeGreaterThan(s.start);
                    expect(doc.slice(s.start, s.end)).toBe(s.text);
                    if (i > 0) expect(s.start).toBeGreaterThanOrEqual(spans[i - 1].end);
                });
            }),
            { numRuns: 1000 }
        );
    });

    it('covers every Han character exactly once', async () => {
        await fc.assert(
            fc.property(docArb, dictArb, (doc, dict) => {
                const cover = new Array<number>(doc.length).fill(0);
                for (const s of computeSegmentSpans(doc, dict)) for (let p = s.start; p < s.end; p++) cover[p]++;
                [...doc].forEach((ch, p) => {
                    if (/\p{Script=Han}/u.test(ch)) expect(cover[p]).toBe(1);
                });
            }),
            { numRuns: 1000 }
        );
    });

    it('every tiebreak alternative overlaps its winner and is a dictionary word of the same length', async () => {
        await fc.assert(
            fc.property(docArb, dictArb, (doc, dict) => {
                for (const s of computeSegmentSpans(doc, dict)) {
                    for (const alt of s.alternatives ?? []) {
                        expect(alt.end - alt.start).toBe(s.end - s.start);
                        expect(alt.start < s.end && s.start < alt.end).toBe(true);
                        expect(dict.has(alt.text)).toBe(true);
                    }
                }
            }),
            { numRuns: 1000 }
        );
    });

    // Overlapping same-length rivals are rare in a sparse random dict, so this property
    // gets a DENSE one: a 3-char alphabet where every 2-char pair is likely a word.
    const DENSE = ['甲', '乙', '丙'];
    const denseDocArb = fc.array(fc.constantFrom(...DENSE), { minLength: 3, maxLength: 12 }).map((cs) => cs.join(''));
    const denseDictArb = fc
        .record(
            Object.fromEntries(
                DENSE.flatMap((a) => DENSE.map((b) => a + b)).map((w) => [w, fc.integer({ min: 0, max: 3 })])
            ),
            { requiredKeys: [] }
        )
        // `?? null` is type-only: Object.entries of a partial record types values as
        // `number | undefined`, but absent keys never appear, so no value is undefined.
        .map(
            (rec) =>
                new Map(Object.entries(rec).map(([w, frequencyScore]) => [w, { frequencyScore: frequencyScore ?? null }]))
        );

    it('switching to an offered alternative emits it as a span, and offers the switch back', async () => {
        await fc.assert(
            fc.property(denseDocArb, denseDictArb, (doc, dict) => {
                const base = computeSegmentSpans(doc, dict);
                const offered = base.flatMap((s) => (s.alternatives ?? []).map((alt) => ({ alt, winner: s })));
                fc.pre(offered.length > 0);
                for (const { alt, winner } of offered) {
                    const forced = computeSegmentSpans(doc, dict, undefined, [alt]);
                    const hit = forced.find((s) => s.start === alt.start && s.end === alt.end);
                    expect(hit).toBeDefined();
                    expect(hit!.alternatives?.some((a) => a.start === winner.start && a.end === winner.end)).toBe(
                        true
                    );
                }
            }),
            { numRuns: 500 }
        );
    });

    it('spanContaining agrees with a linear scan', async () => {
        await fc.assert(
            fc.property(docArb, dictArb, fc.nat(45), (doc, dict, pos) => {
                const spans = computeSegmentSpans(doc, dict);
                const expected = spans.find((s) => s.start <= pos && pos < s.end) ?? null;
                expect(spanContaining(spans, pos)).toBe(expected);
            }),
            { numRuns: 1000 }
        );
    });
});
