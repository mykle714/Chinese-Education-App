import { keycapPressSx } from "../theme/keycapPress";
import { SOFT_CARD_CORNER_RATIO, SOFT_FRONT_EDGE_PX, SOFT_WALL_PX, softFaceGlow, softSide } from "../theme/softStock";
import { MINI_CARD_DIMENSIONS } from "./miniCardFace";
import { GROUND_SHADOW_VAR, panelCastShadow, STOCK_DEPTH } from "./miniCardStock";

/**
 * softKeycap — FilterKeycaps' `soft` look (the `/soft-shapes` test page; docs/SOFT_SHAPES.md):
 * each key is a two-per-row mini card turned on its side. Same width, corner, thickness and
 * side as that card (theme/softStock.ts), in the key's own colour; two keys and their gap
 * fill the card grid's column exactly, so they stand over a two-per-row grid's columns.
 *
 * Layer: shared component styling (src/components). Used by FilterKeycaps only.
 */

const CARD = MINI_CARD_DIMENSIONS.large;
const WALL_PX = SOFT_WALL_PX.large;
const DEPTH = { ...STOCK_DEPTH.large, wall: WALL_PX };
const RADIUS_PX = CARD.width * SOFT_CARD_CORNER_RATIO;
/** The solid part of the face, whose glow paints the rest: any inset wider than the front edge's fade. */
const FACE_INSET_PX = 10;
/** How far the face sits down its side when latched, and when held. Held keeps 1px, so the key never looks flat. */
const LATCHED_SUNK_PX = 3;
const HELD_SUNK_PX = WALL_PX - 1;

/** Ground between two keys: the card grid's own gap (MiniVocabCardGrid `ROW_GAP_PX`). */
export const SOFT_KEY_GAP_PX = 16;
/** How far an up key's side and cast shadow paint past its box, right and down, px. */
export const SOFT_KEY_CAST_PX = DEPTH.wall + DEPTH.reach + DEPTH.blur;

/** The side still above ground and the shadow, `sunk` px down. The shadow lies on the ground, so it stays put as the key moves. */
const shadowAt = (wall: string, sunk: number) => {
    const shown = WALL_PX - sunk;
    return [...softSide(wall, shown, shown), panelCastShadow(GROUND_SHADOW_VAR, 0, { ...DEPTH, wall: shown })].join(", ");
};

/** The soft key's box, face and press; the host lays out its content. Spread it last. */
export function softKeySx(face: string, wall: string, latched: boolean) {
    const rest = latched ? LATCHED_SUNK_PX : 0;
    return {
        // The card's proportion, sideways; it holds when a narrow phone shrinks the pair.
        aspectRatio: `${CARD.height} / ${CARD.width}`,
        justifyContent: "space-between",
        borderRadius: `${RADIUS_PX}px`,
        // The box is the WALL's colour; the face the learner sees is the glow below.
        backgroundColor: wall,
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        "&::before": {
            content: '""',
            position: "absolute",
            inset: `${FACE_INSET_PX}px`,
            zIndex: -1,
            borderRadius: `${RADIUS_PX - FACE_INSET_PX}px`,
            backgroundColor: face,
            boxShadow: softFaceGlow(face, FACE_INSET_PX, SOFT_FRONT_EDGE_PX.large),
        },
        ...keycapPressSx({
            restShadow: shadowAt(wall, rest),
            pressedShadow: shadowAt(wall, HELD_SUNK_PX),
            restX: rest,
            restY: rest,
            pressedX: HELD_SUNK_PX,
            pressedY: HELD_SUNK_PX,
        }),
    };
}
