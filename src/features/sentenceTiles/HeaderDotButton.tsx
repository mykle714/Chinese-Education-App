import { Box } from "@mui/material";
import { HeaderIconButton } from "../../components/PageHeader";
import { COLORS } from "../../theme/colors";

/**
 * HeaderDotButton — a bare header glyph with a small dot while something needs you: the game
 * page's Chat (unread message) and the Sentence Tiles page's Your games (a game on your move).
 * `dotLabel` replaces `label` for screen readers while the dot shows.
 *
 * Layer: feature component, presentational. Docs: docs/SENTENCE_TILES_GAME.md § "Pages".
 * Depended on by: SentenceTilesGamePage.tsx, SentenceTilesPage.tsx.
 */
export default function HeaderDotButton({ className, icon, label, dot, dotLabel, dotColor, onClick }: {
    className: string;
    icon: string;
    label: string;
    dot: boolean;
    dotLabel: string;
    dotColor: string;
    onClick: () => void;
}) {
    return (
        <Box className={`${className}-wrap`} sx={{ position: "relative", display: "flex" }}>
            <HeaderIconButton className={className} icon={icon} label={dot ? dotLabel : label} onClick={onClick} />
            {dot && (
                <Box
                    className={`${className}-dot`}
                    aria-hidden
                    sx={{
                        position: "absolute",
                        top: -2,
                        right: -3,
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        backgroundColor: dotColor,
                        boxShadow: `0 0 0 1.5px ${COLORS.background}`,
                        pointerEvents: "none",
                    }}
                />
            )}
        </Box>
    );
}
