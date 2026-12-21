import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  appendTypedMark,
  bandsClimbed,
  barProgressBarHeight,
  categoryForPbh,
  categoryRank,
  CATEGORY_ORDER,
  computeCoreCategory,
  coreProgressBarHeight,
  coreSeededTypedMarkHistory,
  marksToWrite,
  masteryBar,
  PBH_BAND,
  PBH_FULL,
  PBH_MAX_TERM_CAP,
  positiveCount,
  ACCELERATED_MARK_COUNT,
} from '../contracts/mastery.js';
import type { MarkType, MasteryWorldId, ReviewMark, TypedMarkHistory } from '../contracts/wire.js';

/**
 * PROPERTY-BASED tests for the pbh / utcm compute (`server/contracts/mastery.ts`;
 * docs/MASTERY_REWORK.md). Rules asserted, each from the module's own JSDoc:
 *   - `positiveCount` counts isCorrect marks, skipping `clockOnly` ones; window ≤ 8.
 *   - core pbh = min(6, max(rec, pro)) + min(rec, pro) / 3, range 0 → 8.67.
 *   - "No single maxed track can master a card alone" — Mastered needs the weaker
 *     core track at 6+ (`PBH_MAX_TERM_CAP`).
 *   - `categoryForPbh` bands on the `PBH_BAND` cut points and is monotone.
 *   - `appendTypedMark` keeps the newest 8 and never mutates its input.
 *   - Adding a CORRECT mark never lowers any bar; adding a WRONG one never raises it.
 */

const MARK_TYPES: MarkType[] = ['recognition', 'production', 'reading', 'writing'];
const WORLDS: MasteryWorldId[] = ['core', 'reading', 'writing'];
const T0 = Date.UTC(2026, 0, 1);

/** An ordinary review mark (recognition / production / reading, and single-char writing). */
const markArb: fc.Arbitrary<ReviewMark> = fc.record({
  timestamp: fc.integer({ min: 0, max: 365 * 86_400_000 }).map((ms) => new Date(T0 + ms).toISOString()),
  isCorrect: fc.boolean(),
});

/**
 * A writing mark may also carry the migration-170 flags (`clockOnly`, `viaWord`), which
 * exist ONLY on writing tracks (wire.ts → ReviewMark). Kept off the other tracks so the
 * generators never build a history the app cannot produce.
 */
const writingMarkArb: fc.Arbitrary<ReviewMark> = fc.record(
  {
    timestamp: fc.integer({ min: 0, max: 365 * 86_400_000 }).map((ms) => new Date(T0 + ms).toISOString()),
    isCorrect: fc.boolean(),
    clockOnly: fc.boolean(),
    viaWord: fc.boolean(),
  },
  { requiredKeys: ['timestamp', 'isCorrect'] }
);

/** A track as stored: at most MARK_WINDOW_SIZE (8) marks. */
const trackArb = fc.array(markArb, { maxLength: 8 });
const writingTrackArb = fc.array(writingMarkArb, { maxLength: 8 });

const historyArb: fc.Arbitrary<TypedMarkHistory> = fc.record(
  { recognition: trackArb, production: trackArb, reading: trackArb, writing: writingTrackArb },
  { requiredKeys: [] }
);

describe('positiveCount / core pbh properties', () => {
  it('positiveCount is the number of correct, non-clock-only marks, within 0..8', async () => {
    await fc.assert(
      fc.property(writingTrackArb, (track) => {
        const n = positiveCount(track);
        expect(n).toBe(track.filter((m) => m.isCorrect && !m.clockOnly).length);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(8);
      }),
      { numRuns: 300 }
    );
  });

  it('core pbh stays within [0, cap + 8/3] and is symmetric in recognition ↔ production', async () => {
    await fc.assert(
      fc.property(historyArb, (h) => {
        const pbh = coreProgressBarHeight(h);
        expect(pbh).toBeGreaterThanOrEqual(0);
        expect(pbh).toBeLessThanOrEqual(PBH_MAX_TERM_CAP + 8 / 3);
        const swapped: TypedMarkHistory = { ...h, recognition: h.production, production: h.recognition };
        expect(coreProgressBarHeight(swapped)).toBe(pbh);
      }),
      { numRuns: 300 }
    );
  });

  it('the core bar is Mastered exactly when the WEAKER core track has 6+ positives', async () => {
    await fc.assert(
      fc.property(historyArb, (h) => {
        const weaker = Math.min(positiveCount(h.recognition), positiveCount(h.production));
        expect(computeCoreCategory(h) === 'Mastered').toBe(weaker >= PBH_MAX_TERM_CAP);
      }),
      { numRuns: 500 }
    );
  });

  it('a single-track bar (reading, or writing without writingMastery) IS that track’s positive count', async () => {
    await fc.assert(
      fc.property(historyArb, fc.constantFrom<MasteryWorldId>('reading', 'writing'), (h, world) => {
        expect(barProgressBarHeight(h, world)).toBe(positiveCount(h[world as 'reading' | 'writing']));
      }),
      { numRuns: 200 }
    );
  });
});

