import { COLORS } from "./colors";
import { softEdge } from "./roundedEdge";
import { shadowInk } from "./shadows";
import { shadeHex } from "./shadeHex";
import { THICK_OUTLINE_PX, thickOutlineLayers } from "./thickOutline";
import { KEYCAP_POP_TRANSITION, keycapPressSx } from "./keycapPress";

/** The release's springy curve: the tower plate's pop (keycapPress.ts → KEYCAP_POP_TRANSITION), minus its duration. */
const POP_EASING = KEYCAP_POP_TRANSITION.slice(KEYCAP_POP_TRANSITION.indexOf(" ") + 1);

/**
 * floatingPlate.ts — the FLOATING PLATE button skin: a thin plate hovering over a scene
 * ground (the tower's sky), with its shadow detached below it. First drawn for td's menu row
 * (features/deckTower/TowerMenuRow.tsx, owner 2026-12-08); shared since 2026-12-10 with the
 * Community page's keys (features/community/CommunityPlateKey.tsx), which stand on the same sky.
 *
 *   face      the caller's colour (td: the item hue's `mid` tier), with the app's 1px
 *             `COLORS.border` outline drawn as an INSET ring so it never changes the box
 *             (CLAUDE.md § Buttons & cards).
 *   wall      `WALL_PX` thin, DIAGONAL, down-right — the face's outline stepped 1px at a time
 *             along the tower's (1, 1) — in the face shaded down by `WALL_SHADE` (the darker
 *             wall of the tower's band plates, deckTower/iso/palette.ts → `bandMaterial`).
 *   shadow    a hard, unblurred ink copy of the footprint `castGapPx` past the wall, so the
 *             ground shows between plate and shadow: the plate FLOATS.
 *   press     the app's snap press (keycapPress.ts): the whole plate (face + wall, its
 *             thickness never squashes) slides `pressTravelPx` down the diagonal toward its
 *             shadow, which stays put on the ground. Not all the way: a sliver still shows.
 *   no latch  a plate always springs back up after a press, even on a toggle that is ON:
 *             the face's hue carries the state (owner 2026-12-10 — Community's vote and Add
 *             keys briefly rested sunk when on).
 *
 * ONE-SIDED (`walls: "down"`, owner 2026-12-13): the wall, the cast shadow and the press all
 * go STRAIGHT DOWN instead of down the (1, 1) diagonal — the plate seen from a camera
 * looking straight down at it, as in the flp's study view (the tower floor plate's own
 * one-wall rule, towerPlate.ts). The default stays the diagonal (`walls: "diagonal"`).
 *
 * No hairline rounded edge (roundedEdge.ts): its rim light read as a second outline on the
 * face (owner, 2026-12-08 — an exception to designGuidelines.md § "The rounded edge"). A
 * caller may instead ask for the wide, blurred SOFT EDGE (`softEdgePx`; the `/soft-shapes` test page).
 *
 * AT NIGHT THE SHADOW DARKENS: ink at the day alpha has no contrast on the near-navy night
 * sky, so its alpha rises from `CAST_ALPHA_DAY` to `CAST_ALPHA_NIGHT` with `nightShare`
 * (0 day → 1 night — deckTower/timeOfDay.ts → `TowerLight.nightShare`). A plate standing on
 * paper rather than sky passes 0.
 *
 * Layer: shared theme recipe (src/theme). Pure; no React.
 * Depended on by: features/deckTower/TowerMenuRow.tsx (`floatingPlateSx`, the snap press),
 * features/community/CommunityPlateKey.tsx (`floatingPlateSquishParts` + `playFloatingPlateSquish`),
 * features/deckTower/home/HomeButtons.tsx (the home screen's Dictionary key; `floatingPlateSx`),
 * components/FloatingCornerPlate.tsx (both skins: diagonal on td's cards page, one-sided `walls: "down"` in the flp and td's card view),
 * components/HeaderAvatarButton.tsx (td's header avatar, on the blue MID face).
 * Docs: docs/DECK_TOWER.md § "The menu row", docs/COMMUNITY_PAGE.md § Look,
 * docs/HOME_SCREEN.md § "The buttons".
 */

