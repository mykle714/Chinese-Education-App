import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Box, Button, Typography, useTheme } from "@mui/material";
import Icon from "../../components/Icon";
import { useScreenOverlayHost } from "../../hooks/useScreenOverlayHost";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import { SHOOT_OUT_EASE, SHOOT_OUT_FADE_TO, SHOOT_OUT_MS, TUCK_EASE, TUCK_FADE_FROM, TUCK_MS, TUCK_SCALE } from "../../theme/tuckFlight";
import { prefersReducedMotion } from "../../utils/pageTransition";
import { TILES_HUE, pillButtonSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesJudgeLimitPopup — what the header's judge counter (SentenceTilesJudgeCounter)
 * counts, and the limits around it (docs/SENTENCE_TILES_GAME.md § "Pages" → the judge counter;
 * the limits themselves: § 6 "Abuse protection").
 *
 * MOTION — td's menu (src/theme/tuckFlight.ts; TowerMenuRow § TUCKING). Opening, the card
 * SHOOTS OUT of the counter: it starts shrunk to `TUCK_SCALE` on the counter's centre and
 * flies to the screen's centre, overshooting into place. Closing, it TUCKS back in: a small
 * wind-up, then an accelerating dive into the counter, fading only at the end; it unmounts
 * when it lands. Each flight is measured when it STARTS, from where the card is now, so a
 * re-tap mid-flight turns it around. The scrim fades over the same time. Under reduced motion
 * the card simply appears and disappears.
 *
 * CARD. The same sheet as MinimizablePopup's card (the verdict and game-over popups):
 * `flashCard` ground, 20px corners, `SHADOW.popover`, at most 340px wide, over `COLORS.scrim`
 * portaled to the phone frame so the dim covers the whole screen (overlayHost.ts § "THE RULE
 * FOR A DIM"). Tapping the scrim closes it, like Close.
 *
 * Layer: feature component, presentational. The caller owns `open`; this owns the flight and
 * stays mounted until the closing flight lands.
 *
 * Depended on by: SentenceTilesGamePage.tsx.
 */

interface SentenceTilesJudgeLimitPopupProps {
    open: boolean;
    onClose: () => void;
    /** The header counter: where the card flies out of and back into. */
    originRef: RefObject<HTMLElement | null>;
    used: number;
    limit: number;
}

const CARD_MAX_WIDTH_PX = 340;

export default function SentenceTilesJudgeLimitPopup({ open, onClose, originRef, used, limit }: SentenceTilesJudgeLimitPopupProps) {
    const fc = useTheme().palette.flashcard;
    // Always active, so the frame host has resolved by the time the popup first opens.
    const { anchorRef, host } = useScreenOverlayHost();
    const scrimRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);

    // Mounted while open AND while the closing flight is still in the air.
    const [present, setPresent] = useState(open);
    if (open && !present) setPresent(true);

    useLayoutEffect(() => {
        const card = cardRef.current;
        const scrim = scrimRef.current;
        const origin = originRef.current;
        if (!present || !card || !scrim) return;
        if (!origin || prefersReducedMotion()) {
            if (!open) setPresent(false);
            return;
        }

        // Where the card stands now (mid-flight if a flight is running), then stop that flight.
        const now = getComputedStyle(card);
        const start = { transform: now.transform === "none" ? null : now.transform, opacity: Number(now.opacity) };
        const scrimStart = Number(getComputedStyle(scrim).opacity);
        card.getAnimations().forEach((a) => a.cancel());
        scrim.getAnimations().forEach((a) => a.cancel());

        // The tucked transform: the card's centre onto the counter's centre, shrunk. Measured
        // untransformed (the flights were just cancelled); rects are divided by the card's
        // rendered/layout ratio so an ancestor transform (a scaled phone frame) cancels out.
        const home = card.getBoundingClientRect();
        const target = origin.getBoundingClientRect();
        const ratio = home.width > 0 ? card.offsetWidth / home.width : 1;
        const dx = (target.left + target.width / 2 - (home.left + home.width / 2)) * ratio;
        const dy = (target.top + target.height / 2 - (home.top + home.height / 2)) * ratio;
        const tucked = `translate(${dx}px, ${dy}px) scale(${TUCK_SCALE})`;

        if (open) {
            // Shoot out: from where it is (the counter, on a fresh open), overshooting into place.
            const from = start.transform ?? tucked;
            const fromOpacity = start.transform ? start.opacity : 0;
            card.animate([{ transform: from }, { transform: "none" }], { duration: SHOOT_OUT_MS, easing: SHOOT_OUT_EASE });
            card.animate([{ opacity: fromOpacity }, { opacity: 1, offset: SHOOT_OUT_FADE_TO }, { opacity: 1 }], { duration: SHOOT_OUT_MS });
            scrim.animate([{ opacity: start.transform ? scrimStart : 0 }, { opacity: 1 }], { duration: SHOOT_OUT_MS, easing: "ease-out" });
            return;
        }

        // Tuck in: wind up, dive into the counter, fade at the end; unmount on landing.
        card.animate([{ transform: start.transform ?? "none" }, { transform: tucked }], { duration: TUCK_MS, easing: TUCK_EASE, fill: "forwards" });
        card.animate([{ opacity: start.opacity }, { opacity: start.opacity, offset: TUCK_FADE_FROM }, { opacity: 0 }], { duration: TUCK_MS, fill: "forwards" });
        const fade = scrim.animate([{ opacity: scrimStart }, { opacity: 0 }], { duration: TUCK_MS, easing: "ease-in", fill: "forwards" });
        // A cancelled fade (re-opened mid-flight) rejects `finished`; only a landing unmounts.
        fade.finished.then(() => setPresent(false), () => {});
        // Only a change of `open` (or the first mount after it) starts a flight.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, present]);

    const left = Math.max(0, limit - used);

    const popup = present && (
        <Box
            ref={scrimRef}
            className="sentence-tiles-judge-limit__scrim"
            onClick={open ? onClose : undefined}
            sx={{
                position: "absolute",
                inset: 0,
                zIndex: 205,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                px: 4,
                backgroundColor: COLORS.scrim,
                pointerEvents: open ? "auto" : "none",
            }}
        >
            <Box
                ref={cardRef}
                className="sentence-tiles-judge-limit__card"
                role="dialog"
                aria-label="AI judge limit"
                onClick={(e) => e.stopPropagation()}
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "stretch",
                    gap: 2,
                    width: "100%",
                    maxWidth: CARD_MAX_WIDTH_PX,
                    px: 3.5,
                    py: 3,
                    boxSizing: "border-box",
                    borderRadius: "20px",
                    backgroundColor: fc.flashCard,
                    boxShadow: SHADOW.popover,
                    transformOrigin: "center center",
                }}
            >
                <Box className="sentence-tiles-judge-limit__head" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                    <Icon name="auto_awesome" size={28} color={used >= limit ? COLORS.dangerInk : COLORS.aiGenerated} fill={1} />
                    <Typography className="sentence-tiles-judge-limit__headline" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.heading, fontWeight: WEIGHT.bold, color: COLORS.onSurface, textAlign: "center" }}>
                        {left === 0 ? "No AI checks left today" : `${left} AI ${left === 1 ? "check" : "checks"} left today`}
                    </Typography>
                    <Typography className="sentence-tiles-judge-limit__byline" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
                        {used} of {limit} used
                    </Typography>
                </Box>

                <Box component="ul" className="sentence-tiles-judge-limit__rules" sx={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <Rule>An AI judge reads every new line you play and decides whether it is a real, grammatical sentence.</Rule>
                    <Rule>If it is, a second judge rates how well it fits your topic, from 1 to 5. You keep 0, 25, 50, 75 or 100% of the points.</Rule>
                    <Rule>You get {limit} checks a day, in all your games. One play uses one check, and so does asking the AI for a line. They reset at 4 am.</Rule>
                    <Rule>A line that has been judged before on the same topic doesn't use a check.</Rule>
                    {/* The per-turn rejection rule left with its cap (owner, 2026-12-09). */}
                    <Rule>A rejected line costs no credits and doesn't end your turn: fix it and try again, while you have checks left.</Rule>
                </Box>

                <Button className="sentence-tiles-judge-limit__close" onClick={onClose} sx={pillButtonSx(TILES_HUE.mid)}>
                    Close
                </Button>
            </Box>
        </Box>
    );

    return (
        <>
            {/* Never painted — the in-place point the frame host is found from. */}
            <span ref={anchorRef} className="sentence-tiles-judge-limit__anchor" hidden />
            {host && popup && createPortal(popup, host)}
        </>
    );
}

function Rule({ children }: { children: ReactNode }) {
    return (
        <Typography component="li" className="sentence-tiles-judge-limit__rule" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface, lineHeight: 1.4 }}>
            {children}
        </Typography>
    );
}
