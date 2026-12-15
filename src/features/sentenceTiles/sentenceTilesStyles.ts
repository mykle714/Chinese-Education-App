import type { SxProps, Theme } from "@mui/material";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { roundedEdgeFillet, roundedEdgeRimLight } from "../../theme/roundedEdge";
import { shadeHex } from "../../theme/shadeHex";
import { shadowInk } from "../../theme/shadows";

/**
 * Shared styling for the Sentence Tiles pages (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * The game's own hue is `moss`, a leafy green outside the v2 ramp (theme/colors.ts →
 * COLORS.moss), worn by nothing else: buttons, drop targets, the centre dot. Tiles, scores and
 * History rows instead wear the two PLAYER hues (`PLAYER_HUE`, below). Tiles are drawn in the add-cards page's CARD STOCK look (acp,
 * components/miniCardStock.ts): a cream face standing on a solid wall stepped down-right
 * along the iso (1, 1) vector, the hairline rounded edge on top, and — while a tile floats in
 * the rack — a near-solid cast shadow on the ground that reaches further and softens as the
 * tile is lifted. A tile set down on the board is GROUNDED: wall only, no cast shadow.
 * Unlike acp's stock, every tile also carries the app's 1px outline (COLORS.border, CLAUDE.md
 * § Buttons & cards) as an INSET ring on the face — the cream face alone lacked contrast
 * against the light page. The rim light sits just inside the ring.
 *
 * The recipe is re-built here rather than imported because features/ are exclusive
 * (docs/FRONTEND_LAYERING.md § 1); the numbers are acp's, the wall a step thinner (3px, not
 * 4px) because a tile is half a mini card's size. Keep the two in step by hand.
 *
 * Depended on by: TileFace.tsx, DraggableRackTile.tsx, DraggableBoardTile.tsx,
 * GrammarTray.tsx, SentenceTilesBoard.tsx, SentenceTilesPage.tsx,
 * SentenceTilesGamePage.tsx, SentenceTilesMoveLog.tsx.
 */

export const TILES_HUE = RAMP.moss;

/**
 * The two PLAYER hues (owner, 2026-12-08): everything that belongs to a player wears its ramp —
 * the History rows, the header score pills and every tile, all at the one pale `tint` shade.
 * No tile is drawn in a stronger shade (owner, 2026-12-09): not the most recent play (it hops
 * instead — SentenceTilesGamePage § LAST PLAY WAVE) and not your unsent tiles.
 * Left is always "you".
 * PLACEHOLDER hues: the owner will pick the final two later — change them here only.
 */
export const PLAYER_HUE = { you: RAMP.blu, opponent: RAMP.org } as const;

/** Your unsent tiles (rack, placed on the board, dragged out of the Free menu): your plain tint. */
export const UNSENT_FACE = PLAYER_HUE.you.tint;
/** A rack tile picked for a swap: the red ramp at the same pale strength. */
export const SWAP_PICK_FACE = RAMP.red.tint;

/**
 * PLAY WAVE (owner, 2026-12-09): when a play is sent, its unsent tiles hop once, one after another
 * in reading order (DraggableBoardTile § PLAY WAVE). The page waits for that pass to finish
 * (SentenceTilesGamePage → onPlay), even when the verdict comes back from the cache at once.
 */
export const PLAY_WAVE = {
    hopPx: 10,
    /** The cast shadow at the top of a hop (0..1, the drag's `lift`). */
    lift: 0.6,
    /** Rise time before the drop starts. */
    upMs: 140,
    /** Delay between neighbouring tiles. */
    stepMs: 110,
    upSpring: { tension: 520, friction: 24 },
    downSpring: { tension: 480, friction: 16 },
} as const;
/** One full pass of the wave over `n` tiles, including the last tile's landing. */
export const playWavePassMs = (n: number) => PLAY_WAVE.stepMs * Math.max(0, n - 1) + PLAY_WAVE.upMs + 260;

/** History rows are tinted by who made the move instead of naming them. Read by SentenceTilesMoveLog. */
export const HISTORY_ROW_TINT = { you: PLAYER_HUE.you.tint, opponent: PLAYER_HUE.opponent.tint } as const;


/** The face's outline ring width, px. */
const TILE_OUTLINE_PX = 1;
/** Wall thickness, px (acp: 4 on a mini card). */
const TILE_WALL_PX = 3;
/** Cast shadow at rest (lift 0) and fully held (lift 1): y offset, blur, ink alpha. Rest = SHADOW.raised. */
const CAST_REST = { y: 3, blur: 10, alpha: 0.1 };
const CAST_HELD = { y: 10, blur: 24, alpha: 0.16 };
/** A held tile's scale — acp's HELD_CARD_SCALE. */
export const HELD_TILE_SCALE = 1.12;
export const TILE_RADIUS_PX = 7;