/** The plate's thickness: its diagonal wall down-right of the face, px (owner, 2026-12-08: "a very small thickness"). */
export const FLOATING_PLATE_WALL_PX = 1;
/** The wall's colour: the face shaded down this much (HSL lightness, shadeHex.ts → `shadeHex`). */
const WALL_SHADE = 0.15;
/** td's menu keys: the ground between the wall and the cast shadow, on both axes, px — how high it floats. */
export const FLOATING_PLATE_CAST_GAP_PX = 5;
/** td's menu keys: how far a held plate travels down the diagonal, px (toward its shadow, leaving a sliver). */
export const FLOATING_PLATE_PRESS_TRAVEL_PX = 3;
/** The cast shadow's ink alpha by day: the recess shadows' alpha (shadows.ts → `shadowInk`). */
const CAST_ALPHA_DAY = 0.22;
/** …and at full night, so it still reads on the navy sky. */
const CAST_ALPHA_NIGHT = 0.55;

export interface FloatingPlateOptions {
    /** The plate's face colour. */
    face: string;
    /** Night's share of the light, 0 (day / on paper) → 1 (night): darkens the cast shadow. */
    nightShare: number;
    /** Ground showing between wall and shadow, px (default td's `FLOATING_PLATE_CAST_GAP_PX`). Smaller plates float lower. */
    castGapPx?: number;
    /** How far a press sinks the plate, px (default `FLOATING_PLATE_PRESS_TRAVEL_PX`). Keep it under `castGapPx`. */
    pressTravelPx?: number;
    /** Which sides show the wall (and where the shadow falls and the press travels): the (1, 1) diagonal (default) or straight down only. */
    walls?: FloatingPlateWalls;
    /** The wall's colour (default: the face shaded down by `WALL_SHADE`). For a hue with its own wall token (`gld` → `gldFrame`). */
    wall?: string;
    /** Roll the face over into its wall across this many px (roundedEdge.ts → `softEdge`). Default: a flat face. */
    softEdgePx?: number;
    /** Add a thick outline behind the plate (thickOutline.ts; the `/thick-outlines` test page). Default false. Diagonal plates only. */
    outlined?: boolean;
}

/** A floating plate's wall sides: "diagonal" = right AND bottom (the default); "down" = bottom only (ONE-SIDED). */
export type FloatingPlateWalls = "diagonal" | "down";

/** How far the cast shadow reaches past the face, on both axes, px — the room a host leaves for it. */
export const plateCastPx = (castGapPx: number = FLOATING_PLATE_CAST_GAP_PX) => FLOATING_PLATE_WALL_PX + castGapPx;

/** A shadow offset of `px` along the walls' direction: (px, px) on the diagonal, (0, px) straight down. */
const along = (walls: FloatingPlateWalls, px: number) => `${walls === "down" ? 0 : px}px ${px}px`;

/** The face's own shadow layers: the inset outline ring, then the wall (one step per px). */
const plateFaceShadow = (wall: string, walls: FloatingPlateWalls = "diagonal") => [
    `inset 0 0 0 1px ${COLORS.border}`,
    ...Array.from({ length: FLOATING_PLATE_WALL_PX }, (_, i) => `${along(walls, i + 1)} 0 ${wall}`),
];

/** The cast shadow's ink: day alpha → night alpha with `nightShare`. */
const castInkFor = (nightShare: number) => shadowInk(CAST_ALPHA_DAY + (CAST_ALPHA_NIGHT - CAST_ALPHA_DAY) * nightShare);

/**
 * The plate's box-shadow with it `sunk` px down the diagonal: the outline ring, then the wall
 * (one step per px — it travels with the face, so it never shrinks), then the cast shadow,
 * whose offset shrinks by `sunk` so it stays put on the ground.
 */
function plateShadow(wall: string, castPx: number, sunk: number, nightShare: number, walls: FloatingPlateWalls, edge: string[], outlined: boolean): string {
    const cast = castPx - sunk;
    // `edge` is inset and the wall outset, so they never overlap; the outline ring stays on top.
    return [...plateFaceShadow(wall, walls), ...edge, ...(outlined ? thickOutlineLayers(wall, FLOATING_PLATE_WALL_PX) : []), `${along(walls, cast)} 0 ${outlined ? THICK_OUTLINE_PX : 0}px ${castInkFor(nightShare)}`].join(", ");
}

