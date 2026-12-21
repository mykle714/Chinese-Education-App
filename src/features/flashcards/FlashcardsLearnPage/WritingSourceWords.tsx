import { forwardRef, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Box } from "@mui/material";
import { ChevronRight } from "@mui/icons-material";
import MiniCard from "../../../components/MiniCard";
import PageDots from "../../../components/PageDots";
import { MICRO_CARD_MAX_CHARS, MINI_CARD_DIMENSIONS, type MiniCardSize } from "../../../components/miniCardFace";
import { cardStockOverhangPx, GROUND_SHADOW_VAR_NAME, STILL_CARD_STOCKS } from "../../../components/miniCardStock";
import { useScreenOverlayHost } from "../../../hooks/useScreenOverlayHost";
import { useSwipePager } from "../../../hooks/useSwipePager";
import type { UsedInItem } from "../../../types";
import { COLORS, DATA_TYPE } from "../../../theme";
import { SIZE, WEIGHT } from "../../../theme/scale";
import { SHADOW } from "../../../theme/shadows";
import { shadowTone } from "../../../theme/shadeHex";
import { halfKeycapSx } from "../../../theme/halfKeycap";

/**
 * WritingSourceWords — the writing-flp card's "Used in" button and the popover it opens
 * (docs/WRITING_PRACTICE_REWORK.md § 3b "Source words"). The writing flp deals single
 * characters, each in the deck because it appears in some of the learner's sorted words
 * (dal/shared/writingDeck.ts); the popover names those words, so the learner can see WHICH
 * words the character is from.
 *
 * - The card itself shows only the button (owner, 2026-12-19; the first three words
 *   used to be printed on the card), on the right of the card's tool row beside Clear /
 *   Undo / the assist key (WritingCardFace → `FaceToolRow`, 2026-12-21). It is a
 *   `WritingCardKey` (below): a neutral HALF KEYCAP (theme/halfKeycap.ts — the Reader's
 *   neutral pair: white face on a grey lip, owner 2026-12-21; it was a flat outlined
 *   capsule labelled "More").
 * - The popover is a strip of pages swiped sideways (`useSwipePager`), 3 × 2 cards a page,
 *   most frequent word first (the server's order —
 *   VocabEntryDAL.findWritingSourceWordsForCharacters).
 * - Which words, on which card: `cardsFor`.
 * - On the card FRONT the character is drawn as `?` (`maskChar`) unless the level previews
 *   the whole character anyway (levels 1–3; `previewShowsWholeCharacter`). The BACK (the
 *   reveal) never masks — the host (WritingCardFace) passes `maskChar` undefined there.
 * - Renders nothing when there are no words (a character in the deck only as the
 *   learner's own 1-character card).
 *
 * Taps: the button stops its click, so it never reaches the card's own tap (submit on the
 * front, dismiss on the back). The word cards are inert — the eip is gated until submit on
 * the writing flp.
 *
 * Layer: flp presentation (client). Referenced by: WritingCardFace.tsx.
 */

export interface WritingSourceWordsProps {
    words: UsedInItem[];
    /** The card's character, drawn as ? in every word — or undefined at levels that preview it. */
    maskChar: string | undefined;
    /** False for the peeking / flying card: draw only, the button is inert. */
    interactive: boolean;
}

/**
 * The words to show and the mini card size they are drawn at. The `micro` card holds two
 * characters, so longer words are left out; a character whose words are ALL longer shows
 * them on the `compact` card instead, so the popover is never empty for a character that
 * has source words.
 */
function cardsFor(words: UsedInItem[]): { shown: UsedInItem[]; size: MiniCardSize } {
    const short = words.filter((w) => [...w.entryKey].length <= MICRO_CARD_MAX_CHARS);
    return short.length > 0 ? { shown: short, size: "micro" } : { shown: words, size: "compact" };
}

