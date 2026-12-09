import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { animated, useSpring } from "@react-spring/web";
import { COLORS } from "../../theme/colors";
import { SENTENCE_TILES_BOARD_SIZE, SENTENCE_TILES_CENTRE } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesBoardTile } from "../../../server/contracts/sentenceTiles";
import { useDragScroll } from "../../hooks/useDragScroll";
import TileFace from "./TileFace";
import DraggableBoardTile from "./DraggableBoardTile";
import { TILES_HUE, TILE_RADIUS_PX, TILE_WALL_ALLOWANCE_PX, tileStockShadow } from "./sentenceTilesStyles";
import { usePlayWave } from "./usePlayWave";

/**
 * SentenceTilesBoard — the 13 × 13 grid (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * The grid is wider than a phone, so it sits in its own scroller that pans both ways by touch
 * (`touch-action: pan-x pan-y`; the page declares `horizontalPan` so the shell lets it). On
 * mount it scrolls to centre the middle square, where play starts. The scroller has no height
 * of its own: it is a flex child that FILLS its parent (`flex: 1; min-height: 0`), so the game
 * page decides how tall the window is (whatever is left above the rack). The scroller shows NO
 * scrollbars (it is panned by drag / wheel), and its four edges fade out, so the board reads
 * as a window onto a larger field rather than a boxed panel. On desktop a mouse click-and-drag
 * pans it on both axes (`useDragScroll(…, { axis: "both" })`, cursor grab → grabbing); a press
 * that travels under 4 px is still a click, and the click a drag ends on is swallowed so a pan
 * never also places / recalls / inspects a tile.
 *
 * Tiles: committed tiles are grounded card stock (wall, no cast shadow) in the PLAYER hue of
 * whoever played them (the page's `committedFace`, tint); the most recent play hops now and then
 * instead of changing shade (`lastPlayTurn` / `lastPlayWave`, usePlayWave). This turn's unsent
 * tiles wear your hue's tint too (`pendingFace`), like your rack. The empty centre square carries a moss MARK dot (a background
 * gradient on the cell) until something covers it.
 *
 * Seating: a tile's wall steps down-right from its face, so the tile's FOOTPRINT (the bottom
 * of the wall) is the face shifted by the wall thickness. A placed tile is drawn shifted
 * up-left by HALF that thickness (`SEAT_SHIFT_PX`, `SeatedTile`), so the empty squares' plane
 * cuts the tile at mid-height: the face overhangs its square up-left by half a wall and the
 * footprint overhangs it down-right by the same amount — the tile reads as sunk halfway into
 * its hole.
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
 * ── Pinch zoom (owner, 2026-12-09) ──
 * Two fingers pinch the grid between ZOOM_MIN and ZOOM_MAX, anchored on the point between the
 * fingers, and moving both fingers pans. The grid is drawn at its natural size and SCALED
 * (`transform: scale`, origin top-left) inside a SIZER box sized to the scaled board, so the
 * scroll extents follow the zoom. Scaling rather than resizing cells keeps the tile text (a fixed
 * size, TileFace) in proportion. During a pinch the transform, sizer and scroll are written
 * straight to the DOM (no React render per touchmove); the zoom is committed to state when the
 * fingers lift, for the unsent tiles' drag maths (DraggableBoardTile `zoom`). The native page
 * pinch is blocked on the board (touch-action pan-x pan-y, plus WebKit's `gesture*` events).
 * On desktop, a trackpad pinch (ctrl + wheel) zooms the same way.
 * `cellAt` derives the scale from the grid's live rect, so it is right at any zoom.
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
    /** A committed tile's face: its player's hue (the page knows who played which turn). */
    committedFace: (tile: SentenceTilesBoardTile) => string;
    /** This turn's unsent tiles' face: your player hue. */
    pendingFace: string;
    /** The tapped board tile's square (committed or unsent), ringed like a selected rack tile; null = none. */
    selectedCell: BoardCell | null;
    onCellTap: (row: number, col: number) => void;
    cellPx: number;
    /** May the unsent tiles be dragged right now (your turn, not busy, not swapping)? */
    pendingDraggable: boolean;
    /** A play is being judged: the unsent tiles hop one after another in reading order (DraggableBoardTile § PLAY WAVE). */
    playWave?: boolean;
    /** The most recent play's turn (0 = none): its tiles hop once in reading order whenever `lastPlayWave` changes. */
    lastPlayTurn?: number;
    /** Bumped by the page (on load, every 30 s) to replay the last play's wave; 0 = never yet. */
    lastPlayWave?: number;
    /** A tap on an unsent tile. */
    onPendingTap: (row: number, col: number) => void;
    /** An unsent tile held: light the drop target under the pointer (a free square, or the rack). */
    onPendingHover: (row: number, col: number, clientX: number, clientY: number) => void;
    /** An unsent tile released: move it from (row, col) to the square under the pointer, or back to the rack. False = no move. */
    onPendingDrop: (row: number, col: number, clientX: number, clientY: number) => boolean;
}

