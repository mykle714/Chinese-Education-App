/**
 * SQL predicate matching a vet row (aliased `ve`) whose `iconLayout` is an ADVANCED arrangement
 * — i.e. one the owner saved while in the flashcard editor's *advanced* mode. This is the exact
 * server-side mirror of the client's `isAdvancedLayout` / `isDefaultPlacement`
 * (src/pages/FlashcardsLearnPage/cardIconLayout.ts).
 *
 * Why geometry, not a stored flag: the editor has no persisted "mode" — Save writes exactly the
 * active draft, and basic mode always writes a single icon at the canonical default placement.
 * So "advanced" == "not a single default-placed icon":
 *   - 2+ icons, OR
 *   - 1 icon that has been moved / resized / rotated / mirrored.
 *
 * The default placement (must stay in sync with cardIconLayout.ts constants):
 *   x = 0.5, y ∈ DEFAULT_PLACEMENT_YS, scale ∈ DEFAULT_PLACEMENT_SCALES, rotation = 0, flipX falsy.
 *
 * Used by the Community feeds to surface only genuinely-decorated designs and to exclude
 * layouts the owner is actually seeing in basic mode. Reference: docs/COMMUNITY_PAGE.md.
 */

/** Scales that count as a "default placement" — the current default (1.25) plus legacy
 *  basic-save defaults (1.2, then 1.0). Mirror of `DEFAULT_PLACEMENT_SCALES` in the client's
 *  `src/cardIcons/cardIconLayout.ts`; the two must stay in sync. */
export const DEFAULT_PLACEMENT_SCALES = [1.25, 1.2, 1] as const;

/** Y centers that count as a "default placement" — the current grid-aligned default
 *  (10 × 0.05 × 295/426 ≈ 0.34624) plus the legacy 0.3333 that basic swaps wrote before the
 *  grid alignment. Mirror of `DEFAULT_PLACEMENT_YS` in the client's `src/cardIcons/cardIconLayout.ts`;
 *  the two must stay in sync. */
export const DEFAULT_PLACEMENT_YS = [10 * (0.05 * (295 / 426)), 0.3333] as const;

export function isAdvancedLayout(layout: unknown): boolean {
  if (!Array.isArray(layout) || layout.length === 0) return false;
  if (layout.length > 1) return true;
  const it = layout[0] as any;
  const defaultScale = (DEFAULT_PLACEMENT_SCALES as readonly number[]).includes(it?.scale);
  const defaultY = (DEFAULT_PLACEMENT_YS as readonly number[]).includes(it?.y);
  const isDefaultPlacement =
    defaultScale &&
    (it?.rotation ?? 0) === 0 &&
    !it?.flipX &&
    it?.x === 0.5 &&
    defaultY;
  return !isDefaultPlacement;
}

/**
 * The advanced-layout predicate for a vet row under any alias. The alias is a caller-supplied
 * literal, never input. `usingDesignSelect` (usingDesign.ts) needs it for the linked design's
 * owner row (`ud`), which is why it is parameterised.
 */
export function isAdvancedLayoutExpr(alias = 've'): string {
  return `(
  ${alias}."iconLayout" IS NOT NULL
  AND jsonb_array_length(${alias}."iconLayout") >= 1
  AND (
    jsonb_array_length(${alias}."iconLayout") > 1
    OR NOT (
          (${alias}."iconLayout"->0->>'x')::float = 0.5
      AND (${alias}."iconLayout"->0->>'y')::float IN (${DEFAULT_PLACEMENT_YS.join(", ")})
      AND (${alias}."iconLayout"->0->>'scale')::float IN (${DEFAULT_PLACEMENT_SCALES.join(", ")})
      AND COALESCE((${alias}."iconLayout"->0->>'rotation')::float, 0) = 0
      AND COALESCE((${alias}."iconLayout"->0->>'flipX')::boolean, false) = false
    )
  )
)`;
}

export const IS_ADVANCED_LAYOUT = isAdvancedLayoutExpr('ve');
