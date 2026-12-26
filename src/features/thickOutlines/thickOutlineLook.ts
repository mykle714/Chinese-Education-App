import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { cardStockSelectedShadow, GROUND_SHADOW_VAR, STOCK_DEPTH, TOWER_CARD_STOCKS } from "../../components/miniCardStock";
import { COLORS } from "../../theme/colors";
import { KEYCAP_PRESSED_CLASS } from "../../theme/keycapPress";
import { THICK_OUTLINE_PX, thickOutlineColor } from "../../theme/thickOutline";
import { CURRENT_SHAPES, type SceneShapes } from "../softShapes/softShapes";

/**
 * thickOutlineLook — today's scene shapes and mini-card stock with a thick outline added and
 * nothing else changed (docs/THICK_OUTLINES.md).
 *
 * Layer: feature constants/styling (src/features/thickOutlines). Pure.
 */

export const OUTLINED_SHAPES: SceneShapes = { ...CURRENT_SHAPES, outlinePx: THICK_OUTLINE_PX };

function outlinedCardStock(size: GridCardSize) {
    const { rim, sx } = TOWER_CARD_STOCKS[size];
    const { wall, reach, blur } = STOCK_DEPTH[size];
    // The stock's own "ringed slab" shadow; its cast shadow is swapped for one as wide as the outline.
    const pressedShadow = cardStockSelectedShadow(thickOutlineColor(COLORS.cardWall), "transparent", THICK_OUTLINE_PX, size);
    const restShadow = `${pressedShadow}, ${wall + reach}px ${wall + reach}px ${blur}px ${THICK_OUTLINE_PX}px ${GROUND_SHADOW_VAR}`;
    const pressedClass = `&.${KEYCAP_PRESSED_CLASS}` as const;
    return {
        rim,
        // Overridden in place, so the keys keep their order: the press still beats a sticky hover.
        sx: {
            ...sx,
            boxShadow: restShadow,
            "&:hover": { boxShadow: restShadow },
            "&:active": { ...sx["&:active"], boxShadow: pressedShadow },
            [pressedClass]: { ...sx["&:active"], boxShadow: pressedShadow },
        },
    };
}

/** Built once: every memoized card in the grid receives the same object. */
export const OUTLINED_CARD_STOCKS: Record<GridCardSize, ReturnType<typeof outlinedCardStock>> = {
    regular: outlinedCardStock("regular"),
    large: outlinedCardStock("large"),
};
