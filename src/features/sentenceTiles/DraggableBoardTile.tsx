import { memo } from "react";
import { animated, useSpring } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import { COLORS } from "../../theme/colors";
import TileFace from "./TileFace";
import { HELD_TILE_SCALE, TILE_RADIUS_PX, tileStockShadow } from "./sentenceTilesStyles";
import { usePlayWave } from "./usePlayWave";

/**
 * DraggableBoardTile — one UNSENT tile on the board (placed this turn, from the hand or by
 * the solo AI), which can be picked up and moved to another free square, or dropped back on
 * the hand to take it off the board (docs/SENTENCE_TILES_GAME.md § "Pages" → "Moving unsent tiles").
 *
 * The gesture is DraggableHandTile's (acp's pickup): scale to HELD_TILE_SCALE, the cast shadow
 * eases out from under it, the tile tracks the finger 1:1 and the board lights the free square
 * under it (or, over the hand, the page outlines the slot it would return to). Released on a free square, `onDrop` moves it there
 * (this tile unmounts and a new one mounts in the target cell); released on the hand, `onDrop`
 * removes it from the board (it unmounts; a hand word reappears in its slot, an AI-laid tile is gone);
 * anywhere else it springs back to its own square. A tap (no travel past use-gesture's
 * threshold) is `onTap`, which shows the word in the page's info strip and selects the tile
 * (`selected`: the design-tray slab ring, tileStockShadow; raised over its neighbours so they
 * don't paint over the ring).
 *
 * Two things keep the drag from fighting the board's own panning:
 *   - `touch-action: none`, so a finger on the tile drags the tile rather than the scroller;
 *   - `data-drag-scroll="off"`, so a desktop mouse press on it never starts the board's
 *     click-and-drag pan (hooks/useDragScroll.ts).
 * The scroller clips its content (overflow + the edge fade), so a tile dragged past the edge
 * of the visible window disappears under the fade until it comes back.
 *
 * While the tile is off its square (held, or springing back home) it reports `onLiftChange(…, true)`
 * so the board paints that square as EMPTY underneath it (card face, the centre dot) instead of
 * a blank hole; `false` comes the moment it lands elsewhere, or when the spring home settles.
 *
 * PLAY WAVE (owner, 2026-12-09): while the page is judging a play, each unsent tile gets its
 * `waveIndex` in the line's reading order and hops after the one before it (usePlayWave, mode
 * one hop each), so a single wave runs through the words being played (owner, 2026-12-09: once, not
 * looping until the verdict; the page waits out that one pass, so it is never cut short). It moves `y` + `lift` on the same spring as the drag;
 * nothing can be dragged while judging.
 *
 * memo is load-bearing, as in DraggableHandTile: the board re-renders on every hover change
 * mid-drag, and a re-render must not hand the live gesture new props. Every prop is a
 * primitive or a stable callback.
 *
 * Layer: feature component. Rendered by SentenceTilesBoard.tsx.
 */

interface DraggableBoardTileProps {
    row: number;
    col: number;
    word: string;
    sizePx: number;
    /** Face colour; defaults to the cream card stock, like a committed tile. */
    face?: string;
    /** The tapped tile: wears the slab-tracing selection ring. */
    selected?: boolean;
    /** False off-turn / while busy: taps still work, drags do not. */
    draggable: boolean;
    /** The board's pinch zoom: the tile lives inside the scaled grid, so finger travel is divided by it. */
    zoom?: number;
    /** This tile's place in the line while a play is judged (PLAY WAVE); null = no wave. */
    waveIndex?: number | null;
    onTap: (row: number, col: number) => void;
    /** Pointer moved while held: light the drop target under it (a free square, or its slot in the hand), if any. */
    onHover: (row: number, col: number, clientX: number, clientY: number) => void;
    /** Released: move the tile from (row, col) to the square under the pointer, or return it to the hand. False = it can't land there. */
    onDrop: (row: number, col: number, clientX: number, clientY: number) => boolean;
    /** The tile left its square (true: picked up) or is back / gone (false: settled home, or landed elsewhere). */
    onLiftChange: (row: number, col: number, lifted: boolean) => void;
}

const SPRING = { tension: 400, friction: 30 };

function DraggableBoardTile({ row, col, word, sizePx, face = COLORS.cardFace, selected = false, draggable, zoom = 1, waveIndex = null, onTap, onHover, onDrop, onLiftChange }: DraggableBoardTileProps) {
    const [{ x, y, scale, lift }, api] = useSpring(() => ({ x: 0, y: 0, scale: 1, lift: 0 }));

    // PLAY WAVE: hop once, in turn, when the play is sent (usePlayWave).
    usePlayWave(api, waveIndex);

    const bind = useDrag(
        ({ tap, first, down, movement: [mx, my], xy: [px, py] }) => {
            if (tap) { onTap(row, col); return; }
            if (!draggable) return;
            if (down) {
                if (first) onLiftChange(row, col, true);
                // Inside the scaled grid: divide by the zoom so the tile stays under the finger.
                api.start({ x: mx / zoom, y: my / zoom, scale: HELD_TILE_SCALE, immediate: true });
                api.start({ lift: 1, config: SPRING });
                onHover(row, col, px, py);
                return;
            }
            // A landed drop unmounts this tile (re-rendered in the target cell, or gone back to
            // the hand), so its spring is deliberately left where it was let go, and its old
            // square is released at once. A refused drop flies home over the still-empty-looking
            // square, which only reverts to "occupied" once the tile has settled back on it.
            if (onDrop(row, col, px, py)) { onLiftChange(row, col, false); return; }
            api.start({ x: 0, y: 0, scale: 1, lift: 0, config: SPRING, onRest: () => onLiftChange(row, col, false) });
        },
        { filterTaps: true },
    );

    return (
        <animated.div
            {...bind()}
            className="sentence-tiles-board__pending-tile"
            role="button"
            aria-label={word}
            data-drag-scroll="off"
            style={{
                x,
                y,
                scale,
                position: "relative",
                // Above its neighbouring cells while held; level with them at rest.
                // Above its neighbouring cells while held; selected sits above them too (its ring
                // spills into the gap); otherwise level with them at rest.
                zIndex: lift.to((l) => (l > 0.01 ? 20 : selected ? 2 : 1)),
                borderRadius: TILE_RADIUS_PX,
                // Grounded (wall only) at rest, like every board tile; a cast shadow grows as it lifts.
                boxShadow: lift.to((l) => tileStockShadow(face, l > 0.01 ? l : null, selected)),
                touchAction: "none",
                cursor: draggable ? "grab" : "pointer",
            }}
        >
            <TileFace word={word} sizePx={sizePx} face={face} stock="none" />
        </animated.div>
    );
}

export default memo(DraggableBoardTile);
