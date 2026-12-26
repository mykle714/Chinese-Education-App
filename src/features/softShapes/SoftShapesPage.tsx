import ShapeStudyPage, { type ShapeStudyLook } from "./ShapeStudyPage";
import { SOFT_CARD_STOCKS } from "./softCardStock";
import { SOFT_SHAPES } from "./softShapes";

/**
 * SoftShapesPage — `/soft-shapes`, a TEST PAGE for softer, much rounder components with a wide
 * rounded top edge (docs/SOFT_SHAPES.md). Its header key flips between that and today's look;
 * the specimens and layout are ShapeStudyPage's, shared with `/thick-outlines`.
 *
 * Layer: feature page (src/features/softShapes).
 */

const SOFT_LOOK: ShapeStudyLook = {
    name: "Soft",
    shapes: SOFT_SHAPES,
    cardStocks: SOFT_CARD_STOCKS,
    keys: { soft: true },
};

export default function SoftShapesPage() {
    return <ShapeStudyPage title="Soft Shapes" classPrefix="soft-shapes-page" cardSizeStorageKey="softShapes.cardSize" look={SOFT_LOOK} />;
}
