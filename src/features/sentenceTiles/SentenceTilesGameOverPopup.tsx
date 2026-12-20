import { Box, Button, Typography } from "@mui/material";
import MinimizablePopup from "../../components/MinimizablePopup";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { SentenceTilesGameView } from "../../../server/contracts/sentenceTiles";
import { TILES_HUE, pillButtonSx, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesGameOverPopup — how a game ended (docs/SENTENCE_TILES_GAME.md § "Pages" → the
 * game-over popup).
 *
 * The page has no state line (removed 2026-12-08 to give the board the space), so an ENDED game
 * (finished / declined / cancelled) says so here instead. SentenceTilesGamePage opens it once per
 * visit whenever the game it shows is ended — on opening a game that has already ended, or when
 * a move or the heartbeat ends it — and never on top of an open verdict (the last play's ruling
 * shows first; this follows when it closes).
 *
 * The same card as SentenceTilesVerdictPopup: MinimizablePopup without minimizing, a coloured
 * headline + caption byline, then Close. A finished game also shows the final scores; a solo game's
 * are yours and your best from earlier solo games.
 *
 * Layer: feature component, presentational. The caller owns when it is open.
 */
export default function SentenceTilesGameOverPopup({ game, onClose }: { game: SentenceTilesGameView; onClose: () => void }) {
    const { headline, tone, byline } = describeEnding(game);
    const headlineColor = tone === "good" ? COLORS.successInk : tone === "bad" ? COLORS.dangerInk : COLORS.onSurface;

    return (
        <MinimizablePopup classPrefix="sentence-tiles-game-over" zIndex={210}>
            <Box className="sentence-tiles-game-over__head" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                <Typography
                    className={`sentence-tiles-game-over__headline sentence-tiles-game-over__headline--${tone}`}
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.heading, fontWeight: WEIGHT.bold, color: headlineColor, textAlign: "center" }}
                >
                    {headline}
                </Typography>
                {byline && (
                    <Typography className="sentence-tiles-game-over__byline" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, textAlign: "center" }}>
                        {byline}
                    </Typography>
                )}
            </Box>

            {game.status === "finished" && (
                <Box className="sentence-tiles-game-over__scores" sx={{ display: "flex", alignItems: "stretch", justifyContent: "center" }}>
                    <FinalScore label="You" score={game.you.score} />
                    <Box className="sentence-tiles-game-over__scores-divider" sx={{ width: "1px", backgroundColor: COLORS.border, margin: "0 12px" }} />
                    {game.isSolo
                        ? <FinalScore label="Previous best" score={game.soloBest} />
                        : <FinalScore label={playerName(game.opponent)} score={game.opponent.score} />}
                </Box>
            )}

            <Button className="sentence-tiles-game-over__close" onClick={onClose} sx={{ ...pillButtonSx(TILES_HUE.mid), alignSelf: "stretch" }}>
                Close
            </Button>
        </MinimizablePopup>
    );
}

/** One side of the final score — the page's Score column, at popup scale. */
function FinalScore({ label, score }: { label: string; score: number | null }) {
    return (
        <Box className="sentence-tiles-game-over__score" sx={{ width: 110, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Typography sx={{ maxWidth: "100%", fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</Typography>
            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.title, fontWeight: WEIGHT.semibold, color: COLORS.onSurface, fontVariantNumeric: "tabular-nums", lineHeight: 1.1 }}>{score ?? "—"}</Typography>
        </Box>
    );
}

type Ending = { headline: string; tone: "good" | "bad" | "neutral"; byline: string | null };

/** The headline + byline for an ended game. Only the challenger can withdraw, so "cancelled" names them. */
function describeEnding(g: SentenceTilesGameView): Ending {
    if (g.isSolo) {
        const beaten = g.you.score > (g.soloBest ?? 0);
        return beaten
            ? { headline: "New high score!", tone: "good", byline: null }
            : { headline: "Game finished", tone: "neutral", byline: null };
    }
    const them = playerName(g.opponent);
    switch (g.status) {
        case "declined":
            return { headline: `${them} declined`, tone: "neutral", byline: "The challenge was not accepted." };
        case "cancelled":
            return { headline: g.opponent.userId ? "Challenge withdrawn" : "Game withdrawn", tone: "neutral", byline: g.youAreChallenger ? "You withdrew it." : `${them} withdrew it.` };
        default: {
            // finished: by resignation if the last recorded move is a resign, else by the turn limit.
            const last = g.moves[g.moves.length - 1];
            const resigned = last?.kind === "resign" ? (last.userId === g.you.userId ? "You resigned." : `${them} resigned.`) : null;
            if (!g.winnerId) return { headline: "A draw", tone: "neutral", byline: resigned };
            return g.winnerId === g.you.userId
                ? { headline: "You won!", tone: "good", byline: resigned }
                : { headline: `${them} won`, tone: "bad", byline: resigned };
        }
    }
}