/** Space between squares. Wider than the wall (TILE_WALL_ALLOWANCE_PX, 3) so a seated tile, overhanging its square by half a wall on each side, still leaves white before the empty square beside it. */
const GAP_PX = 5;
const GRID_PAD_PX = 20;
/** Depth of the fade at each edge of the visible window, px. */
const EDGE_FADE_PX = 22;
/** Pinch-zoom range (1 = the page's cellPx). */
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2;

/**
 * How far a seated tile is shifted up-left: half the wall, so the board plane bisects the
 * tile's depth (see "Seating" above). 0 would stand the face on the square; the full wall
 * would stand the footprint on it.
 */
const SEAT_SHIFT_PX = TILE_WALL_ALLOWANCE_PX / 2;
/** The seating transform, shared by committed (SeatedTile) and unsent (DraggableBoardTile) tiles. */
const seatedTileSx = { transform: `translate(-${SEAT_SHIFT_PX}px, -${SEAT_SHIFT_PX}px)` };

/**
 * A committed board tile seated in its square, sunk halfway (see "Seating" above). `selected`
 * draws the design-tray slab ring (TileFace → tileStockShadow) and raises the tile above its
 * neighbours, which would otherwise paint over the part of the ring that spills into the gap.
 */
interface SeatedTileProps {
    word: string;
    cellPx: number;
    face?: string;
    selected: boolean;
    /** Its place in the LAST PLAY's wave (usePlayWave); null = not part of the last play. */
    waveIndex: number | null;
    /** Changes each time the last play should hop again. */
    waveTrigger: number;
}

/*
 * The face is drawn with stock "none" and the slab shadow (tileStockShadow) on the animated
 * wrapper, as DraggableBoardTile does, so a hop can grow the cast shadow; at rest it is the
 * grounded slab TileFace would draw itself.
 */
function SeatedTile({ word, cellPx, face = COLORS.cardFace, selected, waveIndex, waveTrigger }: SeatedTileProps) {
    const [{ y, lift }, api] = useSpring(() => ({ y: 0, lift: 0 }));
    usePlayWave(api, waveIndex, waveTrigger);
    return (
        <Box className="sentence-tiles-board__seated-tile" sx={{ ...seatedTileSx, position: "relative", zIndex: selected ? 2 : undefined }}>
            <animated.div
                className="sentence-tiles-board__seated-tile-slab"
                style={{
                    y,
                    position: "relative",
                    // Above its neighbours mid-hop so the cast shadow isn't painted over.
                    zIndex: lift.to((l) => (l > 0.01 ? 3 : selected ? 2 : 1)),
                    borderRadius: TILE_RADIUS_PX,
                    boxShadow: lift.to((l) => tileStockShadow(face, l > 0.01 ? l : null, selected)),
                }}
            >
                <TileFace word={word} sizePx={cellPx} face={face} stock="none" />
            </animated.div>
        </Box>
    );
}

const fadeAlong = (dir: "right" | "bottom") =>
    `linear-gradient(to ${dir}, transparent 0, #000 ${EDGE_FADE_PX}px, #000 calc(100% - ${EDGE_FADE_PX}px), transparent 100%)`;

