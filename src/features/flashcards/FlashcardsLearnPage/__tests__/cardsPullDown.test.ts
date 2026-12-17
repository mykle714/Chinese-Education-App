import { describe, expect, it } from "vitest";
import { judgePull, pullCompletes } from "../useCardsPullDown";

// docs/FLP_CARD_GESTURES.md § "Pulling the cards down".
describe("judgePull", () => {
    it("waits until the press has left the tap slop", () => {
        expect(judgePull(0, 9)).toBe("undecided");
    });
    it("takes a steep press in its own direction", () => {
        expect(judgePull(0, 12)).toBe("pull");
        expect(judgePull(-5, 12)).toBe("pull");
    });
    it("leaves sideways, diagonal and opposite presses to the card", () => {
        expect(judgePull(12, 0)).toBe("not-a-pull");
        expect(judgePull(10, 10)).toBe("not-a-pull");
        expect(judgePull(0, -12)).toBe("not-a-pull");
    });
});

describe("pullCompletes", () => {
    it("completes on distance or on a flick", () => {
        expect(pullCompletes(90, 0)).toBe(true);
        expect(pullCompletes(30, 0.8)).toBe(true);
    });
    it("snaps back when short and slow, or when let go heading back", () => {
        expect(pullCompletes(60, 0.1)).toBe(false);
        expect(pullCompletes(15, 2)).toBe(false);
        expect(pullCompletes(150, -0.8)).toBe(false);
    });
});
