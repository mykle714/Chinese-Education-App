import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { SENTENCE_TILES_BOARD_SIZE, SENTENCE_TILES_CENTRE } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesBoardTile } from "../../../server/contracts/sentenceTiles";
import { useDragScroll } from "../../hooks/useDragScroll";
import TileFace from "./TileFace";
import DraggableBoardTile from "./DraggableBoardTile";
import { TILES_HUE, TILE_RADIUS_PX, TILE_WALL_ALLOWANCE_PX } from "./sentenceTilesStyles";

/**
 * SentenceTilesBoard — the 13 × 13 grid (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * The grid is wider than a phone, so it sits in its own scroller that pans both ways by touch
 * (`touch-action: pan-x pan-y`; the page declares `horizontalPan` so the shell lets it). On
 * mount it scrolls to centre the middle square, where play starts. The scroller shows NO
 * scrollbars (it is panned by drag / wheel), and its four edges fade out, so the board reads
 * as a window onto a larger field rather than a boxed panel. On desktop a mouse click-and-drag
 * pans it on both axes (`useDragScroll(…, { axis: "both" })`, cursor grab → grabbing); a press
 * that travels under 4 px is still a click, and the click a drag ends on is swallowed so a pan
 * never also places / recalls / inspects a tile.
 *
 * Tiles: committed tiles are grounded card stock (wall, no cast shadow) in cream; the most
 * recent play wears the moss TINT so "what just happened" is visible at a glance; this turn's
 * unsent tiles keep the rack's cream (moss MID is reserved for the SELECTED rack tile). The empty centre square carries a moss MARK dot (a background
 * gradient on the cell) until something covers it.
 *
 * Seating: a tile's wall steps down-right from its face, so the tile's FOOTPRINT (the bottom
 * of the wall) is the face shifted by the wall thickness. A placed tile is drawn shifted
 * up-left by that thickness (`SeatedTile`) so the footprint — not the top face — fills the
 * square, and the tile reads as standing in its hole rather than overhanging it down-right.
 *
 * ── Drag and drop ──
 * A rack tile being dragged (DraggableRackTile) asks the board, through the imperative handle,
 * which square is under the pointer (`cellAt`) and to light it (`setHover`). The hover lives in
 * THIS component's state so a drag re-renders only the board, never the page or the dragged
 * tile (a mid-gesture re-render of the tile would break its gesture — see DraggableRackTile).
 * `cellAt` reads the grid's live rect, so it is correct at any scroll offset, and refuses a
 * point outside the scroller's visible window (a square scrolled out of view is not a target).
 *
 * This turn's UNSENT tiles are themselves draggable (DraggableBoardTile): pick one up and drop it
 * on another free square to move it, or on the rack to take it back. The same handle lights a
 * board target; the page outlines the rack slot. While an unsent tile is off its square (`lifted`,
 * reported by the tile), that square is drawn as what lies beneath — the empty card face, and the
 * centre dot if it is the centre — rather than a blank hole. It still counts as taken for drops
 * (the page's rule), so it never lights as a target. A tap on an unsent tile goes to `onPendingTap`, and
 * the page shows its word.
 *
 * Taps on other squares go to the page, which decides what they mean (place a selected rack
 * tile, inspect a committed tile).
 *
 * `visibleCentre` reports the square at the middle of the visible window. The page spawns a free
 * grammar tile (Grammar menu) on the free square nearest it.
 */

export interface PendingTile {
    /** The rack tile's id, or null for a free grammar tile (SENTENCE_TILES_FREE_WORDS). */
    tileId: number | null;
    word: string;
    row: number;
    col: number;
}

export interface BoardCell {
    row: number;
    col: number;
}

export interface SentenceTilesBoardHandle {
    /** The square under a viewport point, or null (off the grid / outside the visible window). */
    cellAt: (clientX: number, clientY: number) => BoardCell | null;
    /** Light a square as the drop target (null clears it). */
    setHover: (cell: BoardCell | null) => void;
    /** The square at the middle of the visible window (clamped onto the grid). */
    visibleCentre: () => BoardCell | null;
}

