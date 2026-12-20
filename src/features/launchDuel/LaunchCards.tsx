import { Box, Button, CircularProgress, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { keyButtonSx } from "../../theme/keycapButton";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { LaunchRoomView, LaunchView } from "../../../server/contracts/launchDuel";
import { GAME_HUE, SIDE_HUE, bodySx, headingSx, mutedSx, panelSx } from "./launchStyles";
import { useMsLeft } from "./useLaunchDuel";

/**
 * The Launch screens around a duel (docs/LAUNCH_GAME.md § 6, § 7): LaunchLobby (rules and the
 * queue), LaunchIntro ("You vs …", before the draft) and LaunchResult.
 *
 * Used by: LaunchDuelPage.tsx.
 */
const bigButtonSx = (fill: string) => ({ ...keyButtonSx(fill), minHeight: 48, px: 3, fontSize: SIZE.bodyLg }) as object;

interface LaunchLobbyProps {
    view: LaunchView;
    notice: string | null;
    serverNow(): number;
    onQueue(): void;
    onCancel(): void;
}

export function LaunchLobby({ view, notice, serverNow, onQueue, onCancel }: LaunchLobbyProps) {
    return (
        <Box className="launch-lobby" sx={{ display: "flex", flexDirection: "column", gap: 2, p: "13px 16px 16px", maxWidth: 640, mx: "auto", width: "100%", boxSizing: "border-box" }}>
            <Box className="launch-lobby__rules" sx={{ ...panelSx, p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Icon name="rocket_launch" size={22} color={COLORS.onSurface} />
                    <Typography sx={{ ...bodySx, fontSize: SIZE.subtitle, fontWeight: WEIGHT.semibold }}>How to play</Typography>
                </Box>
                <Typography sx={bodySx}>First, you both pick the words. Drag the ones you don&apos;t want to the top.</Typography>
                <Typography sx={bodySx}>Then drag each definition onto its Chinese word to launch that word at your opponent. Tap a definition to throw it away.</Typography>
                <Typography sx={bodySx}>You lose when a word on your side rests across the middle line.</Typography>
            </Box>

            {view.queue ? (
                <Box className="launch-lobby__queue" sx={{ ...panelSx, p: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                    <CircularProgress size={22} sx={{ color: GAME_HUE.mark }} />
                    <Typography sx={{ ...bodySx, fontWeight: WEIGHT.semibold }}>Finding an opponent…</Typography>
                    <QueueClock joinedAt={view.queue.joinedAt} serverNow={serverNow} />
                    <Button className="launch-lobby__cancel" onClick={onCancel} sx={keyButtonSx(COLORS.cardFace)}>
                        Cancel
                    </Button>
                </Box>
            ) : (
                <Button className="launch-lobby__find" onClick={onQueue} sx={{ ...bigButtonSx(GAME_HUE.mid), alignSelf: "center" } as object}>
                    Find an opponent
                </Button>
            )}
            {notice && <Typography className="launch-lobby__notice" sx={{ ...mutedSx, textAlign: "center" } as object}>{notice}</Typography>}
        </Box>
    );
}

/** Seconds spent in the queue. */
function QueueClock({ joinedAt, serverNow }: { joinedAt: number; serverNow(): number }) {
    const HOUR = 3_600_000;
    const left = useMsLeft(joinedAt + HOUR, serverNow);
    return <Typography sx={mutedSx}>{Math.max(0, Math.floor((HOUR - left) / 1000))}s</Typography>;
}

export function LaunchIntro({ room }: { room: LaunchRoomView }) {
    return (
        <Box className="launch-intro" sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
            <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: 2, backgroundColor: SIDE_HUE.theirs.surface }}>
                <Typography sx={headingSx}>{room.opponentName}</Typography>
            </Box>
            <Box sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, px: 2, backgroundColor: SIDE_HUE.mine.surface }}>
                <Typography sx={headingSx}>You</Typography>
                <Typography sx={{ ...bodySx, fontSize: SIZE.bodyLg, textAlign: "center" } as object}>Get ready to throw out the words you don&apos;t want.</Typography>
            </Box>
        </Box>
    );
}

export function LaunchResult({ room, onAgain, onDone }: { room: LaunchRoomView; onAgain(): void; onDone(): void }) {
    const { result } = room;
    if (!result) return null;
    const title = result.winner === "me" ? "You win" : result.winner === "them" ? "You lose" : "Duel ended";
    const why =
        result.reason === "abandoned" ? `${result.winner === "me" ? room.opponentName : "You"} left the duel.`
        : result.reason === "terminated" ? "Both players left."
        : result.winner === "me" ? `A word crossed ${room.opponentName}'s line.`
        : "A word crossed your line.";
    return (
        <Box className="launch-result" sx={{ position: "absolute", inset: 0, zIndex: 5, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COLORS.scrim }}>
            <Box className="launch-result__card" role="status" sx={{ ...panelSx, width: 300, p: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5 }}>
                <Typography sx={headingSx}>{title}</Typography>
                <Typography sx={{ ...bodySx, textAlign: "center" } as object}>{why}</Typography>
                <Typography sx={mutedSx}>
                    Matches: you {result.myMatches}, {room.opponentName} {result.theirMatches}
                </Typography>
                <Box sx={{ display: "flex", gap: 1.5, mt: 1 }}>
                    <Button className="launch-result__again" onClick={onAgain} sx={bigButtonSx(GAME_HUE.mid)}>Play again</Button>
                    <Button className="launch-result__done" onClick={onDone} sx={bigButtonSx(COLORS.cardFace)}>Done</Button>
                </Box>
            </Box>
        </Box>
    );
}
