import { describe, expect, it } from "vitest";
import { MAX_TILT_DEG, PIECE_GAP_PX, layoutRevealPieces, randomTilt, type PlacedPiece, type RevealPiece } from "../imposterRevealLayout";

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
    const rad = (p.angle * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    return { W: (p.w * c + p.h * s) * p.scale, H: (p.w * s + p.h * c) * p.scale };
}

// Roughly a phone: a 390px page → a 273px box. Sizes estimate the reveal's worst case: a
// 4-character word (cpcd md), "You are an imposter", and the longest dd in the word list
// ("sexually transmitted disease") wrapped onto two lines.
const SIDE = 273;
const piecesFor = (random: () => number): RevealPiece[] => [
    { key: "word", w: 200, h: 75, angle: randomTilt(random) },
    { key: "role", w: 210, h: 28, angle: randomTilt(random) },
    { key: "dd", w: 205, h: 44, angle: randomTilt(random) },
];

describe("layoutRevealPieces", () => {
    it("keeps every piece inside the box, apart from the others, across many seeds", () => {
        for (let seed = 1; seed <= 300; seed++) {
            const random = seeded(seed);
            const placed = layoutRevealPieces(piecesFor(random), SIDE, [], random);
            expect(placed.map((p) => p.key)).toEqual(["word", "role", "dd"]);
            for (const p of placed) {
                const { W, H } = bounds(p);
                expect(p.cx - W / 2).toBeGreaterThanOrEqual(-0.01);
                expect(p.cy - H / 2).toBeGreaterThanOrEqual(-0.01);
                expect(p.cx + W / 2).toBeLessThanOrEqual(SIDE + 0.01);
                expect(p.cy + H / 2).toBeLessThanOrEqual(SIDE + 0.01);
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

    it("keeps an unchanged piece's spot when a new piece arrives", () => {
        const random = seeded(7);
        const word: RevealPiece = { key: "word", w: 144, h: 100, angle: 5 };
        const role: RevealPiece = { key: "role", w: 135, h: 28, angle: -8 };
        const dd: RevealPiece = { key: "dd", w: 60, h: 22, angle: 3 };
        const first = layoutRevealPieces([word, role], SIDE, [], random);
        const second = layoutRevealPieces([word, role, dd], SIDE, first, random);
        expect(second[0]).toEqual(first[0]);
        expect(second[1]).toEqual(first[1]);
    });

    it("shrinks a piece wider than the box", () => {
        const [placed] = layoutRevealPieces([{ key: "role", w: 400, h: 30, angle: 0 }], SIDE, [], seeded(3));
        expect(placed.scale).toBeCloseTo(SIDE / 400);
    });

    it("exports a gap the test above relies on being positive", () => {
        expect(PIECE_GAP_PX).toBeGreaterThan(0);
    });
});
