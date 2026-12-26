import { MINI_CARD_DIMENSIONS } from "../../components/miniCardFace";
import type { GridCardSize } from "../../components/MiniVocabCardGrid";
import { GROUND_SHADOW_VAR, panelCastShadow, STOCK_DEPTH, towerCardStockSx } from "../../components/miniCardStock";
import { FLP_CARD_STOCK_INSET_RATIO } from "../../theme/cardStockRatios";
import { COLORS } from "../../theme/colors";
import { keycapPressSx } from "../../theme/keycapPress";
import { SOFT_CARD_CORNER_RATIO, SOFT_FRONT_EDGE_PX, SOFT_WALL_PX, softFaceGlow, softSide } from "../../theme/softStock";
import { SOFT_CARD_PANEL_RATIO } from "./softShapes";

/**
 * softCardStock — td's mini-card stock (components/miniCardStock.ts → `TOWER_CARD_STOCKS`)
 * with the soft-shape experiment's corners and rounded edges, passed to the grid as
 * `cardStock`. The shared stock itself is untouched, so no other card changes.
 *
 * The side, corner and thickness are theme/softStock.ts's, shared with the soft filter keys. Here
 * the cream face glows out from the printed panel over a wall-coloured box.
 *
 * Layer: feature styling (src/features/softShapes). Docs: docs/SOFT_SHAPES.md.
 */

function softCardStock(size: GridCardSize) {
    const base = towerCardStockSx(size);
    const { width } = MINI_CARD_DIMENSIONS[size];
    // The base stock's shadow and press on a thinner slab: the shadow starts from this wall, so it moves in with it.
    const depth = { ...STOCK_DEPTH[size], wall: SOFT_WALL_PX[size] };
    const panelInset = width * FLP_CARD_STOCK_INSET_RATIO;
    const panelRadius = `${width * SOFT_CARD_PANEL_RATIO}px`;
    // The back edge is as round as the side is deep.
    const side = softSide(COLORS.cardWall, depth.wall, depth.wall);
    const restShadow = [...side, panelCastShadow(GROUND_SHADOW_VAR, 0, depth)].join(", ");
    // Pressed, the card rests on the ground but its rounded back edge still overhangs it, so a
    // sliver of shadow stays (the base stock's square back leaves none). The shadow lies on the
    // ground: taking the card's own `sink` off its reach keeps it still while the card moves.
    const pressedShadow = [...side, panelCastShadow(GROUND_SHADOW_VAR, 0, { ...depth, reach: depth.reach - depth.sink })].join(", ");
    return {
        // The box's own colour. The cream the learner sees is `softFaceGlow`.
        rim: COLORS.cardWall,
        sx: {
            ...base,
            borderRadius: `${width * SOFT_CARD_CORNER_RATIO}px`,
            "--card-panel-clip": `inset(${panelInset}px round ${panelRadius})`,
            "&::before": { ...base["&::before"], borderRadius: panelRadius, boxShadow: softFaceGlow(COLORS.cardFace, panelInset, SOFT_FRONT_EDGE_PX[size]) },
            // Same keys as the base, so they keep its order: the press still beats a sticky hover.
            "&:hover": { boxShadow: restShadow },
            ...keycapPressSx({ restShadow, pressedShadow, pressedX: depth.sink, pressedY: depth.sink }),
        },
    };
}

/** Built once: every memoized card in the grid receives the same object. */
export const SOFT_CARD_STOCKS: Record<GridCardSize, ReturnType<typeof softCardStock>> = {
    regular: softCardStock("regular"),
    large: softCardStock("large"),
};
