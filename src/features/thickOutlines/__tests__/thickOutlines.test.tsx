import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { floatingPlateSx } from "../../../theme/floatingPlate";
import { THICK_OUTLINE_PX, thickOutlineColor, thickOutlineLayers } from "../../../theme/thickOutline";
import { towerKeyShadow } from "../../../theme/towerKeycap";
import SoftTowerScene from "../../softShapes/SoftTowerScene";
import { CURRENT_SHAPES } from "../../softShapes/softShapes";
import { OUTLINED_SHAPES } from "../thickOutlineLook";

const WALL = "#A9DFFF";
/** React's generated ids and the bob's clock offset differ between renders; the drawing does not. */
const render = (shapes: typeof CURRENT_SHAPES) =>
    renderToStaticMarkup(<SoftTowerScene shapes={shapes} className="scene" />).replace(/iso-(wall|fillet|top)-\w+/g, "iso-$1").replace(/animation-delay:[^;"]+/g, "");

describe("thick outlines", () => {
    it("takes its colour from the object", () => {
        expect(thickOutlineColor(WALL)).not.toBe(thickOutlineColor("#ABF5B4"));
    });

    it("only ADDS outlines to the scene: without them it is today's, element for element", () => {
        const outlined = render(OUTLINED_SHAPES);
        const outlines = /<path class="iso-(solid|card-stack)__outline"[^>]*><\/path>/g;
        // Platform, deck plate, and one round the whole tower.
        expect(outlined.match(outlines)).toHaveLength(3);
        expect(outlined.replace(outlines, "")).toBe(render(CURRENT_SHAPES));
    });

    it("keeps a filter key's own layers on top of the outline", () => {
        const metrics = { wallPx: 5, castReachPx: 4 };
        const own = towerKeyShadow(WALL, WALL, 0, metrics, "CAST").split(", ").slice(0, -1).join(", ");
        const outlined = towerKeyShadow(WALL, WALL, 0, { ...metrics, outlined: true }, "CAST");
        expect(outlined).toBe([own, ...thickOutlineLayers(WALL, 5), `9px 9px 0 ${THICK_OUTLINE_PX}px CAST`].join(", "));
    });

    it("changes nothing on a menu key but its shadow", () => {
        const { boxShadow: today, ...rest } = floatingPlateSx({ face: WALL, nightShare: 0 });
        const { boxShadow: outlined, ...outlinedRest } = floatingPlateSx({ face: WALL, nightShare: 0, outlined: true });
        expect(outlined).not.toBe(today);
        expect({ ...outlinedRest, "&:active": null, "&.keycap--pressed": null }).toEqual({ ...rest, "&:active": null, "&.keycap--pressed": null });
    });
});
