import { useMemo, type ReactNode } from 'react';
import { shadowTone } from '../../theme/shadeHex';
import type { Tier2Look } from '../../timeOfDay/tier2Look';
import { useTier2Look } from '../../timeOfDay/useTier2Look';
import { useSkyGroundLook } from '../discover/useSkyGroundLook';

/**
 * useDictionaryLook — the Dictionary page's colours. The page stands on the Deck Tower's
 * SKY (main's weather hue by day, that sky turned to night with the stars after dark, blended
 * through twilight; no rain, snow, clouds or fog), so it paints on two grounds and gets a look
 * for each:
 *
 *   paper  the raised surfaces (search field, result slabs, keycaps) and the ink on them: the
 *          Tier 2 set, white by day and slate at night, snapped at the sun event.
 *   sky    the same contract for whatever sits STRAIGHT on the sky (title, group labels,
 *          welcome, notes, the recessed well): the sky's own ink, which is light in every
 *          phase. Never put `paper` ink on the ground or `sky` ink on a slab.
 *
 * `backdrop` is the night sky's stars, for MobileTabScreen's `backdrop`.
 *
 * The sky hook owns the status-bar strip and the footer's cast shadow, so useTier2Look is told
 * not to claim the strip; it still lends `paper` to CpcdPopup.
 *
 * Call it ONCE, at the page root.
 *
 * Layer: feature hook (src/features/dictionary). Depended on by: DictionaryPage.tsx.
 * Docs: docs/SHELF_REDESIGN.md § 7b "Time of day"; docs/TOWER_WEATHER_SKY.md § 4.
 */
export function useDictionaryLook(): { paper: Tier2Look; sky: Tier2Look; backdrop: ReactNode } {
    const { look: skyGround, backdrop } = useSkyGroundLook();
    const paper = useTier2Look({ claimStatusBar: false });
    const sky = useMemo<Tier2Look>(() => ({
        ...paper,
        ground: skyGround.ground,
        // The well is cut into the sky: one shadow step down, its inner lip one more.
        well: skyGround.groundShadow,
        wellShadow: shadowTone(skyGround.groundShadow),
        pressed: skyGround.groundShadow,
        ink: skyGround.ink,
        ink2: skyGround.inkSoft,
        muted: skyGround.inkSoft,
    }), [paper, skyGround]);
    return { paper, sky, backdrop };
}
