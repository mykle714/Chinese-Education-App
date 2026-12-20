import { Box } from "@mui/material";
import ForeignText from "../../components/ForeignText";
import type { CPCDSize } from "../../components/cpcdLayout";
import { COLORS } from "../../theme/colors";
import { tileFaceSx, tileStockShadow } from "./sentenceTilesStyles";
import { useTilePinyin } from "./TilePinyinContext";
import { SENTENCE_TILES_ROW_WORD_CHARS } from "../../../server/contracts/sentenceTiles";

/**
 * TileFace — one word tile: the word with its pinyin on a card-stock face
 * (docs/SENTENCE_TILES_GAME.md § "Pages"). Used on the board, in the hand and on unsent tiles.
 *
 * No point value is printed: a tile's price is in the info strip, the dictionary results and the turn bar.
 *
 * The word is set in cpcd's ROW layout (ForeignText `layout="row"`, CPCDRow) with its pinyin
 * over each character, inside the tile (owner, 2026-12-02). A row of two
 * `xs` columns (2 × 22 px) is what fits the square, so a 3–4-character word uses the BLOCK
 * layout (triangle / 2×2) with pinyin hidden; tapping the tile shows its pinyin in the info strip.
 * Pinyin comes from TilePinyinContext (the game view's `words`, or a free word's authored
 * reading); with none known the glyphs are centred alone. Tone colour follows the learner's
 * `showPinyinColor` setting (also from the context). Every tile reads at `xs`, so glyphs are
 * one size everywhere.
 *
 * `stock`: "grounded" draws the tile's wall here (board tiles, set down); "none" draws the
 * face only, for a host that animates the stock itself (DraggableHandTile's lifting shadow).
 */

interface TileFaceProps {
    word: string;
    /** Square side in px (the face; the wall adds TILE_WALL_ALLOWANCE_PX right and below). */
    sizePx: number;
    /** Fill override (the owner's player hue). Defaults to the cream face. */
    face?: string;
    /** The slab-tracing ink ring (tileStockShadow `selected`). Only drawn here for a "grounded"
     *  tile; a "none" host draws the stock — and so the ring — itself (DraggableHandTile). */
    selected?: boolean;
    stock?: "grounded" | "none";
    className?: string;
}

/** One glyph size for every tile, whatever its character count (see the header comment). */
const TILE_WORD_SIZE: CPCDSize = "xs";

export default function TileFace({ word, sizePx, face = COLORS.cardFace, selected, stock = "grounded", className }: TileFaceProps) {
    const { pinyin, toneColor } = useTilePinyin(word);
    // Row layout only for words the row fits (see the header); longer words use the block.
    const fitsRow = [...word].length <= SENTENCE_TILES_ROW_WORD_CHARS;
    const showPinyin = fitsRow && !!pinyin;
    return (
        <Box
            className={className ?? "sentence-tiles-tile"}
            sx={{
                ...tileFaceSx(face),
                ...(stock === "grounded" ? { boxShadow: tileStockShadow(face, null, selected) } : null),
                width: sizePx,
                height: sizePx,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <ForeignText
                className="sentence-tiles-tile__word"
                text={word}
                pronunciation={showPinyin ? pinyin : undefined}
                layout={fitsRow ? "row" : "block"}
                size={TILE_WORD_SIZE}
                showPinyin={showPinyin}
                useToneColor={toneColor}
                // pinyinShift stays on (default): two long syllables push apart rather than overlap.
                // With no pinyin to show, center the glyphs on the face instead of leaving
                // them riding above an empty pinyin band.
                centerGlyphWhenPinyinHidden
            />
        </Box>
    );
}