const WALL_STEPS = Array.from({ length: TILE_WALL_PX }, (_, i) => i + 1);

/** The wall under a face: cream faces stand on `cardWall`; tinted faces on their own colour one step darker. */
export function tileWallFor(face: string): string {
    return face === COLORS.cardFace ? COLORS.cardWall : shadeHex(face, 0.12);
}

/** The SELECTED ring's width, px — the icon editor's design-tray pick ring (DesignUseTray RING_PX). */
const TILE_SELECTED_RING_PX = 2;

/**
 * A tile's whole box-shadow. `lift` null = grounded (on the board: no cast shadow);
 * 0…1 = floating over the rack, the shadow reaching further as it rises.
 *
 * `selected` adds the ink ring the icon editor's design tray puts round a picked design
 * (components/miniCardStock.ts → cardStockSelectedShadow): a TILE_SELECTED_RING_PX band traced
 * round the whole slab — face AND its stepped wall — so it hugs the thick tile instead of
 * leaving empty corners the way a plain rectangle would. Drawn as the wall's (k, k) copies
 * again with a spread, listed after the wall so the face and wall paint over all but the band,
 * and before the cast shadow so the ring sits over it. Same recipe, re-built here because
 * features/ are exclusive (see the header).
 */
export function tileStockShadow(face: string, lift: number | null, selected = false): string {
    const wall = tileWallFor(face);
    const parts = [
        // Outline ring first, so it covers the rim light's overlap.
        `inset 0 0 0 ${TILE_OUTLINE_PX}px ${COLORS.border}`,
        roundedEdgeRimLight(face, TILE_OUTLINE_PX),
        roundedEdgeFillet(face, wall),
        ...WALL_STEPS.map((k) => `${k}px ${k}px 0 ${wall}`),
        ...(selected
            ? [`0 0 0 ${TILE_SELECTED_RING_PX}px ${COLORS.onSurface}`, ...WALL_STEPS.map((k) => `${k}px ${k}px 0 ${TILE_SELECTED_RING_PX}px ${COLORS.onSurface}`)]
            : []),
    ];
    if (lift !== null) {
        const mix = (a: number, b: number) => a + (b - a) * lift;
        const y = mix(CAST_REST.y, CAST_HELD.y).toFixed(2);
        const blur = mix(CAST_REST.blur, CAST_HELD.blur).toFixed(2);
        parts.push(`0 ${y}px ${blur}px ${shadowInk(Number(mix(CAST_REST.alpha, CAST_HELD.alpha).toFixed(3)))}`);
    }
    return parts.join(", ");
}

/** The face itself (its outline is the inset ring in `tileStockShadow`, not a CSS border). */
export function tileFaceSx(face: string = COLORS.cardFace): SxProps<Theme> {
    return { backgroundColor: face, borderRadius: `${TILE_RADIUS_PX}px` };
}

/** Space a tile needs right/below for its wall, so neighbours don't overlap it. */
export const TILE_WALL_ALLOWANCE_PX = TILE_WALL_PX;

/** A pill button's height, px — also what the game page reserves for its action row. */
export const PILL_BUTTON_HEIGHT_PX = 38;

/** A rounded pill button in the page's ink-on-pastel style. */
export function pillButtonSx(fill: string): SxProps<Theme> {
    return {
        height: PILL_BUTTON_HEIGHT_PX,
        px: 2,
        borderRadius: "19px",
        border: `1px solid ${COLORS.border}`,
        backgroundColor: fill,
        color: COLORS.onSurface,
        fontFamily: FONTS.sans,
        fontSize: SIZE.body,
        fontWeight: WEIGHT.semibold,
        textTransform: "none",
        minWidth: 0,
        "&:hover": { backgroundColor: fill },
        "&.Mui-disabled": { opacity: 0.45, color: COLORS.onSurface },
    };
}

export const mutedTextSx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: COLORS.textSecondary,
    padding: "16px",
};

export const sectionLabelSx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    fontWeight: WEIGHT.semibold,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: COLORS.textSecondary,
    padding: "18px 16px 6px",
};

/** "Small User" or "@small_user" — a player's display name. */
export function playerName(p: { name: string | null; username: string }): string {
    return p.name?.trim() || (p.username ? `@${p.username}` : "Your opponent");
}
