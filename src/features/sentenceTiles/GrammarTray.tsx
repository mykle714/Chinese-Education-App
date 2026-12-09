import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDrag } from "@use-gesture/react";
import { createPortal } from "react-dom";
import { Box, Typography } from "@mui/material";
import { frameOverlayHost } from "../../components/overlayHost";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import { roundedEdgeRimLight } from "../../theme/roundedEdge";
import { SENTENCE_TILES_FREE_GROUPS, SENTENCE_TILES_FREE_WORDS, type SentenceTilesFreeGroup } from "../../../server/contracts/sentenceTiles";
import TileFace from "./TileFace";
import { HELD_TILE_SCALE, TILE_RADIUS_PX, tileStockShadow } from "./sentenceTilesStyles";

/**
 * GrammarTray — the Grammar menu (docs/SENTENCE_TILES_GAME.md § "Free grammar tiles").
 *
 * The fourth action button (Free) raises this card just above itself. It lists the free words
 * (SENTENCE_TILES_FREE_WORDS) on three TABS (owner, 2026-12-09; SENTENCE_TILES_FREE_GROUPS):
 * Particles (了 的 吗 吧 呢 得 地 着 过 啊), Measure words (个 本 只 杯 次 些) and Misc (the helper
 * words 都 也 就 很 不 还). Every tab fits two rows of five, so switching never resizes the card,
 * and the last tab used is remembered for the session (`lastTab`). Each word shows as a tile (its grammar-reading pinyin printed inside, like every tile — TileFace) and a one-word caption. Tapping one closes the tray and hands the word to
 * the page, which drops it onto the board's free square nearest the middle of the visible
 * window. From there the player drags it into place, as with any unsent tile.
 *
 * DRAG OUT (owner, 2026-12-09). A tray tile can also be DRAGGED straight onto the board:
 *   - pressing and moving a tile lifts a GHOST copy (board-tile size, `dragSizePx`, held scale
 *     and lifted shadow, in the player's face colour) that tracks the finger 1:1;
 *   - the moment the drag starts, the panel (and its tap catcher) fade out (owner, 2026-12-09;
 *     until then it waited for the finger to leave the panel) — the tray stays MOUNTED, because
 *     unmounting would end the live gesture — and the board lights the free square under the
 *     ghost (`onDragHover`);
 *   - release: `onDragDrop` places the word on the square under it (or, off the board, places
 *     nothing), then the tray closes either way. There is no cancel-by-returning: the panel is
 *     already gone.
 * The ghost is positioned by writing its transform straight to the DOM (no React state per
 * pointer move). A drag swallows the native click its release would fire (`dragged` ref), so a
 * drag never also counts as a tap. Rects are divided by the host's rendered/layout ratio so a
 * scaled phone frame still lines the ghost up with the finger.
 *
 * LOOK: a card-stock panel like the Menu popover (components/menuPopover/MenuPopover.tsx): the
 * cream `cardFace` on a 4px `cardWall` lip with the rounded edge's rim light and a floating cast
 * shadow. It carries the app's hairline outline (CLAUDE.md § Buttons & cards), which the Menu
 * popover drops to match the slab footer; nothing here matches the footer. The tiles inside are
 * the game's own card stock (TileFace, grounded), so a menu tile looks like the tile it places.
 *
 * WHERE IT MOUNTS. Portalled to the phone frame (frameOverlayHost) with a transparent catcher
 * under it: a tap outside closes it without reaching the page. It is not a dim, because the
 * player should still see the board it is about to place onto.
 *
 * Layer: feature component. Rendered by SentenceTilesGamePage.tsx.
 */

interface GrammarTrayProps {
    /** The Grammar button: the tray rises above it, centred on it. */
    anchor: HTMLElement;
    onPick: (word: string) => void;
    onClose: () => void;
    /** A tile dragged out of the panel moved: light the free square under the pointer (null-safe). */
    onDragHover: (clientX: number, clientY: number) => void;
    /** A tile dragged out of the panel was released: place it on the square under the pointer. */
    onDragDrop: (word: string, clientX: number, clientY: number) => void;
    /** The ghost's side, px: the board's cell size, so it previews the tile it will become. */
    dragSizePx: number;
    /** The ghost's face colour (the player's hue, as the placed tile will wear). */
    dragFace: string;
}

const COLUMNS = 5;
const TILE_PX = 44;
const CELL_W = 58;
const GAP_PX = 6;
const PAD_PX = 12;
const LIP_PX = 4;
/** Space between the tray's lip and the top of the button. */
const ANCHOR_GAP_PX = 10;
/** The tray keeps at least this far inside the frame's edges. */
const FRAME_MARGIN = 8;
const TRAY_WIDTH = COLUMNS * CELL_W + (COLUMNS - 1) * GAP_PX + PAD_PX * 2;
const Z_INDEX = 1340;
/** How far a press must travel before it becomes a drag (a shorter wobble is still a tap), px. */
const DRAG_START_PX = 6;

