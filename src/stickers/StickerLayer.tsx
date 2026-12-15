import { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@mui/system";
import StickerArt from "./StickerArt";
import { STICKER_ERASE_MS, STICKER_PLACE_MS, type StickerAnimation } from "./stickerArt";
import type { PlacedSticker } from "../api/stickers";

/**
 * StickerLayer — every sticker on a month's calendar, drawn over the whole day grid
 * (docs/CALENDAR_STICKERS.md § 5).
 *
 * ONE LAYER, NOT ONE PER CELL: a sticker may bleed into neighbouring cells, and the newest
 * placement draws on top across the whole month. A per-cell layer would let a later cell's
 * gridlines and figure paint over an earlier cell's bleeding sticker. The layer sits inside
 * the board face, whose `overflow: hidden` clips a sticker at the board's edge.
 *
 * POSITION NEEDS NO MEASURING. A day's cell is (col, row) in the 7-column grid of `rows`
 * rows, and a sticker's (x, y) is relative to that cell, so its centre is at
 *   left = (col + x) / 7,  top = (row + y) / rows      (fractions of the grid)
 * and its width is `size` cell-widths = size / 7 of the grid. Every calendar size, the
 * scene's zoom included, follows for free. Cells are 7:6, so `size` is in cell WIDTHS.
 *
 * THE STICKER IS THE LIVE ART (owner, 2026-12-12), animation and all: `StickerArt` draws the
 * flame (`BracketFlame` at the tier's floor) or the arena trophy (`TrophySticker`). OFF SCREEN, ITS ANIMATIONS PAUSE: a month can hold 30+ burning
 * flames, so an IntersectionObserver pauses every CSS animation in the layer while it is
 * out of view (e.g. the AccountSheet's calendar scrolled away).
 *
 * LAYER: client presentational component (src/stickers). Rendered by
 * src/components/MonthlyCalendar.tsx. Pointer-transparent: it never takes a touch.
 */

/** Placement: pressed down onto the paper — big and faint, a slight overshoot, then flat. */
const STAMP = keyframes`
    0%   { transform: scale(1.9); opacity: 0; }
    55%  { transform: scale(0.88); opacity: 1; }
    75%  { transform: scale(1.06); }
    100% { transform: scale(1); opacity: 1; }
`;
/** Upgrade: the old tier peels away — a twist, a shrink, gone. */
const PEEL = keyframes`
    0%   { transform: scale(1) rotate(0deg); opacity: 1; }
    30%  { transform: scale(1.12) rotate(-6deg); opacity: 1; }
    100% { transform: scale(0) rotate(40deg); opacity: 0; }
`;

interface StickerLayerProps {
    stickers: readonly PlacedSticker[];
    /** Blank cells before the 1st (the 1st's weekday, Sunday-first). */
    leadingBlanks: number;
    /** The grid's week rows. */
    rows: number;
    /** Per-sticker one-shot animations, by id. */
    animations?: Readonly<Record<number, StickerAnimation>>;
}

const COLUMNS = 7;

export default function StickerLayer({ stickers, leadingBlanks, rows, animations }: StickerLayerProps) {
    const layerRef = useRef<HTMLDivElement | null>(null);
    const [onScreen, setOnScreen] = useState(true);

    useEffect(() => {
        const el = layerRef.current;
        if (!el || typeof IntersectionObserver === "undefined") return;
        const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <Box
            ref={layerRef}
            className={`sticker-layer${onScreen ? "" : " sticker-layer--paused"}`}
            aria-hidden
            sx={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                // Over the cells' dates and today's outline (zIndex 1); under the minutes
                // figures, which MonthlyCalendar lifts to zIndex 3 in minutes mode.
                zIndex: 2,
                "&.sticker-layer--paused *": { animationPlayState: "paused !important" },
            }}
        >
            {stickers.map((sticker) => {
                const day = Number(sticker.streakDate.slice(8, 10));
                if (!Number.isFinite(day)) return null;
                const index = leadingBlanks + day - 1;
                const col = index % COLUMNS;
                const row = Math.floor(index / COLUMNS);
                const animation = animations?.[sticker.id];
                return (
                    <Box
                        key={sticker.id}
                        className={`sticker-layer__sticker sticker-layer__sticker--${sticker.kind}`}
                        style={{
                            left: `${((col + sticker.x) / COLUMNS) * 100}%`,
                            top: `${((row + sticker.y) / rows) * 100}%`,
                            width: `${(sticker.size / COLUMNS) * 100}%`,
                            transform: `translate(-50%, -50%) rotate(${sticker.angle}deg)`,
                        }}
                        sx={{ position: "absolute", aspectRatio: "1 / 1" }}
                    >
                        <Box
                            className="sticker-layer__art"
                            sx={{
                                width: "100%",
                                height: "100%",
                                ...(animation === "place" && { animation: `${STAMP} ${STICKER_PLACE_MS}ms cubic-bezier(0.2, 0.8, 0.3, 1) both` }),
                                ...(animation === "erase" && { animation: `${PEEL} ${STICKER_ERASE_MS}ms ease-in both` }),
                            }}
                        >
                            {/* The sticker IS the live art (see header); its px size is overridden to fill the box. */}
                            <StickerArt
                                className={`sticker-layer__art-${sticker.kind}`}
                                kind={sticker.kind}
                                tier={sticker.tier}
                                size={24}
                                phaseOffsetMs={sticker.id * 137}
                                sx={{ display: "block", width: "100%", height: "100%", overflow: "visible" }}
                            />
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
}
