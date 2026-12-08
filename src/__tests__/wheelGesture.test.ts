import { describe, expect, it } from "vitest";
import { createWheelGestureReader, type WheelReading } from "../utils/wheelInput";

// The shared wheel-gesture reading behind td's page boundaries and the pull home
// (src/utils/wheelInput.ts → createWheelGestureReader; docs/DECK_TOWER.md § "Scrolling: two pages").

/** [push px, ms until the next event]. */
type Step = [number, number];

/** A tiny seeded PRNG, so the jittered streams are the same on every run. */
const prng = (seed: number) => {
    let x = seed;
    return () => {
        x = (x * 9301 + 49297) % 233280;
        return x / 233280;
    };
};

/**
 * A trackpad flick the way browsers deliver it: a finger's ramp up to `peak`, then momentum
 * decaying ~7% a 16 ms frame. With `jitter`, frames vary (8/16/33 ms, a delta sized to its frame
 * — coalesced events sum) and delivery is off by up to ±6 ms: the noise that once read as a new
 * swipe and carried a fling through the top of the cards page.
 */
const flick = (dir: number, peak = 60, jitter = false, seed = 1): Step[] => {
    const rnd = prng(seed);
    const steps: Step[] = [4, 10, 22, 40, peak].map((v) => [dir * v, 16]);
    let v = peak;
    while (v > 0.5) {
        const frame = jitter && rnd() < 0.3 ? (rnd() < 0.5 ? 8 : 33) : 16;
        const noise = jitter ? Math.round((rnd() - 0.5) * 12) : 0;
        steps[steps.length - 1][1] = Math.max(1, frame + noise);
        steps.push([dir * Math.max(1, Math.round((v * frame) / 16)), 16]);
        v *= Math.pow(0.93, frame / 16);
    }
    return steps;
};

/** Feed `steps` to one reader from `t0`; returns each reading and the time after the last. */
const feed = (reader = createWheelGestureReader(), steps: Step[], t0 = 1000) => {
    let t = t0;
    const readings: (WheelReading | null)[] = [];
    for (const [push, wait] of steps) {
        readings.push(reader.read(push, t));
        t += wait;
    }
    return { reader, readings, t };
};

const gestureStarts = (readings: (WheelReading | null)[]) =>
    readings.flatMap((r, i) => (r?.newGesture ? [i] : []));

describe("createWheelGestureReader", () => {
    it("reads a smooth flick as ONE gesture that turns into momentum", () => {
        const { readings } = feed(undefined, flick(1));
        expect(gestureStarts(readings)).toEqual([0]);
        expect(readings.some((r) => r?.momentum)).toBe(true);
        expect(readings[readings.length - 1]?.momentum).toBe(true);
    });

    it("never reads a jittered flick's momentum as a new swipe", () => {
        for (let seed = 1; seed <= 36; seed++) {
            for (const peak of [40, 60, 90]) {
                const { readings } = feed(undefined, flick(1, peak, true, seed));
                expect(gestureStarts(readings), `seed ${seed}, peak ${peak}`).toEqual([0]);
            }
        }
    });

    it("reads a finger back on the trackpad during the momentum tail as a new gesture", () => {
        const tail = flick(1, 60).slice(0, -8); // momentum still streaming, ~3 px a frame
        const { reader, t } = feed(undefined, tail);
        const { readings } = feed(reader, flick(1, 60).slice(0, 5), t);
        expect(gestureStarts(readings).length).toBe(1);
    });

    it("starts a new gesture on a quiet gap", () => {
        const { reader, t } = feed(undefined, flick(1));
        const { readings } = feed(reader, [[5, 16]], t + 300);
        expect(readings[0]?.newGesture).toBe(true);
        expect(readings[0]?.momentum).toBe(false);
    });

    it("starts a new gesture on a change of direction, with no gap", () => {
        const { reader, t } = feed(undefined, flick(1).slice(0, 12));
        const { readings } = feed(reader, flick(-1).slice(0, 3), t);
        expect(gestureStarts(readings)).toEqual([0]);
        expect(readings[0]?.sign).toBe(-1);
    });

    it("returns null for a zero push, which still counts as activity for the gap", () => {
        const reader = createWheelGestureReader();
        expect(reader.read(10, 0)?.newGesture).toBe(true);
        expect(reader.read(0, 200)).toBeNull();
        // 200 ms after the zero push, 400 ms after the last real one: no gap.
        expect(reader.read(10, 400)?.newGesture).toBe(false);
    });
});
