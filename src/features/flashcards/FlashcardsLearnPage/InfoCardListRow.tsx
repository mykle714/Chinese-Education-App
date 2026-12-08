import { Box, Typography, useTheme } from "@mui/material";
import ForeignText from "../../../components/ForeignText";
import { stripParentheses } from "../../../utils/definitionUtils";
import { FC_FONT } from "../constants";
import { SIZE } from "../../../theme/scale";
import { CommonalityMeter } from "../../../components/ScoreMeters";

export interface InfoCardListRowProps {
    character: string;
    pinyin: string;
    definition: string;
    size: "sm" | "md";
    showPinyin: boolean;
    showPinyinColor?: boolean;
    isLast: boolean;
    onClick?: () => void;
    className?: string;
    /**
     * 1–5 commonality of the sense the row shows (`UsedInItem.frequencyScore`). When
     * set, a compact CommonalityMeter sits in its own column just before the chevron,
     * so the meters line up down the list. Omit/null to draw no meter.
     */
    frequencyScore?: number | null;
}

/**
 * Full-width list row used by the breakdown tab's single-char "used in" list:
 * the word (as a cpcd row) on the left, its English gloss filling the rest, then
 * the word's commonality meter, a hairline divider between rows and a chevron when
 * tappable. (The multi-char breakdown list uses the square InfoCardBlockButton instead.)
 *
 * Rendered by: UsedInPaginatedList. Docs: docs/CONSTRUCTS.md (Used In tab),
 * docs/DEFINITION_CLUSTERS.md § "Where the per-cluster `frequencyScore` surfaces".
 */
function InfoCardListRow({
    character,
    pinyin,
    definition,
    size,
    showPinyin,
    showPinyinColor = true,
    isLast,
    onClick,
    className,
    frequencyScore,
}: InfoCardListRowProps) {
    const theme = useTheme();
    const fc = theme.palette.flashcard;
    const clickable = !!onClick;

    return (
        <Box
            component={clickable ? "button" : "div"}
            className={className}
            onClick={onClick}
            sx={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "10px 4px",
                background: "transparent",
                border: "none",
                borderBottom: !isLast ? `1px solid ${fc.border}` : "none",
                borderRadius: 0,
                width: "100%",
                textAlign: "left",
                font: "inherit",
                color: "inherit",
                cursor: clickable ? "pointer" : "default",
                transition: "background-color 0.12s ease-out",
                "&:hover": clickable ? { background: fc.subtleBg } : undefined,
                "&:active": clickable ? { background: fc.subtleBg } : undefined,
            }}
        >
            {/* Render one cpcd per character so multi-syllable pinyin (used-in rows
                like 朋友 → péng yǒu) gets per-syllable tone coloring. */}
            <ForeignText
                size={size}
                flexWrap="nowrap"
                text={character}
                pronunciation={pinyin}
                useToneColor={showPinyinColor}
                showPinyin={showPinyin}
            />
            <Typography sx={{ fontSize: SIZE.body, color: fc.onSurface, flex: 1, fontFamily: FC_FONT }}>
                {stripParentheses(definition)}
            </Typography>
            {frequencyScore != null && (
                // SensePicker's compact meter (8px glyphs, gap 1) so the row height is
                // unchanged. One muted ink for filled and empty units: fill vs outline
                // carries the count (ReaderStoryCollection's convention), and the meter
                // stays quieter than the gloss it annotates.
                <CommonalityMeter
                    className="info-card-list-row__commonality-meter"
                    score={frequencyScore}
                    unitSize={8}
                    gap={1}
                    filledColor={fc.textSecondary}
                    emptyColor={fc.textSecondary}
                />
            )}
            {clickable && (
                <Typography sx={{ fontSize: SIZE.body, color: fc.textSecondary, flexShrink: 0 }}>›</Typography>
            )}
        </Box>
    );
}

export default InfoCardListRow;
