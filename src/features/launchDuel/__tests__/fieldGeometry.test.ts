import { describe, expect, it } from "vitest";
import type { LaunchWordView } from "../../../../server/contracts/launchDuel";
import { stagePosition, wordAt } from "../fieldGeometry";
import { PARTITION_Y, STAGE_WIDTH } from "../launchStyles";

/** Launch's stage mapping and drop target (docs/LAUNCH_GAME.md § 8). */
const word = (over: Partial<LaunchWordView> = {}): LaunchWordView => ({
    id: 1, text: "水果", side: "mine", x: 100, y: 200, tilt: 0, font: 36, motion: null, ...over,
});

describe("stagePosition", () => {
    it("puts my side below the partition and turns the enemy's by 180°", () => {
        expect(stagePosition(word(), 0)).toEqual({ x: 100, y: PARTITION_Y + 200 });
        expect(stagePosition(word({ side: "theirs" }), 0)).toEqual({ x: STAGE_WIDTH - 100, y: PARTITION_Y - 200 });
    });

    it("a launch starts exactly where the word sat on the other side", () => {
        const launched = word({
            side: "theirs", x: 50, y: 250,
            motion: { kind: "fly", points: [{ x: STAGE_WIDTH - 100, y: -200, t: 0 }, { x: 50, y: 250, t: 1000 }] },
        });
        expect(stagePosition(launched, 0)).toEqual(stagePosition(word(), 0));
        expect(stagePosition(launched, 5000)).toEqual({ x: STAGE_WIDTH - 50, y: PARTITION_Y - 250 });
    });
});

describe("wordAt", () => {
    const at = (x: number, y: number) => ({ x, y: PARTITION_Y + y });

    it("finds the nearest word of mine, and only once it has stopped moving", () => {
        const near = word({ id: 2, x: 100, y: 240 });
        expect(wordAt([word(), near], at(100, 225), 0)?.id).toBe(2);
        expect(wordAt([word()], at(300, 200), 0)).toBeNull();
        expect(wordAt([word({ side: "theirs" })], at(100, 200), 0)).toBeNull();
        const falling = word({ motion: { kind: "fall", fromY: 100, start: 0, end: 500 } });
        expect(wordAt([falling], at(100, 200), 400)).toBeNull();
        expect(wordAt([falling], at(100, 200), 500)?.id).toBe(1);
    });

    it("follows the word's tilt", () => {
        const upright = word({ text: "马马虎虎", tilt: 90 });
        expect(wordAt([upright], at(100, 265), 0)?.id).toBe(1);
        expect(wordAt([upright], at(165, 200), 0)).toBeNull();
    });
});