interface SentenceTilesBoardProps {
    board: SentenceTilesBoardTile[];
    pending: PendingTile[];
    /** Turn number whose tiles get the "last play" tint (0 = none). */
    lastPlayTurn: number;
    onCellTap: (row: number, col: number) => void;
    cellPx: number;
    /** May the unsent tiles be dragged right now (your turn, not busy, not swapping)? */
    pendingDraggable: boolean;
    /** A tap on an unsent tile. */
    onPendingTap: (row: number, col: number) => void;
    /** An unsent tile held: light the drop target under the pointer (a free square, or the rack). */
    onPendingHover: (row: number, col: number, clientX: number, clientY: number) => void;
    /** An unsent tile released: move it from (row, col) to the square under the pointer, or back to the rack. False = no move. */
    onPendingDrop: (row: number, col: number, clientX: number, clientY: number) => boolean;
}

/** Space between squares. Wider than the wall (TILE_WALL_ALLOWANCE_PX, 3) so a seated tile, lifted up-left by the wall, still leaves a sliver of white before the empty square beside it. */
const GAP_PX = 5;
const GRID_PAD_PX = 20;
/** Depth of the fade at each edge of the visible window, px. */
const EDGE_FADE_PX = 22;

/**
 * A board tile seated in its square: the face is lifted up-left by the wall thickness, so the
 * wall's bottom edge lands exactly on the square (see "Seating" above).
 */
function SeatedTile({ word, cellPx, face }: { word: string; cellPx: number; face?: string }) {
    return (
        <Box
            className="sentence-tiles-board__seated-tile"
            sx={{ transform: `translate(-${TILE_WALL_ALLOWANCE_PX}px, -${TILE_WALL_ALLOWANCE_PX}px)` }}
        >
            <TileFace word={word} sizePx={cellPx} face={face} />
        </Box>
    );
}

const fadeAlong = (dir: "right" | "bottom") =>
    `linear-gradient(to ${dir}, transparent 0, #000 ${EDGE_FADE_PX}px, #000 calc(100% - ${EDGE_FADE_PX}px), transparent 100%)`;

