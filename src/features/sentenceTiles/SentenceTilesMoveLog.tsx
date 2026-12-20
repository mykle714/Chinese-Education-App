import { Box, ButtonBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { SentenceTilesGameView, SentenceTilesMoveView } from "../../../server/contracts/sentenceTiles";
import { HISTORY_ROW_TINT, playerName } from "./sentenceTilesStyles";

/**
 * SentenceTilesMoveLog — the game's history rows, newest first (docs/SENTENCE_TILES_GAME.md § "Pages").
 * Rendered only inside SentenceTilesHistorySheet (the header's History button), which owns
 * the title and the empty state.
 *
 * Shows every completed move plus YOUR OWN rejected lines (the server never sends the
 * opponent's rejections). A played line is shown joined, as the sentence it forms.
 *
 * A judged row carries the turn's topic under the line.
 *
 * Rows do not name the player (owner, 2026-12-08): each is tinted by who made it
 * (HISTORY_ROW_TINT — yours vs the opponent's). The name stays in the row's aria-label, so the
 * colour is not the only cue for a screen reader.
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
    const who = (m: SentenceTilesMoveView) => (m.userId === game.you.userId ? "You" : playerName(game.opponent));
    return (
        <Box className="sentence-tiles-log">
            <Box className="sentence-tiles-log__rows" sx={{ display: "flex", flexDirection: "column", gap: "4px", padding: "0 16px" }}>
                {[...game.moves].reverse().map((m) => {
                    const judged = isJudged(m);
                    const loading = loadingMoveId === m.id;
                    const mine = m.userId === game.you.userId;
                    const text = describe(m);
                    return (
                        <ButtonBase
                            key={m.id}
                            className={`sentence-tiles-log__row sentence-tiles-log__row--${m.kind} sentence-tiles-log__row--${mine ? "yours" : "opponents"}${judged ? " sentence-tiles-log__row--judged" : ""}`}
                            disabled={!judged || loading}
                            onClick={judged ? () => onOpenVerdict(m) : undefined}
                            aria-label={`${who(m)}: ${text}${judged ? ". Show the judge's verdict" : ""}`}
                            sx={{
                                display: "flex", alignItems: "baseline", gap: "8px", padding: "6px 8px", textAlign: "left", justifyContent: "flex-start",
                                // The tint replaces the old hairline divider: the 4px gap between rows separates them.
                                backgroundColor: mine ? HISTORY_ROW_TINT.you : HISTORY_ROW_TINT.opponent,
                                borderRadius: "8px",
                                opacity: loading ? 0.5 : 1,
                                // A non-judged row is plain text, not a button: no ripple, default cursor.
                                "&.Mui-disabled": { opacity: loading ? 0.5 : 1 },
                            }}
                        >
                            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, width: 22, flexShrink: 0 }}>{m.turnNumber}</Typography>
                            <Typography sx={{ flex: 1, fontFamily: FONTS.sans, fontSize: SIZE.body, color: m.kind === "rejected" ? COLORS.textSecondary : COLORS.onSurface }}>
                                {text}
                                {judged && m.topic && (
                                    <Box component="span" className="sentence-tiles-log__topic" sx={{ display: "block", fontSize: SIZE.caption, color: COLORS.textSecondary }}>
                                        {m.topic}
                                    </Box>
                                )}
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

/** The row's text. It names no player: the row's tint says whose move it was. */
function describe(m: SentenceTilesMoveView): string {
    const line = (m.lineWords ?? []).join("");
    switch (m.kind) {
        case "play": return line;
        case "rejected": return `${line} — rejected`;
        // Both traded rack tiles, in games from before racks went away (2026-12-19).
        case "exchange":
        case "swap": return `Swapped ${m.tileCount} tile${m.tileCount === 1 ? "" : "s"}`;
        case "pass": return "Passed";
        case "resign": return "Resigned";
    }
}
