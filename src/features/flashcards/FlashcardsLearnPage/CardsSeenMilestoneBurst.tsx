import React, { useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import ConfettiBurst from "../../../components/ConfettiBurst";
import { prefersReducedMotion } from "../../../utils/pageTransition";
import { MilestoneLabel } from "./styled";

/** How long the label stays up, fade in and out included. A little past the confetti's 1700 ms flight. */
const LABEL_MS = 2000;

/** The label's one-shot: rises a few px as it fades in, holds, fades out. Opacity only under reduced motion. */
function labelKeyframes(reduced: boolean): Keyframe[] {
    const at = (dy: number) => (reduced ? "translate(-50%, -50%)" : `translate(-50%, calc(-50% + ${dy}px))`);
    return [
        { offset: 0, opacity: 0, transform: at(6) },
        { offset: 0.12, opacity: 1, transform: at(0) },
        { offset: 0.8, opacity: 1, transform: at(0) },
        { offset: 1, opacity: 0, transform: at(-4) },
    ];
}

/**
 * CardsSeenMilestoneBurst — the flp's every-25 celebration over the card stack: the "Done
 * for the day!" card's confetti (ConfettiBurst) plus a short "25 cards seen today!" label
 * at the card's centre, where that card's title sits and at its size (styled.ts →
 * MilestoneLabel). One-shot: it plays on mount and then sits invisible, so the caller
 * re-mounts it with a new `key` per milestone. Takes no touches.
 *
 * Layer: feature component (features/flashcards). Rendered by FlashCardSection inside the
 * card frame; the milestone is decided by useCardsSeenMilestone.
 * Docs: docs/DECK_TOWER.md § "Cards seen today".
 */
const CardsSeenMilestoneBurst: React.FC<{ count: number }> = ({ count }) => {
    const labelRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const el = labelRef.current;
        if (!el || typeof el.animate !== "function") return;
        // `fill: "forwards"` parks it invisible at the end (the last keyframe's opacity 0).
        const animation = el.animate(labelKeyframes(prefersReducedMotion()), { duration: LABEL_MS, easing: "ease-out", fill: "forwards" });
        return () => animation.cancel();
    }, []);

    return (
        <Box
            className="flp-cards-seen-milestone"
            aria-live="polite"
            sx={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 11 }}
        >
            <ConfettiBurst className="flp-cards-seen-milestone__confetti" zIndex={1} />
            <MilestoneLabel ref={labelRef} className="flp-cards-seen-milestone__label">
                {count} cards seen today!
            </MilestoneLabel>
        </Box>
    );
};

export default CardsSeenMilestoneBurst;
