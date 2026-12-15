import { describe, expect, it } from "vitest";
import { isGhostHour } from "../timeOfDay/ghostHour";

// src/timeOfDay/ghostHour.ts: the pawns are ghosts from 03:00 up to (not including) 05:00, local.
const at = (h: number, m = 0) => new Date(2026, 11, 14, h, m);

describe("isGhostHour", () => {
    it("is on from 03:00 through 04:59", () => {
        expect(isGhostHour(at(3, 0))).toBe(true);
        expect(isGhostHour(at(4, 59))).toBe(true);
    });
    it("is off just before and from 05:00", () => {
        expect(isGhostHour(at(2, 59))).toBe(false);
        expect(isGhostHour(at(5, 0))).toBe(false);
        expect(isGhostHour(at(15, 30))).toBe(false);
    });
});