export default function WritingSourceWords({ words, maskChar, interactive }: WritingSourceWordsProps) {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const close = useCallback(() => setOpen(false), []);
    // A card that stops being interactive (it was sent off) must not keep a popover up.
    useEffect(() => { if (!interactive) setOpen(false); }, [interactive]);

    if (words.length === 0) return null;
    const { shown, size } = cardsFor(words);

    return (
        <Box className="writing-source-words" sx={{ display: "flex" }}>
            <WritingCardKey
                ref={buttonRef}
                className="writing-source-words__more"
                ariaLabel={`Used in: ${shown.length} words with this character`}
                popup
                expanded={open}
                disabled={!interactive}
                // An inert (peeking / flying) card draws the key as-is, not faded.
                dimWhenDisabled={false}
                onPress={() => setOpen(true)}
                sx={{ gap: 0.25, pl: 1.25, pr: 0.75 }}
            >
                Used in
                <ChevronRight className="writing-source-words__more-icon" sx={{ fontSize: 16 }} />
            </WritingCardKey>
            <SourceWordsPopover open={open} onClose={close} anchorEl={buttonRef.current} words={shown} size={size} maskChar={maskChar} />
        </Box>
    );
}

/** A writing-card key's height, px (its 2px lip paints below this). */
const CARD_KEY_HEIGHT = 26;

/**
 * WritingCardKey — one key of the writing-flp card's tool row (WritingCardFace →
 * `FaceToolRow`): Clear, Undo, the level's assist key and "Used in". A neutral HALF KEYCAP
 * (theme/halfKeycap.ts — the Reader's neutral pair: white face on a grey lip, which stands
 * out on the cream card face). Its 2px lip paints below the box.
 *
 * Never lets a press reach the card: the card's click would submit / dismiss, and its
 * touch / mouse handlers would read a slipping press as a swipe attempt
 * (useWritingFlashcard → swipeHandlers).
 *
 * Layer: flp presentation (client). Referenced by: WritingCardFace.tsx, this file.
 */
export const WritingCardKey = forwardRef<HTMLButtonElement, {
    className: string;
    children: ReactNode;
    onPress: () => void;
    disabled?: boolean;
    /** Fade the label while disabled (default). "Used in" turns this off: an inert card draws it as-is. */
    dimWhenDisabled?: boolean;
    ariaLabel?: string;
    /** The key opens a dialog (aria-haspopup), currently `expanded`. */
    popup?: boolean;
    expanded?: boolean;
    sx?: Record<string, unknown>;
}>(function WritingCardKey({ className, children, onPress, disabled = false, dimWhenDisabled = true, ariaLabel, popup = false, expanded, sx }, ref) {
    return (
        <Box
            component="button"
            type="button"
            ref={ref}
            className={`writing-card-key ${className}`}
            aria-label={ariaLabel}
            aria-haspopup={popup ? "dialog" : undefined}
            aria-expanded={popup ? expanded : undefined}
            disabled={disabled}
            onMouseDown={stopPropagation}
            onTouchStart={stopPropagation}
            onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                if (!disabled) onPress();
            }}
            sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                height: CARD_KEY_HEIGHT,
                px: 1,
                color: COLORS.onSurface,
                fontFamily: "inherit",
                fontSize: SIZE.caption,
                fontWeight: WEIGHT.semibold,
                whiteSpace: "nowrap",
                cursor: disabled ? "default" : "pointer",
                WebkitTapHighlightColor: "transparent",
                ...halfKeycapSx({ face: COLORS.white, lip: COLORS.grey, outline: COLORS.border }),
                "&:disabled": { color: dimWhenDisabled ? COLORS.textFaint : COLORS.onSurface },
                ...sx,
            }}
        >
            {children}
        </Box>
    );
});

// ── The popover ─────────────────────────────────────────────────────────────────────

const ENTER_MS = 200;
const EXIT_MS = 140;
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Above the footer's 100, like every dim (src/components/overlayHost.ts § "THE RULE FOR A DIM"). */
const Z_INDEX = 200;
const POPOVER_WIDTH = 290;
/** A page: 3 cards across, 2 rows. */
const PAGE_COLUMNS = 3;
const PAGE_ROWS = 2;
const PAGE_SIZE = PAGE_COLUMNS * PAGE_ROWS;
/** Gaps between the cards, px. */
const COLUMN_GAP = 14;
const ROW_GAP = 16;
/** The popover's parts, px: fixed, so its height is known before it is placed (`popoverHeight`). */
const TITLE_HEIGHT = 36;
const PAGE_PAD_TOP = 4;
const PAGE_PAD_BOTTOM = 8;
const DOTS_HEIGHT = 24;