/**
 * THE SQUISH (owner 2026-12-10: "a single squish towards the middle and release"). A squishing
 * plate has no press and never moves toward or away from its shadow: a tap squeezes the WHOLE
 * plate — face, wall and cast shadow together, so the float height is constant — from its
 * ends, so it gets SHORTER and TALLER at once (owner: "the length should shrink and the height
 * should grow"), then releases it back to its shape on the tower's springy pop curve (a hint
 * of overshoot as it lets go). Once (the same day) it shrank evenly instead. Earlier the same day it was a "boing" (a dip toward the
 * shadow after the focus lever — still read as a press), then a multi-swing jelly jiggle
 * (too wobbly).
 *
 * A squishing plate is drawn in two parts — `floatingPlateSquishParts`: the FACE (fill,
 * outline ring, wall) and its CAST SHADOW as a separate element behind it, offset by `castPx` —
 * so the host can lay out content on the face alone. The host calls `playFloatingPlateSquish`
 * on the element holding both, from its tap handler.
 *
 * Used by: features/community/CommunityPlateKey.tsx, and (the motion only — `playFloatingPlateSquish`
 * on a BentoTile, not the plate parts) features/follows/FollowActionTiles.tsx. td's menu row keeps the snap press
 * (`floatingPlateSx`).
 */
export const FLOATING_PLATE_SQUISH_MS = 300;
/** The squeezed shape: width × this, height × SQUISH_SCALE_Y. A squeeze, so one shrinks as the other grows. */
const SQUISH_SCALE_X = 0.6;
const SQUISH_SCALE_Y = 1.4;
/** The share of the motion spent squishing in; the rest is the release. */
const SQUISH_IN_SHARE = 0.35;

/** A squishing plate's two parts (see THE SQUISH): the face's sx, and its cast shadow's. */
export function floatingPlateSquishParts({
    face,
    nightShare,
    castGapPx = FLOATING_PLATE_CAST_GAP_PX,
}: Omit<FloatingPlateOptions, "pressTravelPx">) {
    const wall = shadeHex(face, WALL_SHADE);
    const castPx = plateCastPx(castGapPx);
    return {
        // The ring and the wall: everything of plateShadow but the cast shadow.
        faceSx: { border: "none", backgroundColor: face, boxShadow: plateFaceShadow(wall).join(", ") },
        castSx: { backgroundColor: castInkFor(nightShare), transform: `translate(${castPx}px, ${castPx}px)` },
    } as const;
}

/**
 * Plays the squish on the element holding a plate's face AND its cast shadow (see THE
 * SQUISH): ease in to SQUISH_SCALE_X × SQUISH_SCALE_Y (narrower, taller), then release on KEYCAP_POP_TRANSITION's overshoot curve.
 * Web Animations on `transform` only (scale about the centre), so a face/colour change
 * mid-squish (a vote turning it blue) just shows. A new tap restarts it. Skipped under
 * prefers-reduced-motion.
 */
export function playFloatingPlateSquish(plateEl: HTMLElement | null): void {
    if (!plateEl || typeof plateEl.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    for (const running of plateEl.getAnimations()) running.cancel();
    plateEl.animate(
        [
            { transform: "scale(1)", offset: 0, easing: "ease-out" },
            { transform: `scale(${SQUISH_SCALE_X}, ${SQUISH_SCALE_Y})`, offset: SQUISH_IN_SHARE, easing: POP_EASING },
            { transform: "scale(1)", offset: 1 },
        ],
        { duration: FLOATING_PLATE_SQUISH_MS },
    );
}

/** A floating plate's `sx`: face, wall, detached cast shadow and the keycap press. Spread into the button's own `sx`. */
export function floatingPlateSx({
    face,
    nightShare,
    castGapPx = FLOATING_PLATE_CAST_GAP_PX,
    pressTravelPx = FLOATING_PLATE_PRESS_TRAVEL_PX,
    walls = "diagonal",
    wall: wallColor,
    softEdgePx = 0,
    outlined = false,
}: FloatingPlateOptions) {
    const wall = wallColor ?? shadeHex(face, WALL_SHADE);
    const castPx = plateCastPx(castGapPx);
    const edge = softEdgePx > 0 ? softEdge(face, wall, softEdgePx) : [];
    const shadowAt = (sunk: number) => plateShadow(wall, castPx, sunk, nightShare, walls, edge, outlined);
    return {
        border: "none",
        backgroundColor: face,
        ...keycapPressSx({
            restShadow: shadowAt(0),
            pressedShadow: shadowAt(pressTravelPx),
            // Toward the shadow: down the diagonal, or straight down on a one-sided plate.
            pressedX: walls === "down" ? 0 : pressTravelPx,
            pressedY: pressTravelPx,
        }),
    } as const;
}
