import { describe, expect, it } from "vitest";
import { MAX_TILT_DEG, PIECE_GAP_PX, REVEAL_DEFAULTS, boundsOf, layoutRevealPieces, randomTilt, type PlacedPiece, type RevealPiece } from "../imposterRevealLayout";

/** Seeded PRNG (mulberry32) so a failure reproduces. */
function seeded(seed: number): () => number {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function bounds(p: PlacedPiece) {
    return boundsOf(p, p.scale);
}

// An iPhone 16 page (393 × 852) → a 157 px centres' box. Base sizes estimate the reveal's worst
// case: a 4-character word at cpcd xl, "You are an imposter" at 26 px, and the longest dd in the
// word list ("sexually transmitted disease") wrapped onto two lines at 22 px.
const AREA = { width: 393, height: 852, boxSide: 157 };
const EDGE = REVEAL_DEFAULTS.edgePx;
const piecesFor = (random: () => number): RevealPiece[] => [
    { key: "word", w: 288, h: 102, angle: randomTilt(random) },
    { key: "role", w: 250, h: 32, angle: randomTilt(random) },
    { key: "dd", w: 240, h: 56, angle: randomTilt(random) },
];

describe("layoutRevealPieces", () => {
    it("keeps every centre in the box, every piece on the page and apart, across many seeds", () => {
        const boxLo = { x: (AREA.width - AREA.boxSide) / 2, y: (AREA.height - AREA.boxSide) / 2 };
        for (let seed = 1; seed <= 200; seed++) {
            const random = seeded(seed);
            const layout = layoutRevealPieces(piecesFor(random), AREA, null, random);
            const placed = layout.pieces;
            expect(placed.map((p) => p.key)).toEqual(["word", "role", "dd"]);
            for (const p of placed) {
                const { W, H } = bounds(p);
                if (!layout.stacked) {
                    expect(p.cx).toBeGreaterThanOrEqual(boxLo.x - 0.01);
                    expect(p.cy).toBeGreaterThanOrEqual(boxLo.y - 0.01);
                    expect(p.cx).toBeLessThanOrEqual(boxLo.x + AREA.boxSide + 0.01);
                    expect(p.cy).toBeLessThanOrEqual(boxLo.y + AREA.boxSide + 0.01);
                }
                expect(p.cx - W / 2).toBeGreaterThanOrEqual(EDGE - 0.01);
                expect(p.cy - H / 2).toBeGreaterThanOrEqual(EDGE - 0.01);
                expect(p.cx + W / 2).toBeLessThanOrEqual(AREA.width - EDGE + 0.01);
                expect(p.cy + H / 2).toBeLessThanOrEqual(AREA.height - EDGE + 0.01);
                expect(p.scale).toBeLessThanOrEqual(layout.grow + 1e-9);
                expect(Math.abs(p.angle)).toBeLessThanOrEqual(MAX_TILT_DEG);
            }
            for (let i = 0; i < placed.length; i++)
                for (let j = i + 1; j < placed.length; j++) {
                    const a = placed[i], b = placed[j];
                    const A = bounds(a), B = bounds(b);
                    const apartX = Math.abs(a.cx - b.cx) * 2 >= A.W + B.W - 0.01;
                    const apartY = Math.abs(a.cy - b.cy) * 2 >= A.H + B.H - 0.01;
                    expect(apartX || apartY).toBe(true);
                }
        }
    });

    it("grows a lone small piece past its base size", () => {
        const layout = layoutRevealPieces([{ key: "word", w: 72, h: 102, angle: 0 }], AREA, null, seeded(5));
        expect(layout.grow).toBeGreaterThan(1);
        expect(layout.pieces[0].scale).toBeGreaterThan(1);
    });

    it("keeps unchanged pieces' spots and grow when a new piece arrives and fits", () => {
        const word: RevealPiece = { key: "word", w: 72, h: 102, angle: 5 };
        const role: RevealPiece = { key: "role", w: 135, h: 28, angle: -8 };
        const dd: RevealPiece = { key: "dd", w: 60, h: 22, angle: 3 };
        // A small grow ceiling leaves room for the newcomer at the same grow.
        const opts = { maxGrow: 0.6 };
        const first = layoutRevealPieces([word, role], AREA, null, seeded(7), opts);
        const second = layoutRevealPieces([word, role, dd], AREA, first, seeded(8), opts);
        expect(second.grow).toBe(first.grow);
        expect(second.pieces[0]).toEqual(first.pieces[0]);
        expect(second.pieces[1]).toEqual(first.pieces[1]);
    });

    it("caps a piece wider than the page at the page", () => {
        const layout = layoutRevealPieces([{ key: "role", w: 800, h: 30, angle: 0 }], AREA, null, seeded(3));
        expect(layout.pieces[0].scale).toBeCloseTo((AREA.width - EDGE * 2) / 800);
    });

    it("exports a gap the test above relies on being positive", () => {
        expect(PIECE_GAP_PX).toBeGreaterThan(0);
    });
});