/** The popover's height for `count` cards of `size`; every page is as tall as the first. */
function popoverHeight(count: number, size: MiniCardSize): number {
    const rows = Math.min(PAGE_ROWS, Math.ceil(count / PAGE_COLUMNS));
    const cards = rows * MINI_CARD_DIMENSIONS[size].height + (rows - 1) * ROW_GAP;
    return TITLE_HEIGHT + PAGE_PAD_TOP + cards + cardStockOverhangPx(size) + PAGE_PAD_BOTTOM + (count > PAGE_SIZE ? DOTS_HEIGHT : 0);
}
/** Smallest gap kept between the popover and the phone frame's edges, px. */
const FRAME_MARGIN = 12;
/** Gap between the button's bottom and the popover's top, px. */
const ANCHOR_GAP = 8;

/** Keeps an event inside the popover's portal (see the portal root's comment). */
function stopPropagation(e: React.SyntheticEvent) {
    e.stopPropagation();
}

/**
 * The source words, under the "Used in" button and centred in the phone frame like it. A DIM,
 * so it portals to the phone frame (`useScreenOverlayHost`) behind a scrim that dims
 * everything, footer included. A WHITE sheet (SteppedHelpPopup's look), not card stock:
 * the word cards on it are cream and need the contrast (owner, 2026-12-19).
 *
 * The words are mini cards on td's card stock (`STILL_CARD_STOCKS`: no press, since a tap
 * does nothing), in a strip of pages that follows the finger. PageDots count the pages,
 * absent when there is one. The arrow keys turn pages too.
 *
 * Closes on a scrim tap or Escape. Placement is measured once per open; the card does
 * not move while it is open (its taps are swallowed by the scrim).
 */
