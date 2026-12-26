import { COLORS } from "../../theme/colors";
import { SHADOW } from "../../theme/shadows";

/**
 * toggleTileSx — the selection look for a row of `compact` BentoTiles where one is
 * selected. The host owns the state and the tap rule; this only styles the tiles. Callers:
 *   - src/features/follows/FollowActionTiles.tsx (Search / Follows / Leaderboard) — a
 *     radio group: exactly one tile selected.
 * Docs: docs/FOLLOW_FEATURE.md § "The action tiles".
 *
 * ── The selected tile wears an INK RING; nothing else changes ──
 * Every tile keeps its hue's MID fill and full-size face; the selected one adds a 2px
 * `COLORS.onSurface` ring (the "stronger ink ring" CLAUDE.md § Buttons & cards names for a
 * selected tile). No tap motion.
 *
 * The ring is an INSET box-shadow layered over the tile's resting `SHADOW.rest`, not a
 * `border`: a border would add 2px to the box and shift the face on selection, and an
 * inset shadow follows the tile's radius in every engine.
 *
 * (History: a 2px ink outline until 2026-11-16; then a scale latch, a MARK-tier fill, and
 * a SURFACE↔TINT fade of the unselected siblings (2026-11-17), with a held `:active` press
 * and later the Community squish on tap (2026-12-13). The user dropped the fade and the
 * squish for this ring on 2026-12-22.)
 *
 * Layer: shared UI primitive (src/components/bento).
 */

/** The selected tile's ring width (px). */
const SELECTED_RING_PX = 2;

/** A toggle tile's selection styles (see header). */
export function toggleTileSx(selected: boolean) {
    return selected
        ? { boxShadow: `inset 0 0 0 ${SELECTED_RING_PX}px ${COLORS.onSurface}, ${SHADOW.rest}` }
        : {};
}