/** The tab the menu last showed: it reopens there for the rest of the session. */
let lastTab: SentenceTilesFreeGroup = SENTENCE_TILES_FREE_GROUPS[0].id;

export default function GrammarTray({ anchor, onPick, onClose, onDragHover, onDragDrop, dragSizePx, dragFace }: GrammarTrayProps) {
    const [tab, setTab] = useState<SentenceTilesFreeGroup>(lastTab);
    const pickTab = (next: SentenceTilesFreeGroup) => { lastTab = next; setTab(next); };
    const [pos, setPos] = useState<{ host: HTMLElement; left: number; bottom: number; width: number } | null>(null);
    const ghostRef = useRef<HTMLDivElement>(null);
    /** The word being dragged (the ghost shows while set). */
    const [dragWord, setDragWord] = useState<string | null>(null);
    /** A tile is being dragged out: the panel is hidden (still mounted) and the board is the target. */
    const [draggingOut, setDraggingOut] = useState(false);
    /** A drag is under way (past DRAG_START_PX). */
    const activeRef = useRef(false);
    /** Set by a drag so the click its release fires is not also a tap; cleared right after. */
    const dragged = useRef(false);
    /** The last pointer point, so the ghost can be placed the moment it mounts. */
    const lastPt = useRef({ x: 0, y: 0 });

    /** Put the ghost's centre on a viewport point (in the host's layout px, see the header). */
    const moveGhost = useCallback((clientX: number, clientY: number) => {
        const ghost = ghostRef.current;
        const host = pos?.host;
        if (!ghost || !host) return;
        const r = host.getBoundingClientRect();
        const ratio = r.width > 0 ? host.offsetWidth / r.width : 1;
        const x = (clientX - r.left) * ratio - dragSizePx / 2;
        const y = (clientY - r.top) * ratio - dragSizePx / 2;
        ghost.style.transform = `translate(${x}px, ${y}px) scale(${HELD_TILE_SCALE})`;
    }, [pos, dragSizePx]);

    // The ghost mounts on the render after the drag starts: place it before that frame paints.
    useLayoutEffect(() => {
        if (dragWord) moveGhost(lastPt.current.x, lastPt.current.y);
    }, [dragWord, moveGhost]);

    const bind = useDrag(
        ({ args: [word], down, last, tap, movement: [mx, my], xy: [px, py] }) => {
            if (tap) return; // a tap is the button's own click (onPick)
            lastPt.current = { x: px, y: py };
            if (!activeRef.current) {
                // A press only becomes a drag once it travels, so a tap never flashes a ghost.
                if (!down || Math.hypot(mx, my) < DRAG_START_PX) return;
                activeRef.current = true;
                dragged.current = true;
                setDragWord(word as string);
                // The panel gets out of the way at once, so the whole board is reachable.
                setDraggingOut(true);
            }
            moveGhost(px, py);
            if (!last) {
                onDragHover(px, py);
                return;
            }
            activeRef.current = false;
            setDragWord(null);
            // The release's click (if any) fires before this timeout: swallow it, then re-arm taps.
            setTimeout(() => { dragged.current = false; }, 0);
            onDragDrop(word as string, px, py);
            onClose();
        },
        { filterTaps: true },
    );

    useLayoutEffect(() => {
        const host = frameOverlayHost(anchor);
        const hostRect = host.getBoundingClientRect();
        const rect = anchor.getBoundingClientRect();
        const width = Math.min(TRAY_WIDTH, hostRect.width - FRAME_MARGIN * 2);
        const centre = rect.left + rect.width / 2 - hostRect.left;
        const left = Math.max(FRAME_MARGIN, Math.min(hostRect.width - FRAME_MARGIN - width, centre - width / 2));
        // `bottom` measured from the host's bottom edge, so the tray grows upward from the button.
        const bottom = hostRect.bottom - rect.top + ANCHOR_GAP_PX;
        setPos({ host, left, bottom, width });
    }, [anchor]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    if (!pos) return null;

    return createPortal(
        <>
            <Box
                className="sentence-tiles-grammar__catcher"
                onClick={onClose}
                sx={{ position: "absolute", inset: 0, zIndex: Z_INDEX, touchAction: "none", display: draggingOut ? "none" : "block" }}
            />
            <Box
                className="sentence-tiles-grammar"
                role="menu"
                aria-label="Free grammar tiles"
                sx={{
                    position: "absolute",
                    left: pos.left,
                    bottom: pos.bottom,
                    width: pos.width,
                    zIndex: Z_INDEX + 1,
                    boxSizing: "border-box",
                    padding: `${PAD_PX - 2}px ${PAD_PX}px ${PAD_PX}px`,
                    backgroundColor: COLORS.cardFace,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "14px",
                    boxShadow: `${roundedEdgeRimLight(COLORS.cardFace)}, 0 ${LIP_PX}px 0 ${COLORS.cardWall}, ${SHADOW.float}`,
                    transformOrigin: "50% 100%",
                    // Dragging a tile out hides it (kept mounted: see DRAG OUT).
                    opacity: draggingOut ? 0 : 1,
                    pointerEvents: draggingOut ? "none" : "auto",
                    transition: "opacity 120ms ease-out",
                    animation: "sentenceTilesGrammarIn 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                    "@keyframes sentenceTilesGrammarIn": {
                        from: { opacity: 0, transform: "translateY(6px) scale(0.96)" },
                        to: { opacity: 1, transform: "none" },
                    },
                }}
            >
                {/* Tabs. The selected one is the footer selector's look: a flat cardBeige rounded
                    rectangle with the hairline outline; the others are bare secondary text. */}
                <Box className="sentence-tiles-grammar__tabs" role="tablist" sx={{ display: "flex", gap: "4px", paddingBottom: "6px" }}>
                    {SENTENCE_TILES_FREE_GROUPS.map((g) => {
                        const selected = g.id === tab;
                        return (
                            <Box
                                key={g.id}
                                component="button"
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                className={`sentence-tiles-grammar__tab${selected ? " sentence-tiles-grammar__tab--selected" : ""}`}
                                onClick={() => pickTab(g.id)}
                                sx={{
                                    flex: 1,
                                    padding: "5px 0",
                                    borderRadius: "9px",
                                    border: `1px solid ${selected ? COLORS.border : "transparent"}`,
                                    backgroundColor: selected ? COLORS.cardBeige : "transparent",
                                    fontFamily: FONTS.sans,
                                    fontSize: SIZE.caption,
                                    fontWeight: WEIGHT.semibold,
                                    color: selected ? COLORS.onSurface : COLORS.textSecondary,
                                    cursor: "pointer",
                                    touchAction: "manipulation",
                                }}
                            >
                                {g.label}
                            </Box>
                        );
                    })}
                </Box>
                <Typography
                    className="sentence-tiles-grammar__note"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, color: COLORS.textSecondary, textAlign: "center", paddingBottom: "6px" }}
                >
                    Free tiles · 0 pts
                </Typography>
                <Box
                    className="sentence-tiles-grammar__grid"
                    sx={{ display: "grid", gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`, gap: `${GAP_PX}px` }}
                >
                    {SENTENCE_TILES_FREE_WORDS.filter((f) => f.group === tab).map((f) => (
                        <Box
                            key={f.word}
                            component="button"
                            type="button"
                            role="menuitem"
                            className="sentence-tiles-grammar__item"
                            aria-label={`${f.word} ${f.pinyin}: ${f.definition}`}
                            {...bind(f.word)}
                            // A drag's release fires a click too; only a real tap picks.
                            onClick={() => { if (!dragged.current) onPick(f.word); }}
                            sx={{
                                padding: "4px 0 2px",
                                border: "none",
                                background: "transparent",
                                borderRadius: "10px",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                gap: "3px",
                                cursor: "grab",
                                // `none`: a finger on a tile drags the tile.
                                touchAction: "none",
                                "&:active": { backgroundColor: COLORS.cardBeige },
                            }}
                        >
                            <TileFace word={f.word} sizePx={TILE_PX} />
                            <Typography className="sentence-tiles-grammar__label" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, lineHeight: LEADING.tight, color: COLORS.textSecondary, whiteSpace: "nowrap", marginTop: "3px" }}>
                                {f.label}
                            </Typography>
                        </Box>
                    ))}
                </Box>
            </Box>
            {/* The dragged ghost: above the panel and the board, never a hit target. */}
            {dragWord && (
                <Box
                    ref={ghostRef}
                    className="sentence-tiles-grammar__ghost"
                    sx={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        zIndex: Z_INDEX + 2,
                        pointerEvents: "none",
                        borderRadius: `${TILE_RADIUS_PX}px`,
                        boxShadow: tileStockShadow(dragFace, 1),
                        transformOrigin: "50% 50%",
                    }}
                >
                    <TileFace word={dragWord} sizePx={dragSizePx} face={dragFace} stock="none" />
                </Box>
            )}
        </>,
        pos.host,
    );
}
