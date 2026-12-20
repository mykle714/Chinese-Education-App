import type { SxProps, Theme } from "@mui/material";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { keyButtonSx, keycapShadow } from "../../theme/keycapButton";
import { SHADOW } from "../../theme/shadows";

/**
 * Shared styling for the Imposter page (docs/IMPOSTER_GAME.md § 7).
 *
 * Hues, all from RAMP (theme/colors.ts):
 *   - `tea` is the GAME's hue — the Menu row, the primary buttons, the turn marker. No other
 *     Menu row wears it.
 *   - `red` marks an IMPOSTER, `blu` the CREW, wherever a role is shown (the role card, revealed
 *     seats, the results banner). PLACEHOLDERS like the game's name: the owner may re-pick.
 *
 * Raised controls (buttons, seat tiles) are STRAIGHT-LIP keycaps with the hairline rounded
 * edge (theme/roundedEdge.ts — designGuidelines § "The rounded edge"): an inset outline ring
 * (COLORS.border), the top rim light, the fillet, then a 3px lip in the face one step darker.
 * Panels (board, chat) are flat card surfaces with the outline.
 *
 * Re-built rather than imported from sentenceTiles because features/ are exclusive
 * (docs/FRONTEND_LAYERING.md § 1).
 *
 * Depended on by: every component in src/features/imposter/.
 */
export const GAME_HUE = RAMP.tea;
export const ROLE_HUE = { imposter: RAMP.red, crew: RAMP.blu } as const;

/**
 * The role reveal's full-page fill (ImposterRoleReveal, docs/IMPOSTER_GAME.md § 2a), owner
 * 2026-12-12: crew = strong teal (the tea ramp's strongest tier, `teaM`); imposter = deep
 * salmon. ⚠️ The salmon is `COLORS.keywordInk`, the app's one deep salmon, which sits OUTSIDE
 * the ramp and has another job (the in-copy button keywords in hint text). Borrowed here
 * pending the owner's call on a dedicated token (§ 12 Q-reveal-salmon).
 */
export const REVEAL_FILL = { crew: RAMP.tea.mid, imposter: COLORS.keywordInk } as const;

// The keycap button is shared with Launch (theme/keycapButton.ts).
export { keyButtonSx, keycapShadow };

/** A flat panel (board, chat). */
export const panelSx: SxProps<Theme> = {
    border: `1px solid ${COLORS.border}`,
    borderRadius: "14px",
    backgroundColor: COLORS.cardFace,
    boxShadow: SHADOW.rest,
};

export const labelSx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    fontWeight: WEIGHT.semibold,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: COLORS.textSecondary,
};

export const bodySx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: COLORS.onSurface,
};

export const mutedSx: SxProps<Theme> = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: COLORS.textSecondary,
};

// ── The your-move glow ─────────────────────────────────────────────────────────────────────────
// While it is your move (your emit turn or your guess) and you are away from the board — typing
// in the raised chat tray, or reading a word's eip — that surface's INSIDE edge glows and
// breathes, so you notice it is time to play (docs/IMPOSTER_GAME.md § 2f "Chat mode").
// Inset shadows: the glow rims the surface's inner edge and never spills onto the game.
// RED, soft (owner, 2026-12-12: "lighter and red"): RAMP.red's mid tier, a thin ring and a
// short blur. A glow, not a shadow: theme/shadows.ts's ink-only rule is about elevation.
// Static under prefers-reduced-motion.
// Note: red is also the IMPOSTER role hue (ROLE_HUE.imposter) — see the owner question in
// docs/IMPOSTER_GAME.md § 12.
export const TURN_GLOW_HUE = RAMP.red;
const TURN_GLOW_REST = `inset 0 0 0 1.5px ${TURN_GLOW_HUE.mid}, inset 0 0 8px 1px ${TURN_GLOW_HUE.mid}`;
const TURN_GLOW_PEAK = `inset 0 0 0 1.5px ${TURN_GLOW_HUE.mid}, inset 0 0 16px 3px ${TURN_GLOW_HUE.mid}`;
export const turnGlowSx = {
    boxShadow: TURN_GLOW_REST,
    "@keyframes imposterTurnGlow": {
        "0%, 100%": { boxShadow: TURN_GLOW_REST },
        "50%": { boxShadow: TURN_GLOW_PEAK },
    },
    animation: "imposterTurnGlow 1.6s ease-in-out infinite",
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;
