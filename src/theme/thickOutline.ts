import { shadeHex } from "./shadeHex";

/**
 * thickOutline — the THICK-OUTLINE EXPERIMENT (docs/THICK_OUTLINES.md): today's assets, unchanged,
 * with a thick line round each one's silhouette in a deeper shade of its OWN colour. The line is
 * always painted BEHIND the object, so it never covers any of it. Tune the weight and depth here.
 * Only the `/thick-outlines` test page turns it on.
 *
 * Used by: floatingPlate.ts, towerKeycap.ts (`outlined`), deckTower/iso (IsoScene `outlinePx`),
 * features/thickOutlines (the mini cards' stock). Layer: shared theme recipe (src/theme). Pure.
 */

/** The line's width outside the object, px. */
export const THICK_OUTLINE_PX = 3;
/** How much darker than the object's wall the line is (HSL lightness, shadeHex.ts). */
const OUTLINE_SHADE = 0.28;

/** An object's outline colour, from its wall: a blue key's is deep blue, a cream card's is tan. */
export const thickOutlineColor = (wall: string) => shadeHex(wall, OUTLINE_SHADE);

/**
 * The outline as `box-shadow` layers: list them AFTER the object's own wall and before its cast
 * shadow. The wall is the face stepped along (1, 1), so the line is the same steps, spread: an
 * even band round face and wall together (as miniCardStock.ts → `cardStockSelectedShadow`).
 */
export const thickOutlineLayers = (wall: string, wallPx: number): string[] =>
    Array.from({ length: wallPx + 1 }, (_, k) => `${k}px ${k}px 0 ${THICK_OUTLINE_PX}px ${thickOutlineColor(wall)}`);
