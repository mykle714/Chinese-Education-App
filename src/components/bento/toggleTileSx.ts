import { RAMP, type RampHue } from "../../theme/colors";
import { mixHex } from "../../theme/shadeHex";
import { CARD_SHELL } from "./CardShell";

/**
 * toggleTileSx — the selection look for a row of `compact` BentoTiles where at most one
 * is selected. The host owns the state and the tap rule; this only styles the tiles. Callers:
 *   - src/features/friends/FriendActionTiles.tsx (Send / Accept / Remove) — a toggle
 *     group: tapping the selected tile deselects it, so "none selected" is a state
 * (The Reader's Documents / Journal tiles used it for press feel only until 2026-11-27,
 * when they became half keycaps — ReaderCollectionTiles.tsx.)
 * Docs: docs/FRIENDS_FEATURE.md § "The action tiles".
 *
 * ── Each tile is a TWO-STATE BUTTON: state by COLOUR, tap by SQUISH ──
 *   none selected   every tile wears its hue's MID tier (BentoTile's body)
 *   one selected    the selected tile KEEPS its MID fill; its siblings fade to a blend
 *                   halfway between their hue's SURFACE and TINT tiers (DIM_TOWARD_TINT),
 *                   so the selected tile reads as lit and its siblings recede. Their
 *                   ghost glyphs fade with them (DIMMED_GHOST_OPACITY). Both are tiers of
 *                   the tile's own hue, so the state stays inside the colour framework.
 * Size never encodes the state: every tile rests at full size, and nothing happens while
 * the finger is down. The TAP plays the Community keys' squish (theme/floatingPlate.ts →
 * `playFloatingPlateSquish`, called by the host's click handler — this sx sets no
 * transform), while the fills fade to the new state.
 * (History: until 2026-11-16 the selected tile wore a 2px ink outline; on 2026-11-16 it
 * was briefly shown by a latched smaller scale, then by a MARK-tier fill on the selected
 * tile — judged too loud — then by fading the siblings to TINT — too drastic — and
 * then to SURFACE — not strong enough — and finally to the SURFACE↔TINT midpoint, all on
 * 2026-11-17. Until 2026-12-13 the tap was a held `:active` press to scale(0.76) with a
 * springy release; the user swapped it for the Community squish.)
 *
 * Moved out of FriendActionTiles (2026-11-17) when the Reader's collection tiles adopted it
 * (they have since left it).
 * Layer: shared UI primitive (src/components/bento).
 */

/** The fill's fade between states. A plain ease-out: the spring's overshoot is for size,
 *  and a colour that overshoots just flickers. */
const FILL_TRANSITION = "220ms cubic-bezier(0.2, 0.8, 0.2, 1)";

/**
 * How far a dimmed sibling's fill sits from SURFACE toward TINT (0 = surface, 1 = tint).
 * The ramp has no tier between the two: SURFACE alone was too faint a difference and
 * TINT too drastic, so the fill is a blend of the two framework tiers — both from the
 * tile's own hue, so it never leaves that hue. Tune this one number.
 */
const DIM_TOWARD_TINT = 0.5;
/**
 * A dimmed sibling's ghost-glyph opacity (rest: CARD_SHELL.ghostOpacity, 0.15). The glyph
 * is ink at a FIXED opacity, so on the lighter dimmed fill it would hold its weight and
 * end up the most emphasized thing on a tile meant to recede. Fading it with the fill
 * keeps the glyph's contrast against its tile roughly where it was.
 */
const DIMMED_GHOST_OPACITY = 0.07;

/**
 * A toggle tile's selection styles (see header). `dimmed` = ANOTHER tile of the same
 * group is selected. The tap's squish is the host's (`playFloatingPlateSquish`).
 */
export function toggleTileSx(dimmed: boolean, hue: RampHue) {
    return {
        // A sibling of the selected tile fades MID → the SURFACE↔TINT blend. `backgroundColor` overrides the
        // colour that CardShell's `background` shorthand set, since this sx merges after it.
        ...(dimmed ? { backgroundColor: mixHex(RAMP[hue].surface, RAMP[hue].tint, DIM_TOWARD_TINT) } : {}),
        // The ghost glyph fades with the fill (see DIMMED_GHOST_OPACITY). Parent + child
        // class out-specifies the glyph's own single-class opacity from CardShell.
        "& .bento-tile__ghost": {
            opacity: dimmed ? DIMMED_GHOST_OPACITY : CARD_SHELL.ghostOpacity,
            transition: `opacity ${FILL_TRANSITION}`,
        },
        // Only the fill animates here; the tap's motion is the squish (Web Animations on
        // `transform`, played by the host), so no CSS transform or `:active` look.
        transition: `background-color ${FILL_TRANSITION}`,
        "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
            "& .bento-tile__ghost": { transition: "none" },
        },
    } as const;
}
