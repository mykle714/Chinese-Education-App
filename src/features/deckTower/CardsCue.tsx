import React, { useEffect, useRef, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { ISO, prefersReducedMotion } from "./iso";
import { FLOAT_MS, floatPhaseDelay } from "./skyCueFloat";
import { useSoftIntro } from "../../softIntro/useSoftIntro";

/**
 * CardsCue — "Swipe down / to see your cards!" over a small down chevron in the Deck
 * Tower's bottom-right corner, saying the world's card library lies under the platform
 * (docs/DECK_TOWER.md § "The cards page" → "The cards cue"). A tap glides down to the
 * cards page.
 *
 * A SOFT INTRODUCTION (`towerCardsCue`, docs/SOFT_INTRODUCTION.md): shown until the
 * learner has opened td 6 times over 3+ days, then not rendered at all — the swipe alone
 * leads down. Decided once per mount (`useSoftIntro`), so it never vanishes mid-visit.
 *
 * Layer: page-private component (feature module `src/features/deckTower`).
 *
 * Boxless white ink on the sky (`skyInk`, the page title's). The world dots (WorldDots,
 * bottom centre) sit lower, on the footer, clear of the platform's shadow. Moved from
 * the bottom centre to the bottom-right corner when the world arrows were removed
 * (2026-12-13). The label is two centred lines, held clear of the world
 * dots (`maxWidth`); a squat chevron (wider than tall) hangs
 * just under them, and the two bob together, CENTRED on their resting place (half the
 * travel above, half below), on the shared sky-cue clock (`FLOAT_MS`, `floatPhaseDelay`). Boxless, so an exception to the app-wide
 * outline rule (CLAUDE.md § Buttons & cards).
 *
 * It FADES OUT as the cards page rises: fully shown with the tower page at rest, gone once
 * the pager has moved `FADE_PX`. Written straight to the button's `opacity` from the pager's
 * per-frame offset (towerPager → `subscribe`), never through state. `hidden` (a pan, a deck
 * swap, a resize, a study) multiplies in on top.
 *
 * Depends on: towerPager (`subscribe`), skyCueFloat (`FLOAT_MS`, `floatPhaseDelay`),
 * softIntro (`useSoftIntro("towerCardsCue")`).
 * Depended on by: DeckTowerPage.tsx (its tap is the pager's `goTo(1)`).
 */

/** The bob's full travel, px (label and chevron together). */
const BOB_PX = 4;
/** Gap (px) between the cue and the top of the footer bar. */
const FOOTER_GAP_PX = 12;
/** The row's MINIMUM height (the old world arrows' 32px chevron); the label is centred in
 *  it. The two-line label is taller, so the row grows to fit it, upward (the button is
 *  anchored by its bottom). */
const ROW_PX = 32;
/** The squat chevron's box, px, and its gap under the label's line box. */
const CHEVRON_W = 16;
const CHEVRON_H = 7;
const CHEVRON_GAP_PX = 6;
/** The button's inset from the screen's right edge, px. With the button's 12px padding
 *  the label's right edge sits 16px in — the page's usual side margin. */
const EDGE_INSET_PX = 4;
/** Half the world dots' widest map (3 worlds × WorldDots `COL_PX` 28 / 2), px. The dots
 *  are centred on the screen, so the cue must stay right of `50% + this`. */
const WORLD_DOTS_HALF_W_PX = 42;
/** How far the pager has moved toward the cards page (px) when the cue has fully faded. */
const FADE_PX = 48;

// Centred on the resting line: half the travel above it, half below, so on average the
// word sits exactly on the world labels' line.
const bobDown = keyframes`
    0%, 100% { transform: translateY(${-BOB_PX / 2}px); }
    50% { transform: translateY(${BOB_PX / 2}px); }
`;

interface CardsCueProps {
    /** The pager's per-frame offset (towerPager → `subscribe`) — it drives the fade. */
    subscribe: (listener: (offsetPx: number) => void) => () => void;
    /** Glide down to the cards page (the pager's `goTo(1)`). */
    onTap: () => void;
    /** Hidden (a pan, deck swap, resize or study is running). */
    hidden: boolean;
    /** CSS length of the footer's height; the cue sits FOOTER_GAP_PX above it. */
    bottom: string;
    /** The ink: `ISO.white` under the time-of-day wash. Default unwashed. */
    color?: string;
}

const CardsCue: React.FC<CardsCueProps> = ({ subscribe, onTap, hidden, bottom, color = ISO.white }) => {
    const [phaseDelay] = useState(floatPhaseDelay);
    // The si: intro shows the cue; graduated renders nothing (decided once per mount).
    const softIntro = useSoftIntro("towerCardsCue");
    const buttonRef = useRef<HTMLButtonElement>(null);
    // The scroll fade, kept in a ref so a re-render (`hidden` flipping) does not reset it.
    const scrollFade = useRef(1);
    const hiddenRef = useRef(hidden);
    hiddenRef.current = hidden;

    const paint = () => {
        const button = buttonRef.current;
        if (!button) return;
        const opacity = hiddenRef.current ? 0 : scrollFade.current;
        button.style.opacity = String(opacity);
        // Faded out is out of the way: no tap on an invisible cue.
        button.style.pointerEvents = opacity < 0.05 ? "none" : "";
    };

    useEffect(
        () =>
            subscribe((offsetPx) => {
                // The offset is negative as the cards page rises.
                const next = Math.max(0, Math.min(1, 1 + offsetPx / FADE_PX));
                if (next === scrollFade.current) return;
                scrollFade.current = next;
                paint();
            }),
        // `subscribe` is stable (towerPager); `paint` reads refs only.
        [subscribe]
    );

    // `hidden` changes go through the same writer as the scroll fade.
    useEffect(paint, [hidden]);

    // Graduated: the learner knows the cards page is below — no cue. (After the hooks, so
    // their order is fixed; `paint` and the subscription no-op on the null ref.)
    if (softIntro === "graduated") return null;

    return (
        <ButtonBase
            ref={buttonRef}
            className="deck-tower-page__cards-cue"
            aria-label="Swipe down to see your cards"
            onClick={onTap}
            disableRipple
            sx={{
                position: "absolute",
                zIndex: 2,
                // FOOTER_GAP_PX over the footer, 8px vertical padding, a 32px row with the
                // label centred in it.
                bottom: `calc(${bottom} + ${FOOTER_GAP_PX}px)`,
                // The bottom-right corner, held EDGE_INSET_PX in from the screen edge (the
                // label then sits that plus the button's 12px padding in).
                right: EDGE_INSET_PX,
                // Its own space, clear of the centred world dots: the button (padding
                // included, so the padding is the gap) never reaches the dots' right edge.
                // On a very narrow screen the label wraps rather than overlap.
                maxWidth: `calc(50% - ${WORLD_DOTS_HALF_W_PX + EDGE_INSET_PX}px)`,
                px: "12px",
                py: "8px",
                color,
                transition: "opacity 160ms ease-out",
            }}
        >
            <Box
                component="span"
                className="deck-tower-page__cards-cue-row"
                sx={{ minHeight: ROW_PX, display: "flex", alignItems: "center" }}
            >
                {/* The two-line label, centred in the row, carries the chevron hanging
                    just under it; the two bob together. */}
                <Typography
                    component="span"
                    className="deck-tower-page__cards-cue-label"
                    sx={{
                        position: "relative",
                        display: "block",
                        fontFamily: FONTS.cjk,
                        fontSize: SIZE.bodyLg,
                        fontWeight: WEIGHT.bold,
                        lineHeight: 1.2,
                        textAlign: "center",
                        animation: prefersReducedMotion() ? undefined : `${bobDown} ${FLOAT_MS}ms ease-in-out ${phaseDelay} infinite`,
                    }}
                >
                    Swipe down
                    <br />
                    to see your cards!
                    <Box
                        component="svg"
                        className="deck-tower-page__cards-cue-arrow"
                        viewBox={`0 0 ${CHEVRON_W} ${CHEVRON_H}`}
                        aria-hidden
                        sx={{
                            position: "absolute",
                            top: `calc(100% + ${CHEVRON_GAP_PX}px)`,
                            left: `calc(50% - ${CHEVRON_W / 2}px)`,
                            width: CHEVRON_W,
                            height: CHEVRON_H,
                            overflow: "visible",
                        }}
                    >
                        {/* A squat chevron: wider than it is tall. */}
                        <path
                            d={`M 1.5 1.5 L ${CHEVRON_W / 2} ${CHEVRON_H - 1.5} L ${CHEVRON_W - 1.5} 1.5`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.6}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </Box>
                </Typography>
            </Box>
        </ButtonBase>
    );
};

export default CardsCue;
