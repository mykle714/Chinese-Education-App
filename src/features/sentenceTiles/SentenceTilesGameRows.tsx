import { Box, Typography } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { ROUND_CORNERS } from "../../theme/corners";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { TILES_HUE, playerName, sectionLabelSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesGameRows — the game list's rows (docs/SENTENCE_TILES_GAME.md § "Pages" → `/sentence-tiles`),
 * grouped by the Your games sheet (SentenceTilesGamesSheet): opponent, a one-line state, and the
 * score. SentenceTilesFriendSheet borrows the row styles.
 *
 * Layer: feature component, presentational.
 */

/** One labelled group of game rows (no label: just the rows); renders nothing when empty. */
export function GameGroup({ label, games, onOpen, userId }: {
    label?: string;
    games: SentenceTilesGameSummary[];
    onOpen: (id: string) => void;
    userId: string | undefined;
}) {
    if (games.length === 0) return null;
    return (
        <Box className="sentence-tiles-group">
            {label && <Typography className="sentence-tiles-group__label" sx={sectionLabelSx}>{label}</Typography>}
            <Box sx={{ display: "flex", flexDirection: "column", gap: "8px", padding: "0 16px" }}>
                {games.map((g) => (
                    <Box key={g.id} component="button" type="button" className="sentence-tiles-game-row" onClick={() => onOpen(g.id)} sx={rowSx}>
                        <Box sx={{ width: 10, height: 10, borderRadius: "50%", ...ROUND_CORNERS, flexShrink: 0, backgroundColor: g.isYourTurn ? TILES_HUE.mark : COLORS.card }} />
                        <Box sx={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                            <Typography sx={rowTitleSx}>{g.isSolo ? "Solo" : g.opponent.userId ? playerName(g.opponent) : "Open game"}</Typography>
                            <Typography sx={rowMetaSx}>{statusLine(g, userId)}</Typography>
                        </Box>
                        <Typography className="sentence-tiles-game-row__score" sx={{ ...rowTitleSx, fontVariantNumeric: "tabular-nums" }}>
                            {g.isSolo ? g.yourScore : `${g.yourScore} – ${g.opponent.score}`}
                        </Typography>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}

/** The one-line state of a game, from the viewer's side. */
function statusLine(g: SentenceTilesGameSummary, userId: string | undefined): string {
    switch (g.status) {
        // The list never returns a draft (it is scrapped on leave — useDiscardDraftOnLeave);
        // the case stays for the exhaustive switch.
        case "draft": return "Play your opening to send the challenge";
        case "pending":
            if (!g.opponent.userId) return "Waiting for someone to join";
            return g.youAreChallenger ? "Waiting for them to accept" : "Challenged you — play to accept";
        case "active": return g.isYourTurn ? "Your turn" : "Their turn";
        case "declined": return "Challenge declined";
        case "cancelled": return "Challenge withdrawn";
        case "finished":
            if (g.isSolo) return "Finished";
            if (!g.winnerId) return "Draw";
            return g.winnerId === userId ? "You won" : "They won";
    }
}

export const rowSx = {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    width: "100%",
    padding: "12px 14px",
    backgroundColor: COLORS.white,
    border: `1px solid ${COLORS.border}`,
    borderRadius: "14px",
    cursor: "pointer",
    font: "inherit",
    color: "inherit",
    touchAction: "manipulation",
} as const;

export const rowTitleSx = { fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.semibold, color: COLORS.onSurface } as const;
export const rowMetaSx = { fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary } as const;

