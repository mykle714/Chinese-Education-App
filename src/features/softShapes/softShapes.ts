import type { EdgeFillet, IsoCardShape, WorldRect } from "../deckTower/iso";
import { TOWER_LAYOUT } from "../deckTower/towerPlatforms";
import { SOFT_CARD_CORNER_RATIO } from "../../theme/softStock";

/**
 * softShapes — the numbers of the SOFT-SHAPE EXPERIMENT (docs/SOFT_SHAPES.md): td and its
 * cards page with much rounder corners and a wide rounded top edge. Tune them here; nothing
 * outside the `/soft-shapes` test page reads them. (The menu keys' soft numbers live in
 * TowerMenuRow `SOFT_KEY_*`; the card corner and the slab the mini cards and filter keys are cut
 * from, in theme/softStock.ts.)
 *
 * Layer: feature constants (src/features/softShapes). Pure.
 */

/** The printed panel's corner over the card's width: about concentric with the card's (today 0.05). */
export const SOFT_CARD_PANEL_RATIO = 0.104;

/** The slab's rounded top edge, world units (one unit is ~20px on a phone). */
export const SOFT_PLATFORM_FILLET: EdgeFillet = { run: 0.3, drop: 0.3, steps: 6 };

/** The three footprints the scene draws. */
export interface SceneShapes {
    platform: WorldRect;
    card: WorldRect;
    labelPlate: WorldRect;
    platformFillet?: EdgeFillet;
    cardShape?: IsoCardShape;
    /** Outline every solid (IsoScene `outlinePx`; the thick-outline experiment, features/thickOutlines). */
    outlinePx?: number;
}

/** td as it is today. */
export const CURRENT_SHAPES: SceneShapes = {
    platform: TOWER_LAYOUT.platform,
    card: TOWER_LAYOUT.card,
    labelPlate: TOWER_LAYOUT.labelPlate,
};

/**
 * The same footprints, rounder. The platform's 1.9 is about the most td could take: its lever
 * hatch and notebook stand in the corners and would reach onto the curve past ~2.0.
 */
export const SOFT_SHAPES: SceneShapes = {
    platform: { ...TOWER_LAYOUT.platform, r: 1.9 },
    card: { ...TOWER_LAYOUT.card, r: TOWER_LAYOUT.card.w * SOFT_CARD_CORNER_RATIO },
    labelPlate: { ...TOWER_LAYOUT.labelPlate, r: 0.5 },
    platformFillet: SOFT_PLATFORM_FILLET,
    cardShape: {
        // A card is only 0.12 thick, so the curve takes nearly all of it and gets its softness
        // from `run`, which stays inside the cream rim (IsoCard `FACE_PAD`, 0.34).
        fillet: { run: 0.2, drop: 0.1, steps: 4 },
        panelRadius: TOWER_LAYOUT.card.w * SOFT_CARD_PANEL_RATIO,
    },
};
