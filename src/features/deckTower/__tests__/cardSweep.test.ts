import { describe, expect, it } from "vitest";
import { FACE_WINDOW, launchFaceRanks, launchedAt, planCardLaunch, planCardSweep, sweepFaceRanks, sweptLandedAt, sweptShowingAt } from "../iso";
import { FLY_MS, FLY_STAGGER_MS, SLIDE_MS } from "../iso/cardSweep";
import { wrapGloss } from "../iso/wrapGloss";

/** A seeded PRNG (mulberry32), so each case is reproducible. */
function seeded(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("planCardSweep (docs/ISO_ART_FRAMEWORK.md § IsoCardSweep)", () => {
    it("sweeps exactly the cards asked for and keeps the rest as runs, never the lid", () => {
        for (const seed of [1, 2, 3, 4]) {
            const plan = planCardSweep(120, 90, seeded(seed));
            expect(plan.swept).toHaveLength(90);
            expect(plan.collapse.remaining).toBe(30);
            expect(plan.collapse.ghosts).toHaveLength(0);
            expect(plan.collapse.runs.reduce((n, r) => n + r.count, 0)).toBe(30);
            expect(plan.swept.some((c) => c.index === 119)).toBe(false);
            expect(plan.collapse.runs.at(-1)?.hasLid).toBe(true);
        }
    });

    it("flies every card, top down, one stagger apart, with no cap", () => {
        const plan = planCardSweep(400, 370, seeded(9));
        const indices = plan.swept.map((c) => c.index);
        expect(indices).toEqual([...indices].sort((a, b) => b - a));
        for (let i = 1; i < plan.swept.length; i++) expect(plan.swept[i].flyDelayMs - plan.swept[i - 1].flyDelayMs).toBe(FLY_STAGGER_MS);
        expect(plan.landingsMs).toHaveLength(370);
        expect(plan.durationMs).toBeGreaterThanOrEqual(plan.landingsMs[369]);
    });

    it("starts every flight after every slide has finished, as the runs start to fall", () => {
        const plan = planCardSweep(80, 50, seeded(5));
        const lastSlideEnd = Math.max(...plan.swept.map((c) => c.slideDelayMs + SLIDE_MS));
        expect(plan.swept[0].flyDelayMs).toBe(plan.collapse.fallStartMs);
        expect(plan.collapse.fallStartMs).toBeGreaterThan(lastSlideEnd);
    });

    it("counts the figure down over the slides and the landings up over the flights", () => {
        const plan = planCardSweep(60, 30, seeded(11));
        expect(sweptShowingAt(plan, 0)).toBe(60);
        expect(sweptShowingAt(plan, plan.collapse.fallStartMs)).toBe(30);
        expect(sweptLandedAt(plan, plan.collapse.fallStartMs + FLY_MS - 1)).toBe(0);
        expect(sweptLandedAt(plan, plan.collapse.fallStartMs + FLY_MS)).toBe(1);
        expect(sweptLandedAt(plan, plan.durationMs)).toBe(30);
    });

    it("lifts the floor shadow with the bottom card only when it is swept", () => {
        const plan = planCardSweep(12, 11, seeded(3));
        // 11 of 12 with the lid kept: the bottom card is always among them.
        expect(plan.collapse.floorLeave).not.toBeNull();
        expect(planCardSweep(10, 0).collapse.floorLeave).toBeNull();
    });

    it("plays nothing for an empty sweep", () => {
        const plan = planCardSweep(10, 0);
        expect(plan.swept).toHaveLength(0);
        expect(plan.durationMs).toBe(0);
    });
});

describe("planCardLaunch (docs/ISO_ART_FRAMEWORK.md § IsoCardLaunch)", () => {
    it("launches every card, one stagger apart from the start, with no cap", () => {
        const plan = planCardLaunch(500, 40, seeded(2));
        expect(plan.launchesMs).toHaveLength(500);
        expect(plan.launchesMs[0]).toBe(0);
        for (let i = 1; i < 500; i++) expect(plan.launchesMs[i] - plan.launchesMs[i - 1]).toBe(FLY_STAGGER_MS);
        expect(plan.durationMs).toBeGreaterThanOrEqual(plan.launchesMs[499] + FLY_MS);
        expect(plan.skyZ).toBe(40);
    });

    it("counts departures (each one a lever flinch)", () => {
        const plan = planCardLaunch(10, 20, seeded(4));
        expect(launchedAt(plan, 0)).toBe(1);
        expect(launchedAt(plan, FLY_STAGGER_MS - 1)).toBe(1);
        expect(launchedAt(plan, plan.durationMs)).toBe(10);
    });

    it("plays nothing for no cards", () => {
        expect(planCardLaunch(0, 20).durationMs).toBe(0);
    });
});

describe("face windows (cards in flight print their face)", () => {
    it("a sweep's window covers every card in the air, and moves on as cards land", () => {
        const plan = planCardSweep(400, 300, () => 0.5);
        // Sample the plan: at every moment, every card in flight is inside the window.
        for (let ms = 0; ms <= plan.durationMs; ms += 17) {
            const window = sweepFaceRanks(sweptLandedAt(plan, ms));
            plan.swept.forEach((card, rank) => {
                const flying = ms >= card.flyDelayMs && ms < card.flyDelayMs + FLY_MS;
                if (flying) expect(rank >= window.from && rank < window.to).toBe(true);
            });
            expect(window.to - window.from).toBe(FACE_WINDOW);
        }
    });

    it("a launch's window covers every card in the air", () => {
        const plan = planCardLaunch(300, 40, () => 0.5);
        for (let ms = 0; ms <= plan.durationMs; ms += 17) {
            const window = launchFaceRanks(launchedAt(plan, ms));
            plan.launchesMs.forEach((at, rank) => {
                const flying = ms >= at && ms < at + FLY_MS;
                if (flying) expect(rank >= window.from && rank < window.to).toBe(true);
            });
            expect(window.to - window.from).toBeLessThanOrEqual(FACE_WINDOW);
        }
    });
});

describe("wrapGloss", () => {
    it("keeps a short gloss on one line", () => {
        expect(wrapGloss("spring breeze")).toEqual(["spring breeze"]);
    });
    it("wraps onto a second line, and ends a gloss that does not fit with an ellipsis", () => {
        expect(wrapGloss("to relay a message down the line of command", 17, 2)).toEqual(["to relay a", "message down the…"]);
    });
    it("cuts a single over-long word", () => {
        expect(wrapGloss("internationalisation", 10, 2)).toEqual(["internati…"]);
    });
});
