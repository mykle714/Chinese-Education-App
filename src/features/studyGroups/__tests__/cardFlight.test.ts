import { describe, expect, it } from "vitest";
import { flightPath, layerFade } from "../cardFlight";

// docs/STUDY_GROUPS.md § 4.
const PITCH = 6;
const at = (frame: Keyframe) => {
    const [, z, x] = /translateZ\((.+?)px\) translate\((.+?)px/.exec(String(frame.transform)) ?? [];
    return { z: Number(z), x: Number(x) };
};

describe("flightPath", () => {
    const from = "translate(3px, 4px)";
    it("starts where the card was let go", () => {
        for (const direction of ["left", "right"] as const) expect(flightPath(direction, from, PITCH)[0].transform).toContain(from);
    });
    it("sends a correct card off to the right, in front", () => {
        const end = at(flightPath("right", from, PITCH).at(-1)!);
        expect(end.x).toBeGreaterThan(0);
        expect(end.z).toBeGreaterThan(0);
    });
    it("sends an incorrect card out left, then in behind the deck, ending in the second card's place", () => {
        const [, out, behind, under, end] = flightPath("left", from, PITCH).map(at);
        expect(out.x).toBeLessThan(0);
        expect(out.z).toBeGreaterThan(0);
        // It changes depth only while it is out to the side.
        expect(behind.x).toBe(out.x);
        expect(behind.z).toBeLessThan(-PITCH);
        expect(under).toEqual({ z: behind.z, x: 0 });
        expect(end).toEqual({ z: -PITCH, x: 0 });
    });
});

describe("layerFade", () => {
    it("fades the whole slab evenly, from solid to gone", () => {
        const layers = 5;
        const seen = layerFade(layers).map(({ opacity }) => 1 - (1 - Number(opacity)) ** layers);
        [1, 0.75, 0.5, 0.25, 0].forEach((wanted, i) => expect(seen[i]).toBeCloseTo(wanted));
    });
});
