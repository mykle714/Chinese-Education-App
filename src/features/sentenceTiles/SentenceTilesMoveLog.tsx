import { Box, ButtonBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { SentenceTilesGameView, SentenceTilesMoveView } from "../../../server/contracts/sentenceTiles";
import { playerName, sectionLabelSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesMoveLog — the game's history, newest first (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * Shows every completed move plus YOUR OWN rejected lines (the server never sends the
 * opponent's rejections). A played line is shown joined, as the sentence it forms.
 *
 * Every JUDGED row (a play by either player, or one of your rejections) is a button with a
 * chevron: it reopens that line's verdict popup (SentenceTilesVerdictPopup) through
 * `onOpenVerdict`. This is the only way back to a verdict once its popup is closed.
 */
export default function SentenceTilesMoveLog({
    game,
    onOpenVerdict,
    loadingMoveId,
}: {
    game: SentenceTilesGameView;
    onOpenVerdict: (move: SentenceTilesMoveView) => void;
    /** The row whose verdict is being fetched (dimmed, not re-tappable), or null. */
    loadingMoveId: number | null;
}) {
    if (game.moves.length === 0) return null;
    const who = (m: SentenceTilesMoveView) => (m.userId === game.you.userId ? "You" : playerName(game.opponent));
    return (
        <Box className="sentence-tiles-log">
            <Typography className="sentence-tiles-log__label" sx={sectionLabelSx}>Moves</Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: "4px", padding: "0 16px" }}>
                {[...game.moves].reverse().map((m) => {
                    const judged = isJudged(m);
                    const loading = loadingMoveId === m.id;
                    return (
                        <ButtonBase
                            key={m.id}
                            className={`sentence-tiles-log__row sentence-tiles-log__row--${m.kind}${judged ? " sentence-tiles-log__row--judged" : ""}`}
                            disabled={!judged || loading}
                            onClick={judged ? () => onOpenVerdict(m) : undefined}
                            aria-label={judged ? "Show the judge's verdict" : undefined}
                            sx={{
                                display: "flex", alignItems: "baseline", gap: "8px", padding: "6px 0", textAlign: "left", justifyContent: "flex-start",
                                borderBottom: `1px solid ${COLORS.rowBorder}`,
                                opacity: loading ? 0.5 : 1,
                                // A non-judged row is plain text, not a button: no ripple, default cursor.
                                "&.Mui-disabled": { opacity: loading ? 0.5 : 1 },
                            }}
                        >
                            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, width: 22, flexShrink: 0 }}>{m.turnNumber}</Typography>
                            <Typography sx={{ flex: 1, fontFamily: FONTS.sans, fontSize: SIZE.body, color: m.kind === "rejected" ? COLORS.textSecondary : COLORS.onSurface }}>
                                {describe(m, who(m))}
                            </Typography>
                            {m.kind === "play" && (
                                <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}>+{m.points}</Typography>
                            )}
                            {judged && <Icon name="chevron_right" size={18} color={COLORS.textSecondary} sx={{ alignSelf: "center" }} />}
                        </ButtonBase>
                    );
                })}
            </Box>
        </Box>
    );
}

/** A move the judge ruled on: it has a verdict popup to reopen. */
function isJudged(m: SentenceTilesMoveView): boolean {
    return (m.kind === "play" || m.kind === "rejected") && !!m.lineWords?.length;
}

function describe(m: SentenceTilesMoveView, who: string): string {
    const line = (m.lineWords ?? []).join("");
    switch (m.kind) {
        case "play": return `${who}: ${line}`;
        case "rejected": return `${who} tried ${line} — rejected`;
        case "exchange": return `${who} swapped ${m.tileCount} tile${m.tileCount === 1 ? "" : "s"}`;
        case "pass": return `${who} passed`;
        case "resign": return `${who} resigned`;
    }
}
