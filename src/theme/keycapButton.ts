import type { SxProps, Theme } from "@mui/material";
import { COLORS } from "./colors";
import { FONTS } from "./fonts";
import { roundedEdgeFilletDown, roundedEdgeRimLightTop } from "./roundedEdge";
import { SIZE, WEIGHT } from "./scale";
import { shadeHex } from "./shadeHex";

/**
 * The straight-lip KEYCAP BUTTON: an inset outline ring, the top rim light, the fillet, then a
 * 3px lip in the face one step darker (designGuidelines § "The rounded edge").
 *
 * Lives in theme/ so separate features can share it (features/ never import each other).
 * Used by: features/imposter (through imposterStyles.ts), features/launchDuel.
 */

/** A keycap's lip depth, px. Exported for callers that must leave room below for the lip. */
export const KEYCAP_LIP_PX = 3;

/** The straight-lip keycap shadow for a face colour; `pressed` sinks it onto its lip. */
export function keycapShadow(face: string, pressed = false): string {
    const wall = shadeHex(face, 0.12);
    const lip = pressed ? 0 : KEYCAP_LIP_PX;
    return [
        `inset 0 0 0 1px ${COLORS.border}`,
        roundedEdgeRimLightTop(face, 1),
        ...(lip ? [roundedEdgeFilletDown(face, wall), `0 ${lip}px 0 ${wall}`] : []),
    ].join(", ");
}

/** A keycap button. `fill` is the face. */
export function keyButtonSx(fill: string): SxProps<Theme> {
    return {
        minHeight: 40,
        px: 2,
        borderRadius: "12px",
        backgroundColor: fill,
        boxShadow: keycapShadow(fill),
        color: COLORS.onSurface,
        fontFamily: FONTS.sans,
        fontSize: SIZE.body,
        fontWeight: WEIGHT.semibold,
        textTransform: "none",
        minWidth: 0,
        mb: `${KEYCAP_LIP_PX}px`,
        "&:hover": { backgroundColor: fill },
        "&:active": { boxShadow: keycapShadow(fill, true), transform: `translateY(${KEYCAP_LIP_PX}px)` },
        "&.Mui-disabled": { opacity: 0.45, color: COLORS.onSurface },
    };
}
