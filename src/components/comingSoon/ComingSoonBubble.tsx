import { Box } from "@mui/material";
import HintBubbleSurface, { HINT_BUBBLE_TAIL_SIZE } from "../hintBubble/HintBubbleSurface";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";

/**
 * ComingSoonBubble — a small "Coming soon!" speech bubble on a button whose destination is
 * not built yet, in place of navigating to a placeholder page (owner, 2026-12-10). The app's
 * white hint-bubble surface (HintBubbleSurface: outline, chip shadow, grow-in, fade-out).
 *
 * Placement: absolutely positioned against the button (which must be `position: relative`),
 * centred on it, tail pointing at it. `above` floats over the button (the footer's Lessons
 * tab); `below` hangs under it (the Deck Tower's Word Map key, at the top of the screen).
 * Inert: it never catches a tap, so a second tap still lands on the button.
 *
 * LAYER: shared presentational component (renders only). Timing is the caller's
 * `useComingSoonBubble` (./useComingSoonBubble.ts).
 * Used by: src/components/MobileFooter.tsx, src/features/deckTower/TowerMenuRow.tsx.
 * Docs: docs/UX_AND_NAVIGATION.md, docs/DECK_TOWER.md § "The menu row".
 */

/** Gap between the button's edge and the tail's tip, px. */
const ANCHOR_GAP_PX = 4;

interface ComingSoonBubbleProps {
    phase: "in" | "out";
    placement: "above" | "below";
    /** Descriptive class block for the bubble (`<block>__coming-soon-bubble`). */
    classBlock: string;
}

export default function ComingSoonBubble({ phase, placement, classBlock }: ComingSoonBubbleProps) {
    const offset = `calc(100% + ${HINT_BUBBLE_TAIL_SIZE + ANCHOR_GAP_PX}px)`;
    return (
        <Box
            className={`${classBlock}__coming-soon-anchor`}
            aria-hidden
            sx={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                ...(placement === "above" ? { bottom: offset } : { top: offset }),
                zIndex: 5,
                pointerEvents: "none",
            }}
        >
            <HintBubbleSurface
                phase={phase}
                delayMs={0}
                exit="fade"
                tailSide={placement === "above" ? "bottom" : "top"}
                className={`${classBlock}__coming-soon-bubble`}
                bodySx={{ minHeight: 0, px: "12px", py: "7px", whiteSpace: "nowrap" }}
            >
                <Box
                    component="span"
                    className={`${classBlock}__coming-soon-text`}
                    sx={{
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.body,
                        fontWeight: WEIGHT.semibold,
                        lineHeight: LEADING.tight,
                        color: COLORS.onSurface,
                    }}
                >
                    Coming soon!
                </Box>
            </HintBubbleSurface>
        </Box>
    );
}