function SourceWordsPopover({ open, onClose, anchorEl, words, size, maskChar }: {
    open: boolean;
    onClose: () => void;
    anchorEl: HTMLElement | null;
    words: UsedInItem[];
    size: MiniCardSize;
    maskChar: string | undefined;
}) {
    // Mount → next frame "shown" (enter transition); close → transition out, then unmount.
    const [mounted, setMounted] = useState(open);
    const [shown, setShown] = useState(false);
    useEffect(() => {
        if (open) {
            setMounted(true);
            const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
            return () => cancelAnimationFrame(raf);
        }
        setShown(false);
        const t = window.setTimeout(() => setMounted(false), EXIT_MS);
        return () => window.clearTimeout(t);
    }, [open]);

    const { anchorRef, host } = useScreenOverlayHost(mounted);

    const pageCount = Math.ceil(words.length / PAGE_SIZE);
    const [page, setPage] = useState(0);
    const swipe = useSwipePager(page, pageCount, setPage);

    // The popover's top inside the host (the phone frame): under the button, but pulled up
    // when the whole popover would not fit below it. Centred across by CSS.
    const height = popoverHeight(words.length, size);
    const [top, setTop] = useState<number | null>(null);
    useEffect(() => {
        if (!open || !host || !anchorEl) return;
        const hostRect = host.getBoundingClientRect();
        const underButton = anchorEl.getBoundingClientRect().bottom - hostRect.top + ANCHOR_GAP;
        const lowest = hostRect.height - height - FRAME_MARGIN;
        setTop(Math.max(FRAME_MARGIN, Math.min(underButton, lowest)));
        setPage(0); // every open starts at the most frequent words
    }, [open, host, anchorEl, height]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowRight") setPage((p) => Math.min(pageCount - 1, p + 1));
            else if (e.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose, pageCount]);

    const transition = shown
        ? `transform ${ENTER_MS}ms ${EASING}, opacity ${ENTER_MS}ms ${EASING}`
        : `transform ${EXIT_MS}ms ease-in, opacity ${EXIT_MS}ms ease-in`;

    return (
        <>
            <span ref={anchorRef} hidden />
            {host && mounted && top !== null && createPortal(
                // React events bubble through a portal to the React parent — here the card,
                // whose touch/mouse handlers read a moving press as a submit or dismiss tap
                // (useWritingFlashcard → swipeHandlers) and whose click submits. Stop them all
                // at the portal's root, so turning a page or tapping the scrim stays here.
                <Box
                    className="writing-source-words-popover__root"
                    onClick={stopPropagation}
                    onMouseDown={stopPropagation}
                    onTouchStart={stopPropagation}
                    onTouchMove={stopPropagation}
                    onTouchEnd={stopPropagation}
                    sx={{ display: "contents" }}
                >
                    <Box
                        className="writing-source-words-popover__scrim"
                        onClick={onClose}
                        sx={{
                            position: "absolute",
                            inset: 0,
                            zIndex: Z_INDEX,
                            bgcolor: COLORS.scrim,
                            touchAction: "none",
                            opacity: shown ? 1 : 0,
                            transition: `opacity ${shown ? ENTER_MS : EXIT_MS}ms ease`,
                        }}
                    />
                    <Box
                        className="writing-source-words-popover"
                        role="dialog"
                        aria-label={`${words.length} words with this character`}
                        // The cards' cast shadow is cut from the ground they lie on.
                        style={{ [GROUND_SHADOW_VAR_NAME]: shadowTone(COLORS.white) } as React.CSSProperties}
                        sx={{
                            position: "absolute",
                            top,
                            left: 0,
                            right: 0,
                            mx: "auto",
                            width: POPOVER_WIDTH,
                            maxWidth: `calc(100% - ${FRAME_MARGIN * 2}px)`,
                            height,
                            overflow: "hidden",
                            zIndex: Z_INDEX + 1,
                            display: "flex",
                            flexDirection: "column",
                            boxSizing: "border-box",
                            borderRadius: "20px",
                            bgcolor: COLORS.white,
                            boxShadow: SHADOW.popover,
                            transformOrigin: "top center",
                            opacity: shown ? 1 : 0,
                            transform: shown ? "none" : "translateY(-6px) scale(0.95)",
                            transition,
                        }}
                    >
                        <Box
                            className="writing-source-words-popover__title"
                            sx={{ ...DATA_TYPE, height: TITLE_HEIGHT, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: SIZE.micro, fontWeight: WEIGHT.semibold, color: COLORS.textFaint }}
                        >
                            This character is found in these words:
                        </Box>
                        <Box
                            className="writing-source-words-popover__viewport"
                            {...swipe.handlers}
                            sx={{ flex: 1, minHeight: 0, overflow: "hidden", touchAction: "none", cursor: pageCount > 1 ? (swipe.dragging ? "grabbing" : "grab") : "default" }}
                        >
                            <Box
                                className="writing-source-words-popover__strip"
                                sx={{
                                    display: "flex",
                                    // Off while dragging, so the strip tracks the finger 1:1.
                                    transition: swipe.dragging ? "none" : `transform 280ms ${EASING}`,
                                    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                                }}
                                style={{ transform: `translateX(calc(${-page * 100}% + ${swipe.dragDx}px))` }}
                            >
                                {Array.from({ length: pageCount }, (_, p) => (
                                    <Box
                                        key={p}
                                        className="writing-source-words-popover__page"
                                        aria-hidden={p !== page}
                                        sx={{
                                            flex: "0 0 100%",
                                            display: "grid",
                                            // Fewer than a full row closes up, centred; a later page keeps the columns.
                                            gridTemplateColumns: `repeat(${Math.min(PAGE_COLUMNS, words.length)}, ${MINI_CARD_DIMENSIONS[size].width}px)`,
                                            columnGap: `${COLUMN_GAP}px`,
                                            rowGap: `${ROW_GAP}px`,
                                            justifyContent: "center",
                                            alignContent: "start",
                                            pt: `${PAGE_PAD_TOP}px`,
                                        }}
                                    >
                                        {words.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE).map((word) => (
                                            <MiniCard
                                                key={word.entryKey}
                                                className="writing-source-words-popover__card"
                                                size={size}
                                                language="zh"
                                                entryKey={word.entryKey}
                                                maskChar={maskChar}
                                                pronunciation={word.pronunciation}
                                                definition={word.definition ?? ""}
                                                background={STILL_CARD_STOCKS[size].rim}
                                                sx={STILL_CARD_STOCKS[size].sx}
                                            />
                                        ))}
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                        {pageCount > 1 && (
                            <Box className="writing-source-words-popover__dots-row" sx={{ height: DOTS_HEIGHT, flexShrink: 0, display: "flex", justifyContent: "center", alignItems: "flex-start", pt: 0.5 }}>
                                <PageDots className="writing-source-words-popover__dots" count={pageCount} current={page} />
                            </Box>
                        )}
                    </Box>
                </Box>,
                host,
            )}
        </>
    );
}
