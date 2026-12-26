import { COLORS } from "../../../../theme/colors";
import { SIZE } from "../../../../theme/scale";
import { shadeHex } from "../../../../theme/shadeHex";
import { PLATE_WALL_PX, towerPlateSx, type PlateTones } from "../../../../theme/towerPlate";

/**
 * interimCardPlate — the plate buttons on the flp's INTERIM cards: the cards that sit in
 * the word stack without being words. Shared by the game break's title card
 * (GameBreakCard.tsx: Skip / Play) and results card (GameBreakResultCard.tsx: Continue), and the out-of-ready-cards card
 * (../ReadyOutCardLayer.tsx: the "End of the deck!" card's three plates, "Do another N"). They are the tower's floor-plate push button
 * (src/theme/towerPlate.ts), cut full-size for a card panel.
 *
 * Docs: docs/FLP_GAME_BREAKS.md § 5, docs/DECK_TOWER.md § "Running out of ready cards".
 */

/**
 * A button row's widest on a sideways face (the break's title card). Turned,
 * the card's long side becomes the row's, and full-width plates that long read as a bar;
 * this keeps them near their upright size.
 */
export const SIDEWAYS_ACTIONS_MAX_PX = 340;

/**
 * Hand-tuned walls for faces where `shadeHex` (HSL lightness) fails to darken. Cyan and
 * green are the cases. Cyan: HSL-darkening teaM pushes it toward neon #00FFFF, so its sides looked brighter
 * than its face; green barely darkens (L 90.5 → 84). Keyed by the face hex. Colours live in theme/colors.ts
 * (`teaWallL/R`, `grnWallL/R`). Applies to every green plate: the game break cards of a
 * green-hued game too.
 */
const WALL_OVERRIDES: Record<string, { left: string; right: string }> = {
    [COLORS.teaM]: { left: COLORS.teaWallL, right: COLORS.teaWallR },
    // Green: HSL-darkening grnM barely darkens it and goes neon (the "End of the deck!"
    // card's green plate stood out against its blue and red neighbours).
    [COLORS.grnM]: { left: COLORS.grnWallL, right: COLORS.grnWallR },
};

/** A ramp hue as slab tones: the face is its mid tier, the wall a shade down. */
export function hueTones(mid: string): PlateTones {
    const walls = WALL_OVERRIDES[mid] ?? { left: shadeHex(mid, 0.1), right: shadeHex(mid, 0.2) };
    return { top: mid, ...walls };
}

/** A full-size plate button on an interim card's panel. */
export const plateButtonSx = (tones: PlateTones) => ({
    ...towerPlateSx(tones),
    height: 46,
    borderRadius: "14px",
    fontSize: SIZE.body,
    // The wall hangs below the box; keep it clear of the panel's foot.
    marginBottom: `${PLATE_WALL_PX}px`,
});