describe('categoryForPbh properties', () => {
  const pbhArb = fc.double({ min: -1, max: 10, noNaN: true });

  it('bands on the PBH_BAND cut points', async () => {
    await fc.assert(
      fc.property(pbhArb, (pbh) => {
        const expected =
          pbh < PBH_BAND.TARGET ? 'Unfamiliar'
          : pbh < PBH_BAND.COMFORTABLE ? 'Target'
          : pbh < PBH_FULL ? 'Comfortable'
          : 'Mastered';
        expect(categoryForPbh(pbh)).toBe(expected);
      }),
      { numRuns: 500 }
    );
  });

  it('is monotone: a taller bar is never in a lower band', async () => {
    await fc.assert(
      fc.property(pbhArb, pbhArb, (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(categoryRank(categoryForPbh(lo))).toBeLessThanOrEqual(categoryRank(categoryForPbh(hi)));
      }),
      { numRuns: 500 }
    );
  });

  it('bandsClimbed is never negative and equals the rank difference when climbing', async () => {
    await fc.assert(
      fc.property(fc.constantFrom(...CATEGORY_ORDER), fc.constantFrom(...CATEGORY_ORDER), (before, after) => {
        const climbed = bandsClimbed(before, after);
        expect(climbed).toBe(Math.max(0, categoryRank(after) - categoryRank(before)));
      })
    );
  });
});

describe('appendTypedMark properties', () => {
  it('keeps the newest 8, ends with the new mark, leaves other tracks and the input untouched', async () => {
    await fc.assert(
      fc.property(historyArb, fc.constantFrom(...MARK_TYPES), markArb, (h, type, mark) => {
        const snapshot = JSON.stringify(h);
        const next = appendTypedMark(h, type, mark);
        expect(JSON.stringify(h)).toBe(snapshot); // input not mutated

        const before = h[type] ?? [];
        const after = next[type]!;
        expect(after.length).toBe(Math.min(8, before.length + 1));
        expect(after[after.length - 1]).toBe(mark);
        expect(after).toEqual([...before, mark].slice(-8));
        for (const other of MARK_TYPES) if (other !== type) expect(next[other]).toBe(h[other]);
      }),
      { numRuns: 300 }
    );
  });

  // A clock-only writing mark is excluded on purpose: it is never mastery
  // (`positiveCount` skips it), so appending one to a full window can push out an old
  // correct mark and LOWER the bar by design. The rule is about review marks.
  it('a CORRECT review mark never lowers any bar; a WRONG one never raises it', async () => {
    await fc.assert(
      fc.property(historyArb, fc.constantFrom(...MARK_TYPES), markArb, (h, type, mark) => {
        const next = appendTypedMark(h, type, mark);
        for (const world of WORLDS) {
          const b = barProgressBarHeight(h, world);
          const a = barProgressBarHeight(next, world);
          if (mark.isCorrect) expect(a).toBeGreaterThanOrEqual(b);
          else expect(a).toBeLessThanOrEqual(b);
        }
      }),
      { numRuns: 500 }
    );
  });
});

describe('marksToWrite (silent acceleration) properties', () => {
  it('a miss always writes one mark; a correct mark writes 1 or ACCELERATED_MARK_COUNT', async () => {
    await fc.assert(
      fc.property(fc.option(trackArb, { nil: undefined }), fc.boolean(), (track, isCorrect) => {
        const n = marksToWrite(track, isCorrect);
        if (!isCorrect) expect(n).toBe(1);
        else expect([1, ACCELERATED_MARK_COUNT]).toContain(n);
      }),
      { numRuns: 300 }
    );
  });
});

describe('masteryBar / seeding properties', () => {
  it('heightFraction ∈ [0,1], band matches pbh, segment fractions sum to 1 (or are all 0)', async () => {
    await fc.assert(
      fc.property(historyArb, fc.constantFrom(...WORLDS), (h, world) => {
        const bar = masteryBar(h, world);
        expect(bar.heightFraction).toBeGreaterThanOrEqual(0);
        expect(bar.heightFraction).toBeLessThanOrEqual(1);
        expect(bar.category).toBe(categoryForPbh(bar.pbh));
        const total = bar.segments.reduce((s, seg) => s + seg.fraction, 0);
        if (bar.segments.some((s) => s.positive > 0)) expect(total).toBeCloseTo(1, 10);
        else expect(total).toBe(0);
      }),
      { numRuns: 300 }
    );
  });

  it('coreSeededTypedMarkHistory(n) seeds clamp(n) positives on both core tracks and nothing else', async () => {
    await fc.assert(
      fc.property(fc.double({ min: -5, max: 15, noNaN: true }), (n) => {
        const k = Math.max(0, Math.min(8, Math.floor(n)));
        const h = coreSeededTypedMarkHistory(n, new Date(T0).toISOString());
        expect(positiveCount(h.recognition)).toBe(k);
        expect(positiveCount(h.production)).toBe(k);
        expect(h.reading).toBeUndefined();
        expect(h.writing).toBeUndefined();
        expect(coreProgressBarHeight(h)).toBeCloseTo(Math.min(PBH_MAX_TERM_CAP, k) + k / 3, 10);
      }),
      { numRuns: 200 }
    );
  });
});
