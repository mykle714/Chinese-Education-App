import { Box, Button, Typography } from "@mui/material";
import MinimizablePopup from "../../components/MinimizablePopup";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { SentenceTilesGameView } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesSimpleMove } from "../../api/sentenceTiles";
import { pillButtonSx, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesForfeitPopup — "are you sure?" for the header flag (docs/SENTENCE_TILES_GAME.md
 * § "Pages" → the forfeit confirmation).
 *
 * The flag's move depends on the game state (SentenceTilesGamePage → forfeitMove): Resign an
 * active game, Decline a challenge sent to you, Withdraw your own challenge (Discard, while it is
 * still an unsent draft). Every one ends the game for good, so a tap on the flag opens this card
 * and only its red button does it. It replaced a tap-twice "armed flag" (owner, 2026-12-09: it
 * didn't read as a button with a consequence).
 *
 * The same card as SentenceTilesGameOverPopup / the verdict popup: MinimizablePopup without
 * minimizing, a headline + caption byline, then the buttons — Cancel, and the action in the red
 * ramp (`RAMP.red.mid`) because it can't be undone.
 *
 * Layer: feature component, presentational. The caller owns when it is open and runs the move.
 */
interface SentenceTilesForfeitPopupProps {
    game: SentenceTilesGameView;
    move: Exclude<SentenceTilesSimpleMove, "pass">;
    busy: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function SentenceTilesForfeitPopup({ game, move, busy, onConfirm, onCancel }: SentenceTilesForfeitPopupProps) {
    const { headline, byline, action } = describeForfeit(game, move);
    return (
        // Above the History sheet (1201) like the verdict popup, below CpcdPopup (1300).
        <MinimizablePopup classPrefix="sentence-tiles-forfeit" zIndex={1210}>
            <Box className="sentence-tiles-forfeit__head" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                <Typography
                    className="sentence-tiles-forfeit__headline"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.heading, fontWeight: WEIGHT.bold, color: COLORS.onSurface, textAlign: "center" }}
                >
                    {headline}
                </Typography>
                <Typography className="sentence-tiles-forfeit__byline" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, textAlign: "center" }}>
                    {byline}
                </Typography>
            </Box>
            <Box className="sentence-tiles-forfeit__actions" sx={{ display: "flex", gap: "8px", alignSelf: "stretch" }}>
                <Button className="sentence-tiles-forfeit__cancel" onClick={onCancel} sx={{ ...pillButtonSx(COLORS.white), flex: 1 }}>
                    Cancel
                </Button>
                <Button className={`sentence-tiles-forfeit__confirm sentence-tiles-forfeit__confirm--${move}`} disabled={busy} onClick={onConfirm} sx={{ ...pillButtonSx(RAMP.red.mid), flex: 1 }}>
                    {action}
                </Button>
            </Box>
        </MinimizablePopup>
    );
}

/** The copy for each forfeit. A draft hasn't been sent, so withdrawing it is a discard. */
function describeForfeit(g: SentenceTilesGameView, move: Exclude<SentenceTilesSimpleMove, "pass">): { headline: string; byline: string; action: string } {
    const them = playerName(g.opponent);
    switch (move) {
        case "resign":
            return { headline: "Resign this game?", byline: `${them} wins. This can't be undone.`, action: "Resign" };
        case "decline":
            return { headline: "Decline the challenge?", byline: `${them}'s challenge will be turned down.`, action: "Decline" };
        case "cancel":
            return g.status === "draft"
                ? { headline: "Discard this challenge?", byline: `It hasn't been sent to ${them} yet.`, action: "Discard" }
                : { headline: "Withdraw the challenge?", byline: `${them} hasn't accepted yet. The game will be cancelled.`, action: "Withdraw" };
    }
}
