import { LEARNING_HUE, MASTERY_BAR_HUES } from "../../utils/categoryColors";
import { RAMP } from "../../theme/colors";

/**
 * towerDecks.ts — the Deck Tower's two decks, by name, plate label and band colour
 * (docs/DECK_TOWER.md, the `TOWER_DECKS` row).
 *
 * Layer: page constants (feature module `src/features/deckTower`). td's tower always stands
 * the Learning deck (its plate names it); Mastered is the home screen's tower
 * (home/HomeScene.tsx). Both paint the cards page's filter keys (TowerFilterKeys.tsx) and
 * the study's count card (TowerCoverCard.tsx).
 */
export type TowerDeckId = "learn-now" | "mastered";

export interface TowerDeck {
    /** The page title (the header-voice headline). */
    title: string;
    /** Printed on the floor plate. */
    label: string;
    /**
     * The floor plate's fill, the same in every world: the
     * deck's collection hue at its `mid` tier (the pale `surface` tier washes out on the sky).
     * Mastered stays the core bar's blue even in the reading / writing worlds, so the deck
     * reads as one thing wherever the learner is.
     */
    band: string;
    /**
     * The floor plate's wall shading steps (`IsoFloorLabel` `wallSteps`), when the band
     * needs deeper walls than the default `bandMaterial` 0.07 / 0.15. Learning's yellow sits
     * at full saturation, so the default HSL-lightness steps barely change its brightness
     * (#FFE04A / #FFD921 against the #FFE66E face) and the raised plate's edges vanished;
     * its walls go a step deeper (≈ #EEC500 / #B59600 at noon). Mastered's blue reads fine
     * with the default.
     */
    plateWallSteps?: PlateWallSteps;
}

/** How far (HSL lightness, `shadeHex`) a plate's left / right walls are shaded below its band. */
export interface PlateWallSteps {
    left: number;
    right: number;
}

export const TOWER_DECKS: Record<TowerDeckId, TowerDeck> = {
    "learn-now": {
        title: "Learning", label: "LEARNING", band: RAMP[LEARNING_HUE].mid,
        plateWallSteps: { left: 0.25, right: 0.36 },
    },
    // The core bar's Mastered hue (blue) — in every world, not the world's bar hue.
    mastered: { title: "Mastered", label: "MASTERED", band: RAMP[MASTERY_BAR_HUES.core].mid, },
};
