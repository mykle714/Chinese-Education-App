import ShapeStudyPage, { type ShapeStudyLook } from "../softShapes/ShapeStudyPage";
import { OUTLINED_CARD_STOCKS, OUTLINED_SHAPES } from "./thickOutlineLook";

/**
 * ThickOutlinesPage — `/thick-outlines`, a TEST PAGE for td and its cards page exactly as
 * they are, plus a thick outline round everything in its own deeper shade (docs/THICK_OUTLINES.md). Its header key flips
 * between that and today's look; the specimens and layout are ShapeStudyPage's, shared with
 * `/soft-shapes`. The real td and cards page do not change.
 *
 * Layer: feature page (src/features/thickOutlines).
 */

const OUTLINED_LOOK: ShapeStudyLook = {
    name: "Outlined",
    shapes: OUTLINED_SHAPES,
    cardStocks: OUTLINED_CARD_STOCKS,
    keys: { outlined: true },
};

export default function ThickOutlinesPage() {
    return <ShapeStudyPage title="Thick Outlines" classPrefix="thick-outlines-page" cardSizeStorageKey="thickOutlines.cardSize" look={OUTLINED_LOOK} />;
}
