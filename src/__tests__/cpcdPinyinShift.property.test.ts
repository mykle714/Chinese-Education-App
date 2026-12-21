import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
    solvePinyinShift,
    COLUMN_WIDTH,
    OVERLAP_BY_SIZE,
    PINYIN_MIN_GAP_PX,
    type CPCDSize,
    type PinyinExtent,
} from '../components/cpcdLayout';

// PROPERTY-BASED tests for the cpcd pinyin collision solver
// (src/components/cpcdLayout.ts → solvePinyinShift; docs/CPCD_PINYIN_SHIFT.md).
// Example cases live in the component's other tests; these state the rules every
// solved row must keep, and let fast-check search for a row that breaks one.

const SIZES = Object.keys(COLUMN_WIDTH) as CPCDSize[];
// Sub-pixel slack: the solver stops pushing once a deficit is ≤ 0.01px.
const EPS = 0.02;

/**
 * A realistic visual row: one char per cell, cells laid left→right at the size's
 * pitch (column width + its negative overlap), each with a syllable whose rendered
 * width runs from 0 (no syllable) to ~3× the column (a long syllable like "zhuàng"
 * at a small size).
 */
const rowArb = fc
    .record({
        size: fc.constantFrom(...SIZES),
        ratios: fc.array(fc.double({ min: 0, max: 3, noNaN: true }), { minLength: 1, maxLength: 12 }),
    })
    .map(({ size, ratios }) => {
        const col = COLUMN_WIDTH[size];
        const pitch = col + OVERLAP_BY_SIZE[size];
        const row: PinyinExtent[] = ratios.map((r, i) => ({
            center: i * pitch + col / 2,
            boxWidth: col,
            textWidth: r * col,
        }));
        return row;
    });

/** Right edge of syllable i's text minus left edge of syllable i+1's, after shifting. */
function gaps(row: PinyinExtent[], sol: ReturnType<typeof solvePinyinShift>): number[] {
    const out: number[] = [];
    for (let i = 0; i < row.length - 1; i++) {
        const rightEdge = row[i].center + sol.offsets[i] + sol.halfRights[i];
        const leftEdge = row[i + 1].center + sol.offsets[i + 1] - sol.halfLefts[i + 1];
        out.push(leftEdge - rightEdge);
    }
    return out;
}

describe('solvePinyinShift properties', () => {
    it('leaves no two adjacent pinyin texts closer than the minimum gap', async () => {
        await fc.assert(
            fc.property(rowArb, (row) => {
                const sol = solvePinyinShift(row);
                for (const g of gaps(row, sol)) expect(g).toBeGreaterThanOrEqual(PINYIN_MIN_GAP_PX - EPS);
            }),
            { numRuns: 2000 }
        );
    });

    it('keeps the syllables in reading order', async () => {
        await fc.assert(
            fc.property(rowArb, (row) => {
                const sol = solvePinyinShift(row);
                for (let i = 0; i < row.length - 1; i++) {
                    expect(row[i].center + sol.offsets[i]).toBeLessThan(row[i + 1].center + sol.offsets[i + 1]);
                }
            })
        );
    });

    it('never moves a row that has no collision', async () => {
        await fc.assert(
            fc.property(rowArb, (row) => {
                // The disabled solve gives the unshifted layout (all offsets 0).
                const noCollision = gaps(row, solvePinyinShift(row, false)).every(
                    (g) => g >= PINYIN_MIN_GAP_PX - 0.01
                );
                fc.pre(noCollision && row.length > 1);
                const sol = solvePinyinShift(row);
                expect(sol.offsets.every((o) => o === 0)).toBe(true);
                expect(sol.pushed.every((p) => !p)).toBe(true);
            })
        );
    });

    it('does nothing when disabled', async () => {
        await fc.assert(
            fc.property(rowArb, (row) => {
                const sol = solvePinyinShift(row, false);
                expect(sol.offsets.every((o) => o === 0)).toBe(true);
            })
        );
    });

    it('offsets sum to zero: the pinyin row stays centred on its characters', async () => {
        await fc.assert(
            fc.property(rowArb, (row) => {
                fc.pre(row.length > 1);
                const sum = solvePinyinShift(row).offsets.reduce((a, b) => a + b, 0);
                expect(sum).toBeCloseTo(0, 6);
            })
        );
    });

    it('is translation invariant: sliding the whole row does not change the offsets', async () => {
        await fc.assert(
            fc.property(rowArb, fc.integer({ min: -500, max: 500 }), (row, dx) => {
                const a = solvePinyinShift(row).offsets;
                const b = solvePinyinShift(row.map((s) => ({ ...s, center: s.center + dx }))).offsets;
                a.forEach((o, i) => expect(b[i]).toBeCloseTo(o, 6));
            })
        );
    });
});
