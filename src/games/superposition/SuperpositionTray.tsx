import type { ReactNode, RefObject } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import type { Tile } from "./board";
import type { TrayLayout } from "./tray";
import TileGlyph from "./TileGlyph";
import { HINT_INK, SELECTED_INK, TRAY_CORNER_INSET_PX } from "./constants";

/** A slot's corner radius (px): the board tile's 15px corner scaled toward the mini's size. */
const SLOT_RADIUS_PX = 6;
/** The empty spot's dashed outline width (px). */
const EMPTY_SLOT_OUTLINE_PX = 2;
/** The empty spot's dash and gap lengths (px). CSS `dashed` picks its own (short) dashes, so the outline is an SVG stroke. */
const EMPTY_SLOT_DASH_PX = 6;
const EMPTY_SLOT_GAP_PX = 4;

/**
 * An empty slot's dashed outline, drawn inside the slot's box (the stroke inset by half its
 * width), so the spot is exactly the mini's footprint and its corner matches the mini's.
 */
const EmptySlotOutline: React.FC<{ sizePx: number }> = ({ sizePx }) => {
    const inset = EMPTY_SLOT_OUTLINE_PX / 2;
    return (
        <svg className="superposition-tray__empty-outline" width={sizePx} height={sizePx} style={{ display: "block" }} aria-hidden>
            <rect
                x={inset}
                y={inset}
                width={sizePx - EMPTY_SLOT_OUTLINE_PX}
                height={sizePx - EMPTY_SLOT_OUTLINE_PX}
                rx={SLOT_RADIUS_PX - inset}
                fill="none"
                stroke={COLORS.border}
                strokeWidth={EMPTY_SLOT_OUTLINE_PX}
                strokeDasharray={`${EMPTY_SLOT_DASH_PX} ${EMPTY_SLOT_GAP_PX}`}
            />
        </svg>
    );
};

interface SuperpositionTrayProps {
    /** The tray's element, for the board's hit-testing of `layout`'s slots. */
    trayRef: RefObject<HTMLDivElement | null>;
    tiles: readonly Tile[];
    /** The slot rects (`tray.ts` → `trayLayout`), measured by the board that hit-tests them. */
    layout: TrayLayout;
    hintedTileIds: readonly number[];
    /** The slot a loose drag would return to if dropped now (the finger is over the tray). */
    homingSlot: number | null;
    /**
     * A control pinned to the tray's bottom-right corner (the hint button). `layout` must have
     * been built with `TRAY_LAST_ROW_RIGHT_PX`, so no slot runs under it. It owns its own
     * pointer events (the tray takes none) and stops its press from reaching the board.
     */
    corner?: ReactNode;
}

/**
 * The tray: the band under the grid that every tile is dealt into, as a mini copy of itself
 * in its own slot. A slot whose tile is out on the board shows as an empty SPOT — a dashed
 * `COLORS.border` outline on the band's own ground (a recessed well until 2026-12-21) — so the
 * tile's way home stays visible.
 *
 * Presentational only: the board's single pointer handler does the hit-testing over the same
 * `layout` (a press must be able to start here and end on the grid, and back), so nothing in
 * here takes input.
 *
 * Layer: game component, presentational over `board.ts` / `tray.ts`. The Stage owns the tiles.
 * Doc: docs/SUPERPOSITION_GAME.md § Tray.
 */
const SuperpositionTray: React.FC<SuperpositionTrayProps> = ({ trayRef, tiles, layout, hintedTileIds, homingSlot, corner }) => {
    const bySlot = new Map(tiles.map((tile) => [tile.slot, tile]));
    return (
        <Box
            ref={trayRef}
            className="superposition-tray"
            sx={{
                position: "relative",
                flexShrink: 0,
                height: layout.height,
                // A hairline parts the tray from the grid; the band keeps the board's own ground.
                borderTop: `1px solid ${COLORS.rowBorder}`,
                pointerEvents: "none",
            }}
        >
            {layout.slots.map((rect, slot) => {
                const tile = bySlot.get(slot);
                const resting = tile?.inTray === true;
                const hinted = resting && hintedTileIds.includes(tile.id);
                const homing = slot === homingSlot;
                return (
                    <Box
                        key={slot}
                        className={`superposition-tray__slot${resting ? " superposition-tray__slot--filled" : " superposition-tray__slot--empty"}${homing ? " superposition-tray__slot--homing" : ""}`}
                        sx={{
                            position: "absolute",
                            left: rect.left,
                            top: rect.top,
                            width: rect.size,
                            height: rect.size,
                            boxSizing: "border-box",
                            borderRadius: `${SLOT_RADIUS_PX}px`,
                            // The homing ring is an extra OUTER ring, so the spot never shifts.
                            boxShadow: homing ? `0 0 0 2px ${SELECTED_INK}` : "none",
                        }}
                    >
                        {/* Empty: the dashed outline only. Filled: the mini covers the slot. */}
                        {!resting && <EmptySlotOutline sizePx={rect.size} />}
                        {resting && (
                            // The mini sits flush in its slot, covering it: an outlined white tile
                            // (the app's tappable-entity outline, CLAUDE.md "Buttons & cards").
                            <Box
                                className={`superposition-tray__mini${hinted ? " superposition-tray__mini--hinted" : ""}`}
                                sx={{
                                    width: "100%",
                                    height: "100%",
                                    boxSizing: "border-box",
                                    borderRadius: `${SLOT_RADIUS_PX}px`,
                                    backgroundColor: COLORS.white,
                                    border: `1px solid ${hinted ? HINT_INK : COLORS.border}`,
                                    boxShadow: hinted ? `0 0 0 1px ${HINT_INK}` : "none",
                                }}
                            >
                                <TileGlyph paths={tile.paths} fill={hinted ? HINT_INK : COLORS.onSurface} />
                            </Box>
                        )}
                    </Box>
                );
            })}
            {corner && (
                <Box
                    className="superposition-tray__corner"
                    sx={{ position: "absolute", right: TRAY_CORNER_INSET_PX, bottom: TRAY_CORNER_INSET_PX, display: "flex" }}
                >
                    {corner}
                </Box>
            )}
        </Box>
    );
};

export default SuperpositionTray;

