import { Box, Typography } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";

/**
 * SentenceTilesTurnBar — this turn's topic and budget, above the hand
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → the turn bar).
 *
 * Left: the topic to write about (off turn: a note that one comes with your turn). Right: the
 * credits left after the words now on the board, over the points those words are worth before the
 * topic rating. Two fixed lines in every state, so the board above never resizes mid-turn.
 *
 * Layer: feature component, presentational. Rendered by SentenceTilesGamePage.tsx.
 */
export default function SentenceTilesTurnBar({ topic, yourTurn, credits, lineCost, linePoints }: {
    topic: string | null;
    yourTurn: boolean;
    credits: number;
    /** Cost and value of the unsent tiles on the board. */
    lineCost: number;
    linePoints: number;
}) {
    const left = credits - lineCost;
    return (
        <Box className="sentence-tiles-turn-bar" sx={{ flexShrink: 0, display: "flex", alignItems: "flex-start", gap: "12px", padding: "8px 16px 0" }}>
            <Box className="sentence-tiles-turn-bar__topic" sx={{ flex: 1, minWidth: 0 }}>
                <Typography className="sentence-tiles-turn-bar__label" sx={labelSx}>{yourTurn ? "Your topic" : "Next topic"}</Typography>
                <Typography
                    className="sentence-tiles-turn-bar__topic-text"
                    sx={{
                        fontFamily: FONTS.sans, fontSize: SIZE.subtitle, lineHeight: LEADING.tight, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                        fontWeight: topic ? WEIGHT.semibold : WEIGHT.regular,
                        color: topic ? COLORS.onSurface : COLORS.textSecondary,
                    }}
                >
                    {topic ?? (yourTurn ? "Anything you like" : "Comes with your next turn")}
                </Typography>
            </Box>
            <Box className="sentence-tiles-turn-bar__budget" sx={{ flexShrink: 0, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                <Typography className="sentence-tiles-turn-bar__label" sx={labelSx}>
                    {lineCost > 0 ? `This line +${linePoints} pts` : "Credits"}
                </Typography>
                <Typography
                    className="sentence-tiles-turn-bar__credits"
                    aria-label={left < 0 ? `${-left} credits over budget` : `${left} credits left`}
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.subtitle, lineHeight: LEADING.tight, fontWeight: WEIGHT.semibold, color: left < 0 ? COLORS.dangerInk : COLORS.onSurface }}
                >
                    {left < 0 ? `${-left} over` : lineCost > 0 ? `${left} left` : credits}
                </Typography>
            </Box>
        </Box>
    );
}

const labelSx = { fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, lineHeight: 1.35 } as const;
