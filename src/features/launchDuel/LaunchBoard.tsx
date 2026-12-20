import { useCallback, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import type { LaunchClientMessage, LaunchPhase, LaunchRoomView } from "../../../server/contracts/launchDuel";
import LaunchBench from "./LaunchBench";
import LaunchField from "./LaunchField";
import { wordAt } from "./fieldGeometry";
import { PARTITION_Y, SIDE_HUE, TOP_STRIP } from "./launchStyles";
import { useMsLeft } from "./useLaunchDuel";

/**
 * LaunchBoard — phase 2: the enemy's strip, both sides, and my bench (docs/LAUNCH_GAME.md § 3, § 4).
 * Shown from the countdown to the result. It connects the bench's drags to the words on the field;
 * the server decides what every drop does.
 *
 * Used by: LaunchDuelPage.tsx.
 */
interface LaunchBoardProps {
    phase: LaunchPhase;
    room: LaunchRoomView;
    serverNow(): number;
    send(message: LaunchClientMessage): void;
    onExit(): void;
}

export default function LaunchBoard({ phase, room, serverNow, send, onExit }: LaunchBoardProps) {
    const [targetId, setTargetId] = useState<number | null>(null);
    const locked = useMsLeft(room.lockedUntil || null, serverNow) > 0;
    const countdown = useMsLeft(phase === "countdown" ? room.phaseDeadline : null, serverNow);

    const under = useCallback(
        (point: { x: number; y: number }) => wordAt(room.words, point, serverNow()),
        [room.words, serverNow]
    );

    return (
        <Box className="launch-board" sx={{ position: "absolute", inset: 0 }}>
            <Box className="launch-board__strip" sx={{ position: "absolute", left: 0, right: 0, top: 0, height: TOP_STRIP, display: "flex", alignItems: "center", backgroundColor: SIDE_HUE.theirs.surface, borderBottom: `1px solid ${COLORS.border}`, pr: "10px", boxSizing: "border-box" }}>
                <ButtonBase className="launch-board__exit" aria-label="Leave the duel" onClick={onExit} sx={{ width: 44, height: "100%" }}>
                    <Icon name="chevron_left" size={24} />
                </ButtonBase>
                <Typography noWrap sx={{ flex: 1, fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.semibold }}>
                    {room.opponentName}
                    {room.opponentAway ? " (away)" : ""}
                </Typography>
                {room.overtime && <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.bold }}>Overtime</Typography>}
            </Box>

            <LaunchField
                words={room.words}
                serverNow={serverNow}
                targetId={targetId}
                wrong={room.wrong}
                locked={locked}
                losingId={room.result?.wordId ?? null}
            />

            <LaunchBench
                bench={room.bench}
                canAct={phase === "duel" && !locked}
                locked={locked}
                wrong={room.wrong}
                onAim={(point) => setTargetId(point ? (under(point)?.id ?? null) : null)}
                onDrop={(blockId, point) => {
                    const word = under(point);
                    if (word) send({ type: "drop", blockId, wordId: word.id });
                    return word !== null;
                }}
                onDismiss={(blockId) => send({ type: "dismiss", blockId })}
            />

            {countdown > 0 && (
                <Box className="launch-board__countdown" sx={{ position: "absolute", left: 0, right: 0, top: PARTITION_Y - 50, display: "flex", justifyContent: "center", pointerEvents: "none", zIndex: 4 }}>
                    <Box sx={{ width: 100, height: 100, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COLORS.white, border: `1px solid ${COLORS.border}`, fontFamily: FONTS.sans, fontSize: SIZE.display, fontWeight: WEIGHT.bold }}>
                        {Math.ceil(countdown / 1000)}
                    </Box>
                </Box>
            )}
        </Box>
    );
}
