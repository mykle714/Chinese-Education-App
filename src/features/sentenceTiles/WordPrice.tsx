import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";

/**
 * WordPrice — what a word costs and what it is worth, always in that order and those words
 * (docs/SENTENCE_TILES_GAME.md § 2). Shown before a word is chosen, so a player can weigh a common
 * word against a better-paying one. Layer: feature component, presentational.
 */
export default function WordPrice({ cost, points, tooDear = false }: {
    cost: number;
    points: number;
    /** More than the player has left: the cost turns red. */
    tooDear?: boolean;
}) {
    const free = cost === 0;
    return (
        <Box
            className="sentence-tiles-price"
            sx={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", fontFamily: FONTS.sans, fontSize: SIZE.caption, lineHeight: 1.35, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
        >
            <Box component="span" className="sentence-tiles-price__cost" sx={{ color: tooDear ? COLORS.dangerInk : COLORS.textSecondary }}>
                {free ? "Free" : `${cost} credits`}
            </Box>
            <Box component="span" className="sentence-tiles-price__points" sx={{ fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}>
                +{points} pts
            </Box>
        </Box>
    );
}
