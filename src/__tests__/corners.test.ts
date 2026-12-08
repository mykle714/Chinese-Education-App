import { describe, expect, it } from "vitest";
import {
    CORNER_EXPONENT,
    cornerExponentFor,
    g2CornerPoints,
    g2RoundedRectPath,
    g2RoundedRectPerimeter,
    g2RoundedRectPoints,
} from "../theme/corners";

// The G2 corner math (src/theme/corners.ts): the superellipse quadrant every SVG / iso
// rounded rect is drawn with.

/** Discrete curvature at the middle of three points (1 / circumradius). */
function curvature(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }): number {
    const ab = Math.hypot(b.x - a.x, b.y - a.y);
    const bc = Math.hypot(c.x - b.x, c.y - b.y);
    const ca = Math.hypot(a.x - c.x, a.y - c.y);
    const cross = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    return (2 * cross) / (ab * bc * ca);
}

describe("g2CornerPoints", () => {
    const start = { x: 0, y: 10 };
    const vertex = { x: 0, y: 0 };
    const end = { x: 10, y: 0 };

    it("starts and ends on the tangent points", () => {
        const pts = g2CornerPoints(start, vertex, end, 12);
        expect(pts).toHaveLength(13);
        expect(pts[0].x).toBeCloseTo(0, 9);
        expect(pts[0].y).toBeCloseTo(10, 9);
        expect(pts[12].x).toBeCloseTo(10, 9);
        expect(pts[12].y).toBeCloseTo(0, 9);
    });

    it("is the circular arc at n = 2", () => {
        for (const p of g2CornerPoints(start, vertex, end, 12, 2)) {
            expect(Math.hypot(p.x - 10, p.y - 10)).toBeCloseTo(10, 9);
        }
    });

    it("lies on the superellipse |x|^n + |y|^n = r^n and outside the circle", () => {
        for (const p of g2CornerPoints(start, vertex, end, 12)) {
            const u = Math.abs(p.x - 10) / 10;
            const v = Math.abs(p.y - 10) / 10;
            expect(u ** CORNER_EXPONENT + v ** CORNER_EXPONENT).toBeCloseTo(1, 9);
            expect(Math.hypot(p.x - 10, p.y - 10)).toBeGreaterThanOrEqual(10 - 1e-9);
        }
    });

    it("flattens toward its ends (G2): curvature at the ends is far below the middle and the circle's", () => {
        const pts = g2CornerPoints(start, vertex, end, 64);
        const endK = curvature(pts[0], pts[1], pts[2]);
        const midK = curvature(pts[31], pts[32], pts[33]);
        expect(endK).toBeLessThan(midK / 3);
        expect(endK).toBeLessThan(1 / 10 / 2);
    });
});

describe("cornerExponentFor", () => {
    it("keeps a circle round and makes everything with a straight side G2", () => {
        expect(cornerExponentFor(20, 20, 10)).toBe(2);
        expect(cornerExponentFor(20, 20, 999)).toBe(2);
        expect(cornerExponentFor(40, 20, 10)).toBe(CORNER_EXPONENT); // a pill
        expect(cornerExponentFor(40, 20, 4)).toBe(CORNER_EXPONENT);
    });
});

describe("g2RoundedRectPath", () => {
    it("draws one closed path inside the box, starting on the top edge", () => {
        const d = g2RoundedRectPath(2, 3, 40, 20, 6);
        expect(d.startsWith("M8.00,3.00")).toBe(true);
        expect(d.endsWith("Z")).toBe(true);
        expect(d).not.toMatch(/NaN/);
        for (const p of g2RoundedRectPoints(2, 3, 40, 20, 6)) {
            expect(p.x).toBeGreaterThanOrEqual(2 - 1e-9);
            expect(p.x).toBeLessThanOrEqual(42 + 1e-9);
            expect(p.y).toBeGreaterThanOrEqual(3 - 1e-9);
            expect(p.y).toBeLessThanOrEqual(23 + 1e-9);
        }
    });

    it("clamps the radius, so 999 is a pill", () => {
        expect(g2RoundedRectPath(0, 0, 40, 20, 999)).toBe(g2RoundedRectPath(0, 0, 40, 20, 10));
    });
});

describe("g2RoundedRectPerimeter", () => {
    it("is the circle's perimeter at n = 2 and a little longer for the G2 corner", () => {
        const circle = 2 * (40 + 20) - 8 * 6 + 2 * Math.PI * 6;
        expect(g2RoundedRectPerimeter(40, 20, 6, 2)).toBeCloseTo(circle, 1);
        expect(g2RoundedRectPerimeter(40, 20, 6)).toBeGreaterThan(circle);
    });
});
