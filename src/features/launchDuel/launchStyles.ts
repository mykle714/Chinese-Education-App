import type { SxProps, Theme } from "@mui/material";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import { LAUNCH_TUNING } from "../../../server/contracts/launchDuel";

/**
 * Shared look and stage geometry for Launch (docs/LAUNCH_GAME.md § 3f).
 *
 * Hues, all from RAMP: `org` is the game's (the Menu row, the main buttons, your bench); your
 * side of the field is `blu` (the water Memory Map's words sit on) and the enemy's is `red`.
 * Blue also rings the word a block is about to drop on, as Memory Map rings an armed word.
 *
 * THE STAGE is laid out in the server's own field units and scaled as a whole to fit the phone
 * (LaunchStage), so a word is drawn exactly where the server collided it.
 *
 * Depended on by: every component in src/features/launchDuel/.
 */
export const GAME_HUE = RAMP.org;
export const SIDE_HUE = { mine: RAMP.blu, theirs: RAMP.red } as const;

/** The strip above the enemy's side: their name and the way out. */
export const TOP_STRIP = 34;
export const BENCH_HEIGHT = 72;
export const STAGE_WIDTH = LAUNCH_TUNING.fieldWidth;
export const PARTITION_Y = TOP_STRIP + LAUNCH_TUNING.sideHeight;
export const BENCH_TOP = PARTITION_Y + LAUNCH_TUNING.sideHeight;
export const STAGE_HEIGHT = BENCH_TOP + BENCH_HEIGHT;

/** A finger that moved less than this, in stage units, tapped rather than dragged. */
export const TAP_SLOP = 8;

export const panelSx: SxProps<Theme> = {
    border: `1px solid ${COLORS.border}`,
    borderRadius: "14px",
    backgroundColor: COLORS.cardFace,
    boxShadow: SHADOW.rest,
};

export const bodySx: SxProps<Theme> = { fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface };
export const mutedSx: SxProps<Theme> = { fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.textSecondary };
export const headingSx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.heading,
    fontWeight: WEIGHT.bold,
    lineHeight: LEADING.tight,
    color: COLORS.onSurface,
    textAlign: "center",
};

/**
 * A round-cornered ring around ink, as stacked text shadows. Shadows paint under the whole text
 * run, so a character never gets its neighbour's ring drawn over it, and (unlike a thick
 * `-webkit-text-stroke`) the corners do not spike. Works the same in WebKit and Chromium.
 */
export function inkRing(color: string, radius = 4): string {
    const around = (r: number, steps: number) =>
        Array.from({ length: steps }, (_, i) => {
            const a = (i / steps) * 2 * Math.PI;
            return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${color}`;
        });
    return [...around(radius, 16), ...around(radius / 2, 8)].join(", ");
}
