import { Box } from "@mui/material";
import { COLORS } from "../theme/colors";

/**
 * PageDots — the page marker under a swiped strip of pages (`useSwipePager`): one 6px dot
 * per page, the current one stretched into a pill. It stretches rather than changing colour
 * alone: at 6px a fill change is easy to miss, a width change is not. Display only; the
 * strip is turned by swiping it.
 *
 * Layer: presentation (src/components).
 * Used by: SteppedHelpPopup (the step pager), the writing flp's source-words popover
 * (features/flashcards/FlashcardsLearnPage/WritingSourceWords.tsx).
 * Referenced by docs/WRITING_PRACTICE_REWORK.md § 3b.
 */
export default function PageDots({ count, current, className }: { count: number; current: number; className: string }) {
    return (
        <Box className={className} aria-hidden sx={{ display: "flex", gap: 0.65 }}>
            {Array.from({ length: count }, (_, i) => (
                <Box
                    key={i}
                    className={`${className}-dot`}
                    sx={{
                        height: 6,
                        borderRadius: "99px",
                        width: i === current ? 16 : 6,
                        backgroundColor: i === current ? COLORS.onSurface : COLORS.border,
                        transition: "width 160ms ease, background-color 160ms ease",
                    }}
                />
            ))}
        </Box>
    );
}
