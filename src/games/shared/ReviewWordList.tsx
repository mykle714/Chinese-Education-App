import { Box } from "@mui/material";
import ForeignText from "../../components/ForeignText";
import { COLORS } from "../../theme/colors";
import { LEADING, SIZE } from "../../theme/scale";
import type { ReviewWord } from "./useReviewWords";

/** Words named before the rest become "+N more": two lines on an upright card. */
const MAX_SHOWN = 4;

/**
 * ReviewWordList — "Worth another look": the words a run missed, took a hint on, or left
 * unfinished. Renders nothing for a clean run.
 *
 * Presentation only. Rendered by GameBreakResultCard (docs/FLP_GAME_BREAKS.md § 5b).
 */
export default function ReviewWordList({ words, className }: { words: readonly ReviewWord[]; className?: string }) {
    if (words.length === 0) return null;
    const hidden = words.length - MAX_SHOWN;
    return (
        <Box
            className={`review-word-list${className ? ` ${className}` : ""}`}
            sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, width: "100%", fontSize: SIZE.caption, lineHeight: LEADING.tight, color: COLORS.textSecondary }}
        >
            <span className="review-word-list__label">Worth another look</span>
            <Box
                className="review-word-list__words"
                sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "center", columnGap: 1.5, rowGap: 0.25, color: COLORS.onSurface }}
            >
                {words.slice(0, MAX_SHOWN).map((word) => (
                    <ForeignText
                        key={word.entryKey}
                        className="review-word-list__word"
                        text={word.entryKey}
                        pronunciation={word.pronunciation}
                        layout="inline"
                        size="xs"
                    />
                ))}
                {hidden > 0 && (
                    <Box component="span" className="review-word-list__more" sx={{ color: COLORS.textSecondary }}>
                        +{hidden} more
                    </Box>
                )}
            </Box>
        </Box>
    );
}
