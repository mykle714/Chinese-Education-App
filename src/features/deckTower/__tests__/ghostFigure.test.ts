import { describe, expect, it } from "vitest";
import { makeProjector } from "../iso";
import { HEAD_CENTRE, HEAD_RADIUS, REST_POSE } from "../iso/pawnFigure";
import { GHOST_HOVER, ghostFigure } from "../iso/ghostFigure";

// docs/ISO_ART_FRAMEWORK.md § "IsoPawn" → "Ghost": the sheet ghost (iso/ghostFigure.ts).
const UNIT = 20;

/** Every quad of the ghost's path as its four screen points. */
const quads = (d: string) =>
    d
        .split("M")
        .filter(Boolean)
        .map((q) => (q.match(/-?\d+(\.\d+)?/g) ?? []).map(Number))
        .map((n) => [0, 2, 4, 6].map((i) => ({ x: n[i], y: n[i + 1] })));

/** Twice a quad's signed screen area (> 0: clockwise, screen y down). */
const area = (q: { x: number; y: number }[]) =>
    q.reduce((sum, p, i) => {
        const r = q[(i + 1) % q.length];
        return sum + (p.x * r.y - r.x * p.y);
    }, 0);

describe("ghostFigure", () => {
    it("puts the hovering head's centre exactly where the pawn's head centre is", () => {
        const proj = makeProjector(UNIT);
        // usePawnMotion lifts the ghost's feet by its hover; its head then lands on HEAD_CENTRE.
        const fig = ghostFigure(proj, { x: 3, y: 4, z: 1 + GHOST_HOVER }, REST_POSE);
        const head = proj.project(3, 4, 1 + HEAD_CENTRE);
        expect(fig.head.cx).toBeCloseTo(head.x, 6);
        expect(fig.head.cy).toBeCloseTo(head.y, 6);
        expect(fig.head.r).toBeCloseTo(HEAD_RADIUS * fig.headScale, 6);
    });

    it("winds every quad the same way, so the nonzero fill draws their union", () => {
        const proj = makeProjector(UNIT);
        const fig = ghostFigure(proj, { x: 0, y: 0, z: 0 }, { lean: 6, sx: 1.05, sy: 0.95 }, 1.3);
        const qs = quads(fig.bodyPath);
        expect(qs.length).toBeGreaterThan(100);
        for (const q of qs) expect(area(q)).toBeGreaterThan(0);
    });

    it("ripples the hem: a new phase moves the lowest outline points", () => {
        const proj = makeProjector(UNIT);
        const a = ghostFigure(proj, { x: 0, y: 0, z: 0 }, REST_POSE, 0);
        const b = ghostFigure(proj, { x: 0, y: 0, z: 0 }, REST_POSE, Math.PI / 5);
        expect(a.bodyPath).not.toBe(b.bodyPath);
        expect(a.head).toEqual(b.head);
    });

    it("draws the sheet at least as wide as the head under the tower's camera", () => {
        const proj = makeProjector(UNIT);
        const fig = ghostFigure(proj, { x: 0, y: 0, z: 0 }, REST_POSE);
        const xs = quads(fig.bodyPath).flat().map((p) => p.x);
        // The hem is a little wider than the head, so the sheet reads as draping from it
        // (seen from straight overhead the nearer head can cover it — that is fine).
        expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2 * fig.head.r);
    });
});
