import { Box, Button, CircularProgress, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { IMPOSTER_IMPOSTER_COUNT, IMPOSTER_ROOM_SIZE, type ImposterView } from "../../../server/contracts/imposter";
import { useCountdown, useServerNow } from "./useImposterGame";
import { GAME_HUE, bodySx, keyButtonSx, mutedSx, panelSx } from "./imposterStyles";

/**
 * ImposterLobby — before a game: idle (how to play + Find a game / Play with bots), queued (wait time, players
 * waiting, when bots join) and the Play-again REFILL wait (docs/IMPOSTER_GAME.md § 2g, § 3).
 *
 * Bots (owner, 2026-12-12): when the wait passes the server's bot-fill threshold the empty seats
 * fill with bots that never chat. `queue.botFillAt` is that moment; the countdown here is
 * informational only — the server decides.
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterLobbyProps {
    view: ImposterView;
    clockOffset: number;
    onQueue(): void;
    /** Skip the queue: an instant game against 6 bots (server → ImposterService.startBotGame). */
    onPlayBots(): void;
    onLeaveQueue(): void;
}

export default function ImposterLobby({ view, clockOffset, onQueue, onPlayBots, onLeaveQueue }: ImposterLobbyProps) {
    const queued = view.phase === "queue" || view.phase === "refill";
    const botsIn = useCountdown(queued ? view.queue?.botFillAt : null, clockOffset);
    const serverNow = useServerNow(queued, clockOffset);
    const waited = queued && view.queue ? Math.max(0, Math.floor((serverNow - view.queue.joinedAt) / 1000)) : null;

    return (
        <Box className="imposter-lobby" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Box className="imposter-lobby__rules" sx={{ ...panelSx, p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Icon name="theater_comedy" size={22} color={COLORS.onSurface} />
                    <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.subtitle, fontWeight: WEIGHT.semibold }}>How to play</Typography>
                </Box>
                <Typography sx={bodySx}>
                    {IMPOSTER_ROOM_SIZE} players. {IMPOSTER_ROOM_SIZE - IMPOSTER_IMPOSTER_COUNT} are crew and see a secret Chinese word.
                    {" "}{IMPOSTER_IMPOSTER_COUNT} are imposters and only get a related hint word.
                </Typography>
                <Typography sx={bodySx}>
                    Over two rounds, everyone gives one word (up to 4 characters) about the secret word. Then talk it over and vote
                    someone out. If you catch an imposter, they get one chance to guess the word.
                </Typography>
            </Box>

            {!queued ? (
                <Box className="imposter-lobby__actions" sx={{ display: "flex", gap: 1.5, justifyContent: "center", flexWrap: "wrap" }}>
                    <Button className="imposter-lobby__find" onClick={onQueue} sx={{ ...keyButtonSx(GAME_HUE.mid), minHeight: 48, px: 4, fontSize: SIZE.bodyLg } as object}>
                        Find a game
                    </Button>
                    {/* No queue: you + 6 bots, at once. Bots never chat. Testers only, like the whole game. */}
                    <Button className="imposter-lobby__play-bots" onClick={onPlayBots} sx={{ ...keyButtonSx(COLORS.cardFace), minHeight: 48, px: 3, fontSize: SIZE.bodyLg, gap: 1 } as object}>
                        <Icon name="smart_toy" size={20} />
                        Play with bots
                    </Button>
                </Box>
            ) : (
                <Box className="imposter-lobby__queue" sx={{ ...panelSx, p: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                    <CircularProgress size={22} sx={{ color: GAME_HUE.mark }} />
                    <Typography sx={{ ...bodySx, fontWeight: WEIGHT.semibold }}>
                        {view.phase === "refill" ? "Finding players for the next game…" : "Finding a game…"}
                    </Typography>
                    <Typography sx={mutedSx}>
                        {waited !== null ? `${waited}s` : ""}
                        {view.queue ? ` · ${view.queue.waiting} waiting` : ""}
                    </Typography>
                    {/* Bots are hidden (docs/IMPOSTER_GAME.md § 3b): the bot-fill moment reads as a start time. */}
                    {botsIn !== null && botsIn > 0 && <Typography sx={mutedSx}>Starting within {botsIn}s</Typography>}
                    <Button className="imposter-lobby__cancel" onClick={onLeaveQueue} sx={keyButtonSx(COLORS.cardFace)}>
                        {view.phase === "refill" ? "Leave room" : "Cancel"}
                    </Button>
                </Box>
            )}
        </Box>
    );
}