const SentenceTilesBoard = forwardRef<SentenceTilesBoardHandle, SentenceTilesBoardProps>(function SentenceTilesBoard(
    { board, pending, committedFace, pendingFace, selectedCell, onCellTap, cellPx, pendingDraggable, playWave = false, lastPlayTurn = 0, lastPlayWave = 0, onPendingTap, onPendingHover, onPendingDrop },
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

    // ── Pinch zoom (see the header) ──
    const sizerRef = useRef<HTMLDivElement>(null);
    /** The board's unscaled side, px: the grid's natural layout size. */
    const naturalPx = SENTENCE_TILES_BOARD_SIZE * cellPx + (SENTENCE_TILES_BOARD_SIZE - 1) * GAP_PX + 2 * GRID_PAD_PX;
    /** Live zoom (written mid-gesture); `zoom` state follows it when a gesture ends. */
    const zoomRef = useRef(1);
    const [zoom, setZoom] = useState(1);
    /**
     * Set the zoom, keeping the content point under (anchorX, anchorY) — scroller-viewport px — in
     * place. Writes the DOM directly; callers commit `zoom` state when the gesture settles.
     */
    const applyZoom = useCallback((next: number, anchorX: number, anchorY: number) => {
        const el = scrollerRef.current, grid = gridRef.current, sizer = sizerRef.current;
        if (!el || !grid || !sizer) return;
        const prev = zoomRef.current;
        const z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, next));
        if (z === prev) return;
        const contentX = (el.scrollLeft + anchorX) / prev;
        const contentY = (el.scrollTop + anchorY) / prev;
        zoomRef.current = z;
        grid.style.transform = `scale(${z})`;
        sizer.style.width = sizer.style.height = `${naturalPx * z}px`;
        el.scrollLeft = contentX * z - anchorX;
        el.scrollTop = contentY * z - anchorY;
    }, [naturalPx]);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        /** Client point → scroller-viewport layout px (undoes a scaled phone frame). */
        const toLocal = (clientX: number, clientY: number) => {
            const r = el.getBoundingClientRect();
            const ratio = r.width > 0 ? el.offsetWidth / r.width : 1;
            return { x: (clientX - r.left) * ratio, y: (clientY - r.top) * ratio, ratio };
        };
        const twoFinger = (e: TouchEvent) => {
            const [a, b] = [e.touches[0], e.touches[1]];
            const mid = toLocal((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
            return { ...mid, dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) * mid.ratio };
        };
        let pinch: { dist: number; zoom: number; x: number; y: number } | null = null;
        const onTouchStart = (e: TouchEvent) => {
            if (e.touches.length !== 2) return;
            const m = twoFinger(e);
            pinch = { dist: Math.max(1, m.dist), zoom: zoomRef.current, x: m.x, y: m.y };
        };
        const onTouchMove = (e: TouchEvent) => {
            if (!pinch || e.touches.length !== 2) return;
            // Ours, not the browser's: no native pan or page zoom while two fingers are down.
            if (e.cancelable) e.preventDefault();
            const m = twoFinger(e);
            // Both fingers moving together pan the board…
            el.scrollLeft -= m.x - pinch.x;
            el.scrollTop -= m.y - pinch.y;
            pinch.x = m.x;
            pinch.y = m.y;
            // …and their spread zooms it around the point between them.
            applyZoom(pinch.zoom * (m.dist / pinch.dist), m.x, m.y);
        };
        const onTouchEnd = (e: TouchEvent) => {
            if (!pinch || e.touches.length >= 2) return;
            pinch = null;
            setZoom(zoomRef.current);
        };
        // Desktop trackpad pinch arrives as ctrl + wheel.
        let wheelTimer = 0;
        const onWheel = (e: WheelEvent) => {
            if (!e.ctrlKey) return;
            e.preventDefault();
            const p = toLocal(e.clientX, e.clientY);
            applyZoom(zoomRef.current * Math.exp(-e.deltaY * 0.01), p.x, p.y);
            window.clearTimeout(wheelTimer);
            wheelTimer = window.setTimeout(() => setZoom(zoomRef.current), 150);
        };
        // iOS Safari: keep its own page-zoom gesture off the board.
        const blockGesture = (e: Event) => e.preventDefault();
        el.addEventListener("touchstart", onTouchStart, { passive: true });
        el.addEventListener("touchmove", onTouchMove, { passive: false });
        el.addEventListener("touchend", onTouchEnd);
        el.addEventListener("touchcancel", onTouchEnd);
        el.addEventListener("wheel", onWheel, { passive: false });
        el.addEventListener("gesturestart", blockGesture);
        el.addEventListener("gesturechange", blockGesture);
        return () => {
            window.clearTimeout(wheelTimer);
            el.removeEventListener("touchstart", onTouchStart);
            el.removeEventListener("touchmove", onTouchMove);
            el.removeEventListener("touchend", onTouchEnd);
            el.removeEventListener("touchcancel", onTouchEnd);
            el.removeEventListener("wheel", onWheel);
            el.removeEventListener("gesturestart", blockGesture);
            el.removeEventListener("gesturechange", blockGesture);
        };
    }, [applyZoom]);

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
            // The grid's rendered / natural size: the zoom times any phone-frame scale.
            const scale = grid.width / naturalPx || 1;
            const pitch = (cellPx + GAP_PX) * scale;
            const col = Math.floor((clientX - grid.left - GRID_PAD_PX * scale) / pitch);
            const row = Math.floor((clientY - grid.top - GRID_PAD_PX * scale) / pitch);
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
            // Grid coordinates of the window's centre, unzoomed (the grid starts GRID_PAD_PX in).
            const z = zoomRef.current;
            const x = (scroller.scrollLeft + scroller.clientWidth / 2) / z - GRID_PAD_PX;
            const y = (scroller.scrollTop + scroller.clientHeight / 2) / z - GRID_PAD_PX;
            return { row: clamp(Math.floor(y / pitch)), col: clamp(Math.floor(x / pitch)) };
        },
    }), [cellPx, naturalPx]);

    const placed = new Map(board.map((t) => [`${t.row},${t.col}`, t]));
    const pend = new Map(pending.map((t) => [`${t.row},${t.col}`, t]));
    // The wave's order: reading order along the line (a line is one row or one column, so
    // row-then-column sorts it left→right or top→bottom).
    const readingOrder = (tiles: { row: number; col: number }[]) =>
        new Map([...tiles].sort((a, b) => a.row - b.row || a.col - b.col).map((t, i) => [`${t.row},${t.col}`, i]));
    const waveOrder = readingOrder(pending);
    const lastPlayTiles = lastPlayTurn ? board.filter((t) => t.turn === lastPlayTurn) : [];
    const lastPlayOrder = readingOrder(lastPlayTiles);
    const cells = [];
    for (let row = 0; row < SENTENCE_TILES_BOARD_SIZE; row++) {
        for (let col = 0; col < SENTENCE_TILES_BOARD_SIZE; col++) {
            const key = `${row},${col}`;
            const tile = placed.get(key);
            const mine = pend.get(key);
            const isCentre = row === SENTENCE_TILES_CENTRE && col === SENTENCE_TILES_CENTRE;
            const isTarget = hover?.row === row && hover?.col === col;
            const isSelected = selectedCell?.row === row && selectedCell?.col === col;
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
                        // The drop target is the ink ring alone (owner, 2026-12-09: no moss fill); the square keeps its colour.
                        backgroundColor: !looksEmpty ? "transparent" : COLORS.card,
                        // The centre square's moss dot, painted as a background rather than a child
                        // element so it can show under a lifted tile without shifting the cell's
                        // flex-centred tile. 10 px across, like the 10 px dot it replaces.
                        backgroundImage: looksEmpty && isCentre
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
                    {tile && (
                        <SeatedTile
                            word={tile.word}
                            cellPx={cellPx}
                            face={committedFace(tile)}
                            selected={isSelected}
                            waveIndex={lastPlayWave > 0 ? lastPlayOrder.get(key) ?? null : null}
                            waveTrigger={lastPlayWave}
                        />
                    )}
                    {!tile && mine && (
                        // Seated like every board tile; the inner tile owns the drag (DraggableBoardTile).
                        <Box className="sentence-tiles-board__seated-tile" sx={seatedTileSx}>
                            <DraggableBoardTile
                                row={row}
                                col={col}
                                word={mine.word}
                                sizePx={cellPx}
                                face={pendingFace}
                                selected={isSelected}
                                draggable={pendingDraggable}
                                zoom={zoom}
                                waveIndex={playWave ? waveOrder.get(key) ?? null : null}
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
                // Fill the parent's free height (the game page's play area) rather than a fixed
                // cap, so the page around it never has to scroll.
                flex: 1,
                minHeight: 0,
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
            {/* The sizer is the scaled board's footprint (the scroll extent); the grid inside is
                laid out at natural size and scaled into it (Pinch zoom, header). */}
            <Box
                ref={sizerRef}
                className="sentence-tiles-board__sizer"
                style={{ width: naturalPx * zoom, height: naturalPx * zoom }}
                sx={{ position: "relative", overflow: "hidden" }}
            >
                <Box
                    ref={gridRef}
                    className="sentence-tiles-board__grid"
                    style={{ transform: `scale(${zoom})` }}
                    sx={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${SENTENCE_TILES_BOARD_SIZE}, ${cellPx}px)`,
                        gap: `${GAP_PX}px`,
                        padding: `${GRID_PAD_PX}px`,
                        width: "max-content",
                        transformOrigin: "0 0",
                    }}
                >
                    {cells}
                </Box>
            </Box>
        </Box>
    );
});

export default SentenceTilesBoard;
