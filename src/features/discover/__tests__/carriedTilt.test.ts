import { describe, expect, it } from "vitest";
import { makeProjector } from "../../deckTower/iso/geometry";
import { MIN_TILT_TRAVEL, carriedProjector, carriedRaise, carriedTiltAt } from "../carriedTilt";

describe("carriedTiltAt", () => {
    it("runs 0 → 1 up the screen, clamps, and depends on position only (so it reverses)", () => {
        expect(carriedTiltAt(300, 300, 200)).toBe(0);
        expect(carriedTiltAt(340, 300, 200)).toBe(0);
        expect(carriedTiltAt(250, 300, 200)).toBe(0.5);
        expect(carriedTiltAt(200, 300, 200)).toBe(1);
        expect(carriedTiltAt(50, 300, 200)).toBe(1);
    });
    it("never turns in less than MIN_TILT_TRAVEL", () => {
        expect(carriedTiltAt(300 - MIN_TILT_TRAVEL / 2, 300, 295)).toBe(0.5);
        expect(carriedTiltAt(300 - MIN_TILT_TRAVEL, 300, 320)).toBe(1);
    });
});

describe("carriedRaise", () => {
    it("keeps the card's bottom edge the clearance above the pointer, flat and iso", () => {
        expect(carriedRaise(0, 132, 80, 24) - 132 / 2).toBe(24);
        expect(carriedRaise(1, 132, 80, 24) - 80 / 2).toBe(24);
    });
});

describe("carriedProjector", () => {
    const target = { x: 2.2, y: 3, z: 0.34 };
    it("is the upright flat card at tilt 0", () => {
        const p = carriedProjector(0, 9.1, 20, target).project(target.x + 1, target.y + 2, 0);
        expect(p.x).toBeCloseTo(20);
        expect(p.y).toBeCloseTo(40);
    });
    it("is the bins' fixed iso view at tilt 1", () => {
        const iso = makeProjector(9.1);
        const at = iso.project(target.x, target.y, target.z);
        const want = iso.project(4.4, 0, 0);
        const got = carriedProjector(1, 9.1, 20, target).project(4.4, 0, 0);
        expect(got.x).toBeCloseTo(want.x - at.x);
        expect(got.y).toBeCloseTo(want.y - at.y);
    });
});
