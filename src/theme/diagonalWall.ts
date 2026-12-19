/**
 * diagonalWall — centring a TWO-SIDED raised object by its whole silhouette, not its face.
 *
 * The tower style's raised objects (td's filter keys, the card stock, the footer slab, the
 * Account spines, the floating plates, Sentence Tiles tiles…)
 * stand on a DIAGONAL wall: the face's outline stepped 1px at a time along (1, 1), so the
 * object shows two sides, one to the RIGHT of the face and one BELOW it. That wall is
 * box-shadow, which never takes part in layout, so a host that centres the box centres
 * only the FACE: the silhouette the eye reads (face + wall) then sits `wallPx / 2` right of
 * centre (user, 2026-12-12: "centering is computed with the side in mind, not just the top
 * face").
 *
 * THE RULE: a centred two-sided object's face sits `wallPx / 2` LEFT of centre (and, where
 * it is centred vertically in a box, `wallPx / 2` ABOVE it), so face + wall is centred.
 * The face keeps the size it would have had without a wall; only its position moves. A
 * symmetric outline round the whole silhouette changes nothing, as it adds the same on
 * every side. A CAST SHADOW does not count: it lies on the ground, it is
 * not part of the object.
 *
 * Layer: theme style helper (src/theme). Pure; no React.
 * Used by: components/MobileFooter.tsx (the slab's side insets),
 *          components/MonthlyCalendar.tsx (the board's side insets), and the other
 *          centred two-sided objects listed in docs/designGuidelines.md § "Centring a two-sided object".
 * Docs: docs/designGuidelines.md § "Centring a two-sided object".
 */

/** How far a two-sided object's face moves left of (or up from) centre, px: half its wall. */
export const diagonalWallShiftPx = (wallPx: number): number => wallPx / 2;

/**
 * The left / right insets, px, for a face that would sit `insetPx` from each side of its
 * host if it had no wall: the same face width, moved left by half the wall, so the gaps
 * either side of the SILHOUETTE are equal (`insetPx - wallPx / 2` each).
 */
export function silhouetteCenteredInsets(insetPx: number, wallPx: number): { left: number; right: number } {
    const shift = diagonalWallShiftPx(wallPx);
    return { left: insetPx - shift, right: insetPx + shift };
}
