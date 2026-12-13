import { forwardRef } from "react";
import { Box } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";

/**
 * SentenceTilesJudgeCounter — the game page's header counter for today's AI judge checks
 * ("✦ 12/40"), a button that opens SentenceTilesJudgeLimitPopup (docs/SENTENCE_TILES_GAME.md
 * § "Pages" → the judge counter). It replaced the quota line's "New-line checks today" text
 * (owner, 2026-12-08).
 *
 * The popup shoots OUT of this button and tucks back INTO it (src/theme/tuckFlight.ts), so
 * the page passes this button's ref to the popup as the flight's origin.
 *
 * SKIN. A bare, borderless button the height of PageHeader's outlined buttons (36px), so it
 * sits in their row. It deliberately drops the app's 1px `COLORS.border` outline (CLAUDE.md
 * § Buttons & cards) to save header width (owner, 2026-12-12): the filled `auto_awesome` glyph in
 * `COLORS.aiGenerated` (the app's AI mark, as on the Dictionary's AI rows) and used/limit in
 * tabular figures. At the cap glyph and count turn `dangerInk`, so a learner who has run out
 * sees why their next new line will be refused.
 *
 * Layer: feature component, presentational. The page owns the popup's open state.
 *
 * Depended on by: SentenceTilesGamePage.tsx.
 */

interface SentenceTilesJudgeCounterProps {
    used: number;
    limit: number;
    onClick: () => void;
}

/** PageHeader's outlined-button size (`HEADER_OUTLINED_BTN_PX`), so the counter sits in the row with them. */
const COUNTER_HEIGHT_PX = 36;
const GLYPH_PX = 18;

const SentenceTilesJudgeCounter = forwardRef<HTMLButtonElement, SentenceTilesJudgeCounterProps>(({ used, limit, onClick }, ref) => {
    const spent = used >= limit;
    const ink = spent ? COLORS.dangerInk : COLORS.onSurface;
    return (
        <Box
            ref={ref}
            component="button"
            type="button"
            className={`sentence-tiles-judge-counter${spent ? " sentence-tiles-judge-counter--spent" : ""}`}
            aria-label={`AI judge checks today: ${used} of ${limit}. About the limit`}
            onClick={onClick}
            sx={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                flexShrink: 0,
                height: COUNTER_HEIGHT_PX,
                // Borderless (owner, 2026-12-12): just enough side padding for a comfortable tap target.
                padding: "0 4px",
                borderRadius: `${COUNTER_HEIGHT_PX / 2}px`,
                border: "none",
                background: "none",
                cursor: "pointer",
                WebkitTapHighlightColor: "transparent",
            }}
        >
            <Icon name="auto_awesome" size={GLYPH_PX} color={spent ? COLORS.dangerInk : COLORS.aiGenerated} fill={1} />
            <Box
                component="span"
                className="sentence-tiles-judge-counter__count"
                sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: ink, fontVariantNumeric: "tabular-nums" }}
            >
                {used}/{limit}
            </Box>
        </Box>
    );
});

SentenceTilesJudgeCounter.displayName = "SentenceTilesJudgeCounter";

export default SentenceTilesJudgeCounter;
