import { describe, expect, it } from "vitest";
import { COLORS } from "../../../theme/colors";
import { SOFT_WALL_PX, softSide } from "../../../theme/softStock";
import { CURRENT_SHAPES, SOFT_PLATFORM_FILLET, SOFT_SHAPES } from "../softShapes";
import { filletedPrism, makeProjector, prism } from "../../deckTower/iso";
import { PLATFORM_THICKNESS } from "../../deckTower/towerPlatforms";

/** The rounded top edge (iso/geometry.ts → `filletedPrism`) the soft-shape test page draws. */
describe("soft shapes", () => {
    const proj = makeProjector(20);

    it("rounds a solid's top without growing it, turning from the wall to the top", () => {
        const sharp = prism(proj, SOFT_SHAPES.platform, -PLATFORM_THICKNESS, 0);
        const soft = filletedPrism(proj, SOFT_SHAPES.platform, -PLATFORM_THICKNESS, 0, SOFT_PLATFORM_FILLET);
        const turns = soft.fillet?.slices.map((s) => s.turn) ?? [];
        expect(turns).toHaveLength(SOFT_PLATFORM_FILLET.steps);
        expect([...turns].sort((a, b) => a - b)).toEqual(turns);
        expect(soft.bounds.minY).toBeGreaterThanOrEqual(sharp.bounds.minY);
        expect(soft.bounds.maxY).toBeCloseTo(sharp.bounds.maxY, 6);
        expect(soft.bounds.maxX).toBeCloseTo(sharp.bounds.maxX, 6);
        const axis = soft.fillet?.lightAxis;
        expect(axis && axis.y1 < axis.y2).toBe(true);
    });

    it("never rounds a thin solid below its own base", () => {
        const soft = filletedPrism(proj, SOFT_SHAPES.card, 0, 0.05, { run: 0.2, drop: 1, steps: 3 });
        expect(soft.bounds.maxY).toBeCloseTo(prism(proj, SOFT_SHAPES.card, 0, 0.05).bounds.maxY, 6);
    });

    it.each(["regular", "large"] as const)("curves a %s mini card's side outward in even steps to its thickness", (size) => {
        const wall = SOFT_WALL_PX[size];
        // A slice shows as far as its offset less its shrink.
        const shown = softSide(COLORS.cardWall, wall, wall).map((shadow) => {
            const [offset, , , spread] = shadow.split(" ").map(parseFloat);
            return offset + spread;
        });
        shown.forEach((reach, i) => expect(reach).toBeCloseTo((wall * (i + 1)) / shown.length, 2));
    });

    it("leaves the current look without a fillet", () => {
        expect(CURRENT_SHAPES.platformFillet).toBeUndefined();
        expect(CURRENT_SHAPES.cardShape).toBeUndefined();
        expect(prism(proj, CURRENT_SHAPES.platform, -1, 0).fillet).toBeUndefined();
    });
});