const SentenceTilesBoard = forwardRef<SentenceTilesBoardHandle, SentenceTilesBoardProps>(function SentenceTilesBoard(
    { board, pending, lastPlayTurn, onCellTap, cellPx, pendingDraggable, onPendingTap, onPendingHover, onPendingDrop },
    ref,
) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);
    const [hover, setHover] = useState<BoardCell | null>(null);
    /** The unsent tile currently off its square (held or springing home), if any. */
    const [lifted, setLifted] = useState<BoardCell | null>(null);
    // Stable ([] deps) so DraggableBoardTile's memo never sees a new prop mid-gesture.
    // Clearing only matches the same square, so a late spring-home onRest can't clear a newer lift.
    const onLiftChange = useCallback((row: number, col: number, isLifted: boolean) => {
        setLifted((cur) => (isLifted ? { row, col } : cur?.row === row && cur?.col === col ? null : cur));
    }, []);
    // Desktop mouse drag-to-pan, both axes (touch already pans natively via touch-action).
    useDragScroll(scrollerRef, { axis: "both" });

    // Centre the middle square once, before first paint.
    useLayoutEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
        el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }, []);

    useImperativeHandle(ref, () => ({
        cellAt: (clientX, clientY) => {
            const scroller = scrollerRef.current?.getBoundingClientRect();
            const grid = gridRef.current?.getBoundingClientRect();
            if (!scroller || !grid) return null;
            if (clientX < scroller.left || clientX > scroller.right || clientY < scroller.top || clientY > scroller.bottom) return null;
            const pitch = cellPx + GAP_PX;
            const col = Math.floor((clientX - grid.left - GRID_PAD_PX) / pitch);
            const row = Math.floor((clientY - grid.top - GRID_PAD_PX) / pitch);
            if (row < 0 || col < 0 || row >= SENTENCE_TILES_BOARD_SIZE || col >= SENTENCE_TILES_BOARD_SIZE) return null;
            return { row, col };
        },
        // Bail out on an unchanged square so a drag re-renders the board only when it crosses a line.
        setHover: (cell) => setHover((cur) => (cur?.row === cell?.row && cur?.col === cell?.col ? cur : cell)),
        visibleCentre: () => {
            const scroller = scrollerRef.current;
            if (!scroller) return null;
            const pitch = cellPx + GAP_PX;
            const clamp = (n: number) => Math.max(0, Math.min(SENTENCE_TILES_BOARD_SIZE - 1, n));
            // Grid coordinates of the window's centre (the grid starts GRID_PAD_PX into the scroller).
            const x = scroller.scrollLeft + scroller.clientWidth / 2 - GRID_PAD_PX;
            const y = scroller.scrollTop + scroller.clientHeight / 2 - GRID_PAD_PX;
            return { row: clamp(Math.floor(y / pitch)), col: clamp(Math.floor(x / pitch)) };
        },
    }), [cellPx]);

    const placed = new Map(board.map((t) => [`${t.row},${t.col}`, t]));
    const pend = new Map(pending.map((t) => [`${t.row},${t.col}`, t]));
    const cells = [];
    for (let row = 0; row < SENTENCE_TILES_BOARD_SIZE; row++) {
        for (let col = 0; col < SENTENCE_TILES_BOARD_SIZE; col++) {
            const key = `${row},${col}`;
            const tile = placed.get(key);
            const mine = pend.get(key);
            const isCentre = row === SENTENCE_TILES_CENTRE && col === SENTENCE_TILES_CENTRE;
            const isTarget = hover?.row === row && hover?.col === col;
            // Looks empty: nothing here, or only this turn's tile and it is lifted off the square.
            const looksEmpty = !tile && (!mine || (lifted?.row === row && lifted?.col === col));
            cells.push(
                <Box
                    key={key}
                    component="button"
                    type="button"
                    className={isTarget ? "sentence-tiles-board__cell sentence-tiles-board__cell--target" : "sentence-tiles-board__cell"}
                    // An unsent tile handles its own taps (DraggableBoardTile → onPendingTap).
                    onClick={mine && !tile ? undefined : () => onCellTap(row, col)}
                    sx={{
                        width: cellPx,
                        height: cellPx,
                        padding: 0,
                        border: "none",
                        borderRadius: `${TILE_RADIUS_PX}px`,
                        backgroundColor: !looksEmpty ? "transparent" : isTarget ? TILES_HUE.mid : COLORS.card,
                        // The centre square's moss dot, painted as a background rather than a child
                        // element so it can show under a lifted tile without shifting the cell's
                        // flex-centred tile. 10 px across, like the 10 px dot it replaces.
                        backgroundImage: looksEmpty && !isTarget && isCentre
                            ? `radial-gradient(circle, ${TILES_HUE.mark} 4.5px, transparent 5px)`
                            : "none",
                        outline: isTarget ? `2px solid ${COLORS.onSurface}` : "none",
                        outlineOffset: "-2px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        // Inherit the scroller's grab / grabbing so the pan affordance shows over the cells.
                        cursor: "inherit",
                        touchAction: "manipulation",
                    }}
                >
                    {tile && <SeatedTile word={tile.word} cellPx={cellPx} face={tile.turn === lastPlayTurn ? TILES_HUE.tint : undefined} />}
                    {!tile && mine && (
                        // Seated like every board tile; the inner tile owns the drag (DraggableBoardTile).
                        <Box className="sentence-tiles-board__seated-tile" sx={{ transform: `translate(-${TILE_WALL_ALLOWANCE_PX}px, -${TILE_WALL_ALLOWANCE_PX}px)` }}>
                            <DraggableBoardTile
                                row={row}
                                col={col}
                                word={mine.word}
                                sizePx={cellPx}
                                draggable={pendingDraggable}
                                onTap={onPendingTap}
                                onHover={onPendingHover}
                                onDrop={onPendingDrop}
                                onLiftChange={onLiftChange}
                            />
                        </Box>
                    )}
                </Box>
            );
        }
    }

    return (
        <Box
            ref={scrollerRef}
            className="sentence-tiles-board"
            sx={{
                overflow: "auto",
                touchAction: "pan-x pan-y",
                maxHeight: "min(58vh, 640px)",
                // Panned by drag / wheel only — never a visible bar.
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
                // Fade all four edges of the visible window: two gradients, intersected.
                maskImage: `${fadeAlong("right")}, ${fadeAlong("bottom")}`,
                WebkitMaskImage: `${fadeAlong("right")}, ${fadeAlong("bottom")}`,
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
            }}
        >
            <Box
                ref={gridRef}
                className="sentence-tiles-board__grid"
                sx={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${SENTENCE_TILES_BOARD_SIZE}, ${cellPx}px)`,
                    gap: `${GAP_PX}px`,
                    padding: `${GRID_PAD_PX}px`,
                    width: "max-content",
                }}
            >
                {cells}
            </Box>
        </Box>
    );
});

export default SentenceTilesBoard;
