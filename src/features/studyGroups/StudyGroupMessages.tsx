import React, { useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE } from "../../theme/scale";
import RoomLineText from "./RoomLineText";
import type { StudyGroupMember } from "./memberGesture";
import { BUBBLE_RADIUS_PX, memberTail, tailMouth, tailPath, viewerTail, type BubbleBox } from "./messageTail";
import { useRoomFeed, VIEWER_SPEAKER_ID, type RoomLine } from "./roomFeed";
import { MESSAGE_AREA_BOX, seatAngles } from "./seatLayout";

/**
 * StudyGroupMessages — the message area: the room's NEWEST line, in a speech bubble in the open
 * middle of the members' circle. A chat message has a short stem pointing at the pawn who said it;
 * an announcement (a milestone) has none, since nobody is speaking
 * (docs/STUDY_GROUPS.md § 5a).
 *
 * Layer: feature view, drawn by StudyGroupArea.
 *
 * One line at a time (owner, 2026-12-17: more is too crowded); a new one replaces it at once.
 * While the cards are up it fades a few seconds after it arrives, so it never lingers over
 * studying; while the chat is open it stays. The fade is a CSS animation with a delay, not a timer.
 */
const LINE_HOLD_MS = 7000;
const LINE_FADE_MS = 600;
/** Rows before a message ends in "…" (owner, 2026-12-17). */
const MAX_ROWS = 2;

interface StudyGroupMessagesProps {
    /** The other members, in seat order: a speaker's place gives the stem its aim. */
    members: readonly StudyGroupMember[];
    areaWidth: number;
    chatOpen: boolean;
}

const SpeechBubble: React.FC<StudyGroupMessagesProps & { line: RoomLine }> = ({ line, members, areaWidth, chatOpen }) => {
    const plateRef = useRef<HTMLDivElement>(null);
    const [bubble, setBubble] = useState<BubbleBox | null>(null);

    // The stem starts at the bubble's edge, so it needs the bubble's size. Layout offsets: the
    // entrance animation's transform must not skew them.
    useLayoutEffect(() => {
        const plate = plateRef.current;
        if (!plate) return;
        const top = MESSAGE_AREA_BOX.top + plate.offsetTop;
        setBubble({ halfWidth: plate.offsetWidth / 2, top, bottom: top + plate.offsetHeight });
    }, []);

    // Only chat messages have a stem (owner, 2026-12-17), and not one whose speaker has left.
    const seat = members.findIndex((member) => member.id === line.speaker.id);
    const tail = !bubble || line.kind !== "chat"
        ? null
        : line.speaker.id === VIEWER_SPEAKER_ID
            ? viewerTail(bubble)
            : seat >= 0 ? memberTail(bubble, seatAngles(members.length)[seat], areaWidth) : null;

    return (
        <Box
            className={`study-group-message study-group-message--${line.kind}`}
            sx={{
                position: "absolute",
                inset: 0,
                // Over every seat (their z-index is their scale × 100).
                zIndex: 200,
                animation: chatOpen
                    ? "studyGroupLineIn 200ms ease-out"
                    : `studyGroupLineIn 200ms ease-out, studyGroupLineOut ${LINE_FADE_MS}ms ease ${LINE_HOLD_MS}ms forwards`,
                "@keyframes studyGroupLineIn": { from: { opacity: 0, transform: "translateY(6px)" } },
                "@keyframes studyGroupLineOut": { to: { opacity: 0 } },
            }}
        >
            <Box
                className="study-group-message__place"
                sx={{ position: "absolute", left: "50%", transform: "translateX(-50%)", display: "flex", alignItems: "center", justifyContent: "center" }}
                style={MESSAGE_AREA_BOX}
            >
                <Box
                    ref={plateRef}
                    className="study-group-message__bubble"
                    sx={{
                        maxWidth: "100%",
                        boxSizing: "border-box",
                        px: "8px",
                        py: "3px",
                        borderRadius: `${BUBBLE_RADIUS_PX}px`,
                        border: `1px solid ${COLORS.border}`,
                        backgroundColor: COLORS.white,
                    }}
                >
                    {/* The clamp sits inside the bubble: clamped text shows through a box's own padding. */}
                    <Box
                        className="study-group-message__text"
                        sx={{
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.bodyLg,
                            lineHeight: LEADING.tight,
                            color: COLORS.onSurface,
                            overflowWrap: "anywhere",
                            display: "-webkit-box",
                            WebkitLineClamp: MAX_ROWS,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                        }}
                    >
                        <RoomLineText line={line} />
                    </Box>
                </Box>
            </Box>
            {tail && (
                <svg
                    className="study-group-message__tail"
                    width={1}
                    height={1}
                    style={{ position: "absolute", left: "50%", top: 0, overflow: "visible" }}
                >
                    {/* Its open end is covered by a white line over the bubble's own outline. */}
                    <path className="study-group-message__tail-outline" d={tailPath(tail)} fill={COLORS.white} stroke={COLORS.border} strokeWidth={1} strokeLinejoin="round" />
                    <path className="study-group-message__tail-mouth" d={tailMouth(tail)} stroke={COLORS.white} strokeWidth={2.5} />
                </svg>
            )}
        </Box>
    );
};

const StudyGroupMessages: React.FC<StudyGroupMessagesProps> = (props) => {
    const line = useRoomFeed().at(-1);
    // Keyed by line: each one is measured, and animates in, afresh.
    return line ? <SpeechBubble key={line.id} line={line} {...props} /> : null;
};

export default StudyGroupMessages;
