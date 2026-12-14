import { describe, it, expect } from "vitest";
import { BARE_CLOCK, clearedClock, meltOnEntry, settleOnEntry, SNOW_MELTS_AFTER_MS, SNOW_SETTLES_AFTER_MS, snowKey } from "../towerSnow";

/** towerSnow.ts (docs/TOWER_SNOW.md § "The rule"). */
describe("settleOnEntry", () => {
    const now = 1_000_000_000_000;

    it("snows over a never-cleared component when it is snowing", () => {
        expect(settleOnEntry(BARE_CLOCK, { snowing: true, now }).snowy).toBe(true);
    });

    it("never snows over anything when it is not snowing", () => {
        expect(settleOnEntry(BARE_CLOCK, { snowing: false, now }).snowy).toBe(false);
    });

    it("needs 6 h since the last clear", () => {
        const justUnder = clearedClock(now - SNOW_SETTLES_AFTER_MS + 1);
        const exactly = clearedClock(now - SNOW_SETTLES_AFTER_MS);
        expect(settleOnEntry(justUnder, { snowing: true, now }).snowy).toBe(false);
        expect(settleOnEntry(exactly, { snowing: true, now }).snowy).toBe(true);
    });

    it("keeps a snowy component snowy once the snow has stopped", () => {
        const snowy = { lastClearedAt: now - 10, snowy: true };
        expect(settleOnEntry(snowy, { snowing: false, now })).toEqual(snowy);
    });

    it("shows a tower above the clouds bare, without counting it as a clear", () => {
        const snowy = { lastClearedAt: 5, snowy: true };
        expect(settleOnEntry(snowy, { snowing: true, now, aboveClouds: true })).toEqual({ lastClearedAt: 5, snowy: false });
        expect(settleOnEntry(BARE_CLOCK, { snowing: true, now, aboveClouds: true }).snowy).toBe(false);
    });
});

describe("meltOnEntry", () => {
    const now = 1_000_000_000_000;

    it("stamps when the snow settled", () => {
        expect(settleOnEntry(BARE_CLOCK, { snowing: true, now }).snowyAt).toBe(now);
    });

    it("melts floor snow that has lain 6 h when it is not snowing", () => {
        const lain = { lastClearedAt: null, snowy: true, snowyAt: now - SNOW_MELTS_AFTER_MS };
        expect(meltOnEntry(lain, { snowing: false, now })).toEqual(clearedClock(now));
    });

    it("keeps younger snow, and any snow while it is still snowing", () => {
        const young = { lastClearedAt: null, snowy: true, snowyAt: now - SNOW_MELTS_AFTER_MS + 1 };
        const old = { lastClearedAt: null, snowy: true, snowyAt: 0 };
        expect(meltOnEntry(young, { snowing: false, now })).toBe(young);
        expect(meltOnEntry(old, { snowing: true, now })).toBe(old);
    });

    it("melts snow stored without a settle stamp (before 2026-12-13)", () => {
        const legacy = { lastClearedAt: 5, snowy: true };
        expect(meltOnEntry(legacy, { snowing: false, now })).toEqual(clearedClock(now));
    });

    it("leaves a bare clock alone", () => {
        expect(meltOnEntry(BARE_CLOCK, { snowing: false, now })).toBe(BARE_CLOCK);
    });
});

describe("clearedClock / snowKey", () => {
    it("records the clear and leaves the component bare", () => {
        expect(clearedClock(42)).toEqual({ lastClearedAt: 42, snowy: false });
    });
    it("keys per world and component", () => {
        expect(snowKey("writing", "notebook")).toBe("writing:notebook");
    });
});
