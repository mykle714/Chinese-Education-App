import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Box, Typography } from "@mui/material";
import { frameOverlayHost } from "../../components/overlayHost";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import { roundedEdgeRimLight } from "../../theme/roundedEdge";
import { SENTENCE_TILES_FREE_WORDS } from "../../../server/contracts/sentenceTiles";
import TileFace from "./TileFace";

/**
 * GrammarTray — the Grammar menu (docs/SENTENCE_TILES_GAME.md § "Free grammar tiles").
 *
 * The fourth action button (Grammar) raises this card just above itself. It lists every free
 * grammar word (SENTENCE_TILES_FREE_WORDS: 了 的 吗 吧 呢 得 地 着 过 啊) as a tile (its
 * particle pinyin printed inside, like every tile — TileFace) and a one-word caption. Tapping one closes the tray and hands the word to
 * the page, which drops it onto the board's free square nearest the middle of the visible
 * window. From there the player drags it into place, as with any unsent tile.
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

export default function GrammarTray({ anchor, onPick, onClose }: GrammarTrayProps) {
    const [pos, setPos] = useState<{ host: HTMLElement; left: number; bottom: number; width: number } | null>(null);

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
                sx={{ position: "absolute", inset: 0, zIndex: Z_INDEX, touchAction: "none" }}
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
                    animation: "sentenceTilesGrammarIn 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                    "@keyframes sentenceTilesGrammarIn": {
                        from: { opacity: 0, transform: "translateY(6px) scale(0.96)" },
                        to: { opacity: 1, transform: "none" },
                    },
                }}
            >
                <Typography
                    className="sentence-tiles-grammar__title"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: COLORS.textSecondary, textAlign: "center", paddingBottom: "8px" }}
                >
                    Free grammar tiles · 0 pts
                </Typography>
                <Box
                    className="sentence-tiles-grammar__grid"
                    sx={{ display: "grid", gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`, gap: `${GAP_PX}px` }}
                >
                    {SENTENCE_TILES_FREE_WORDS.map((f) => (
                        <Box
                            key={f.word}
                            component="button"
                            type="button"
                            role="menuitem"
                            className="sentence-tiles-grammar__item"
                            aria-label={`${f.word} ${f.pinyin}: ${f.definition}`}
                            onClick={() => onPick(f.word)}
                            sx={{
                                padding: "4px 0 2px",
                                border: "none",
                                background: "transparent",
                                borderRadius: "10px",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                gap: "3px",
                                cursor: "pointer",
                                touchAction: "manipulation",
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
        </>,
        pos.host,
    );
}
