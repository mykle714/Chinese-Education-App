import { SHADOW } from "./shadows";
import { COLORS } from "./colors";
import { WEIGHT } from "./scale";
import { FONTS } from "./fonts";
import { keycapPressSx } from "./keycapPress";
import { roundedEdgeFilletDown, roundedEdgeRimLightTop } from "./roundedEdge";

/**
 * The three tones of the tower's floor plate (iso palette `bandMaterial`): its face and
 * its two walls. A plain shape here so a consumer does not import the iso kit.
 */
export interface PlateTones {
    top: string;
    left: string;
    right: string;
}

/**
 * towerPlate — the Deck Tower's floor-plate push button, redrawn in HTML for the flp's
 * page-level `More Info` button while the session runs inside the tower (FlpTowerHost; docs/DECK_TOWER.md § "Studying the tower" → "The buttons").
 *
 * The plate in the scene (IsoFloorLabel `raised`) is a thin slab in its band's three tones:
 * face on top, walls a shade or two down, a contact shadow under it. The study
 * camera looks straight down, so here the slab shows its face and ONE wall — a solid band
 * under the face — and the press is the face sliding down onto where the wall was.
 *
 * Same numbers as the scene's plate so the two read as one control:
 *   - `PLATE_WALL_PX` ≈ the scene plate's `RAISED_HEIGHT` (0.25 world units ≈ 5 px);
 *   - the press SNAPS (no transition) — the app's raised-key press, theme/keycapPress.ts.
 *     (The scene plate itself is decorative since 2026-12-13 and never presses.)
 *   - the print is the plate's: ink, bold, upper-case, tracked out.
 *
 * Pure CSS (`:active`): these are ordinary HTML buttons whose click already fires on release.
 *
 * No 1px `COLORS.border` outline (the CLAUDE.md "Buttons & cards" rule): like the scene's
 * plate, its edge is its wall and shadow.
 *
 * Layer: shared theme style — in theme/ because the games draw plates too and may not
 * import features/. `towerPlateSx` is used by styled.ts → `MoreInfoPill` (`plate`) and GameBreakCard.tsx.
 * `towerPlatePressSx` + `TOWER_PLATE_PRINT` are its two halves,
 * exported for a control that wants only one of them (none does today — the study
 * header's audio chip used both until it became bare text, 2026-10-26).
 */

/** The slab's visible wall, px — the scene plate's RAISED_HEIGHT at the tower's scale. */
export const PLATE_WALL_PX = 5;

/**
 * The Deck Tower study session's UI lettering: 975 Maru SC, the rounded face of the
 * app's Chinese text, reached through `FONTS.cjk` (useChineseFont owns which face that
 * is, and its slices cover Latin). Applied to the session's button labels and ONLY there:
 * the header title stays in the UI sans, every outlined chip (the audio chip and
 * HeaderActionChip included) takes the header title's sans from `outlinedChipSx` since
 * 2026-11-18, and plates on game surfaces keep `TOWER_PLATE_PRINT`'s. The face ships one
 * weight: anything heavier is browser-synthesised bold.
 *
 * Used by: FlashcardsLearnPage.tsx.
 * Documented in: docs/DECK_TOWER.md § "Studying the tower" → "The lettering".
 */
export const TOWER_STUDY_FONT = FONTS.cjk;


/**
 * Rest: the hairline rounded edge (theme/roundedEdge.ts, straight-lip form — a 1px top rim
 * light, a 0.5px fillet), the wall under the face, then the contact shadow. Pressed: flush,
 * no wall, no fillet, no shadow; the rim light stays.
 */
const restShadow = (tones: PlateTones) => towerPlateShadow(tones, 0);
const pressedShadow = (tones: PlateTones) => towerPlateShadow(tones, PLATE_WALL_PX);

/**
 * The plate's shadow with its face resting `sunk` px down its `PLATE_WALL_PX` wall: 0 is
 * the up plate (rim light, fillet, full wall, contact shadow), `PLATE_WALL_PX` is the plate
 * bottomed out (rim light only), and anything between is a plate LATCHED part-way down
 * (no caller latches today).
 *
 * Used by td's card view (deckTower/cardView/TowerMasteryPanel.tsx): the track keycap
 * (0 at rest, PLATE_WALL_PX pressed) and the raised mastery bar (0, no press).
 */
export function towerPlateShadow(tones: PlateTones, sunk: number): string {
    const wallPx = Math.max(0, PLATE_WALL_PX - sunk);
    if (wallPx === 0) return `${roundedEdgeRimLightTop(tones.top)}, 0 0 0 ${tones.right}`;
    return `${roundedEdgeRimLightTop(tones.top)}, ${roundedEdgeFilletDown(tones.top, tones.right)}, 0 ${wallPx}px 0 ${tones.right}, ${SHADOW.chip}`;
}

/**
 * The plate's SLAB alone — fill, wall, contact shadow and the push-down — with none of
 * its print. For a control that keeps its own type but should press like a plate: the
 * study header's audio chip (TowerStudyHeader), which keeps its own grey-tone ink and
 * takes the print separately (`TOWER_PLATE_PRINT`).
 *
 * `baseTransform` is whatever the control already positions itself with (MoreInfoPill
 * is centred by `translateX(-50%)`), so the press composes with it.
 */
export function towerPlatePressSx(tones: PlateTones, baseTransform = "") {
    // The app's raised-key press: snaps down onto the wall and back up (keycapPress.ts).
    const press = keycapPressSx({
        restShadow: restShadow(tones),
        pressedShadow: pressedShadow(tones),
        pressedY: PLATE_WALL_PX,
        baseTransform,
    });
    return {
        backgroundColor: tones.top,
        border: "none",
        ...press,
        // Only `opacity` animates — MoreInfoPill's ghost-until-flipped fade. The press snaps.
        transition: "opacity 0.35s ease",
        "&:active": {
            ...press["&:active"],
            // Belt and braces: an animation would own `transform` and hide the press.
            // (MoreInfoPill's hint pulse is already off for plate pills — styled.ts.)
            animation: "none",
        },
    } as const;
}

/**
 * The plate's print — ink-set in the UI sans, bold, upper-case, tracked out. Its own
 * fragment so a control that takes only the slab (`towerPlatePressSx`) can still set its
 * type to match the plates. Also the lettering of the card face's sense picker sheet (its
 * reading bands — features/flashcards/card/SensePicker.tsx →
 * `SHEET_PRINT_SX`; docs/DEFINITION_CLUSTERS.md sense-picker row).
 */
export const TOWER_PLATE_PRINT = {
    fontFamily: FONTS.sans,
    fontWeight: WEIGHT.bold,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
} as const;

/**
 * The plate's full skin — the slab plus the plate's print — as an sx fragment, layered
 * OVER a pill's own sx (MoreInfoPill's base).
 */
export function towerPlateSx(tones: PlateTones, baseTransform = "") {
    return {
        ...towerPlatePressSx(tones, baseTransform),
        ...TOWER_PLATE_PRINT,
        color: COLORS.onSurface,
    } as const;
}
