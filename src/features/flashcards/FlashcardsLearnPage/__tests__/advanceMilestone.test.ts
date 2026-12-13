import { describe, expect, it } from "vitest";
import { advanceMilestone } from "../useCardsSeenMilestone";

// docs/DECK_TOWER.md § "Cards seen today" — the every-25 celebration's rules.
describe("advanceMilestone", () => {
    const day = "2026-12-13";

    it("only sets the baseline on the first count", () => {
        expect(advanceMilestone(null, { day, count: 30 })).toEqual({ baseline: { day, reached: 1 }, celebrate: null });
    });

    it("celebrates crossing the next multiple of 25", () => {
        const r = advanceMilestone({ day, reached: 0 }, { day, count: 25 });
        expect(r.celebrate).toBe(25);
        expect(r.baseline).toEqual({ day, reached: 1 });
    });

    it("does not celebrate below the line", () => {
        expect(advanceMilestone({ day, reached: 0 }, { day, count: 24 }).celebrate).toBeNull();
    });

    it("does not re-celebrate after an undo dips under and a re-mark crosses again", () => {
        let b = advanceMilestone({ day, reached: 0 }, { day, count: 25 }).baseline;
        b = advanceMilestone(b, { day, count: 24 }).baseline;
        expect(advanceMilestone(b, { day, count: 25 }).celebrate).toBeNull();
    });

    it("celebrates only the highest milestone when a game jumps several", () => {
        expect(advanceMilestone({ day, reached: 1 }, { day, count: 77 }).celebrate).toBe(75);
    });

    it("resets on a later streak day", () => {
        const r = advanceMilestone({ day, reached: 4 }, { day: "2026-12-14", count: 25 });
        expect(r.celebrate).toBe(25);
        expect(r.baseline).toEqual({ day: "2026-12-14", reached: 1 });
    });

    it("ignores a stale reply from an earlier day", () => {
        const baseline = { day, reached: 1 };
        expect(advanceMilestone(baseline, { day: "2026-12-12", count: 100 })).toEqual({ baseline, celebrate: null });
    });
});
