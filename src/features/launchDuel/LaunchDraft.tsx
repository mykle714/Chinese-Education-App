import { useState } from "react";
import { Box, Typography } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { SHADOW } from "../../theme/shadows";
import { LAUNCH_TUNING, type LaunchClientMessage, type LaunchDraftTile, type LaunchRoomView } from "../../../server/contracts/launchDuel";
import LaunchWordText from "./LaunchWordText";
import { GAME_HUE, SIDE_HUE, STAGE_HEIGHT, STAGE_WIDTH } from "./launchStyles";
import { useMsLeft } from "./useLaunchDuel";
import { useStageDrag } from "./useStageDrag";

/**
 * LaunchDraft — phase 1 (docs/LAUNCH_GAME.md § 2). One shared board: every word showing when the
 * time runs out goes into the duel. Drag a word onto the strip at the top to throw it out; a new
 * word takes its place. A tile the other player is holding is dimmed and cannot be picked up.
 *
 * Used by: LaunchDuelPage.tsx.
 */
const STRIP = 62;
const TIMER = 6;
const GAP = 4;
const COLUMNS = 3;
const ROWS = Math.ceil(LAUNCH_TUNING.wordSetSize / COLUMNS);
const TILE_W = (STAGE_WIDTH - GAP * (COLUMNS + 1)) / COLUMNS;
const TILE_H = (STAGE_HEIGHT - STRIP - TIMER - GAP * (ROWS + 1)) / ROWS;

interface LaunchDraftProps {
    room: LaunchRoomView;
    serverNow(): number;
    send(message: LaunchClientMessage): void;
}

export default function LaunchDraft({ room, serverNow, send }: LaunchDraftProps) {
    const [overStrip, setOverStrip] = useState(false);
    const left = useMsLeft(room.phaseDeadline, serverNow);
    return (
        <Box className="launch-draft" sx={{ position: "absolute", inset: 0, backgroundColor: SIDE_HUE.mine.tint }}>
            <Box
                className="launch-draft__discard"
                sx={{ position: "absolute", left: 0, right: 0, top: 0, height: STRIP, display: "flex", alignItems: "center", justifyContent: "center", gap: 1, backgroundColor: overStrip ? COLORS.redM : COLORS.red, borderBottom: `1px solid ${COLORS.border}` }}
            >
                <Icon name="delete" size={22} color={COLORS.onSurface} />
                <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.bodyLg, fontWeight: WEIGHT.semibold }}>Drag words here to throw them out</Typography>
            </Box>
            <Box className="launch-draft__timer" sx={{ position: "absolute", left: 0, top: STRIP, height: TIMER, width: "100%", backgroundColor: COLORS.card }}>
                <Box
                    className="launch-draft__timer-fill"
                    sx={{ height: "100%", width: "100%", transformOrigin: "left", backgroundColor: GAME_HUE.mark, transition: "transform 0.1s linear" }}
                    style={{ transform: `scaleX(${Math.min(1, left / LAUNCH_TUNING.draftMs)})` }}
                />
            </Box>
            {room.draft.map((tile) => (
                // Keyed by word: a replacement is a new tile, never the old one's drag.
                <DraftTile key={tile.wordId} tile={tile} send={send} onOverStrip={setOverStrip} />
            ))}
        </Box>
    );
}

function DraftTile({ tile, send, onOverStrip }: { tile: LaunchDraftTile; send: LaunchDraftProps["send"]; onOverStrip(over: boolean): void }) {
    const { slot, wordId } = tile;
    const taken = tile.heldBy === "them";
    const release = () => {
        onOverStrip(false);
        send({ type: "release", slot });
    };
    const { ref, dragging, handlers } = useStageDrag({
        disabled: taken,
        onStart: () => send({ type: "grab", slot, wordId }),
        onMove: (p) => onOverStrip(p.y < STRIP),
        onDrop: (p) => {
            if (p.y >= STRIP) return release();
            onOverStrip(false);
            send({ type: "discard", slot, wordId });
        },
        onCancel: release,
    });
    return (
        <Box
            className="launch-draft__slot"
            sx={{
                position: "absolute",
                left: GAP + (slot % COLUMNS) * (TILE_W + GAP),
                top: STRIP + TIMER + GAP + Math.floor(slot / COLUMNS) * (TILE_H + GAP),
                width: `${TILE_W}px`,
                height: `${TILE_H}px`,
                zIndex: dragging ? 2 : 1,
            }}
        >
            <Box
                ref={ref}
                {...handlers}
                className="launch-draft__tile"
                sx={{
                    width: "100%",
                    height: "100%",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "1px",
                    px: "4px",
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: "10px",
                    backgroundColor: COLORS.cardFace,
                    boxShadow: dragging ? SHADOW.raised : SHADOW.rest,
                    opacity: taken ? 0.35 : 1,
                    overflow: "hidden",
                    touchAction: "none",
                    cursor: "grab",
                    transition: dragging ? "none" : "transform 0.15s ease-out",
                }}
            >
                <LaunchWordText text={tile.text} font={23} />
                <Box className="launch-draft__dd" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.micro, lineHeight: 1.05, color: COLORS.textSecondary, textAlign: "center", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: "2", overflow: "hidden" }}>
                    {tile.dd}
                </Box>
            </Box>
        </Box>
    );
}
