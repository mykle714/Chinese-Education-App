import React, { useEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import Icon from "../../components/Icon";
import {
    FLOATING_CORNER_PLATE_EDGE_PX,
    FLOATING_CORNER_PLATE_PX,
    floatingCornerPlateClearance,
    floatingCornerPlateFaceSx,
} from "../../components/FloatingCornerPlate";
import { COLORS } from "../../theme/colors";
import { playReactionFloat } from "./reactionFloat";
import { reactionEmoji, reactionIndexAt, STUDY_GROUP_REACTIONS, type StudyGroupReactionId } from "./reactions";

/**
 * StudyGroupReactionButton — the gold plate in the flp's bottom-left corner, twin of the exit
 * plate, that raises the reaction menu (docs/STUDY_GROUPS.md § 5b).
 *
 * Layer: feature view, mounted by FlashcardsLearnPage inside ContentArea.
 *
 * ── The gesture ──
 * Press and hold raises a horizontal row of reactions above the button. The same finger slides
 * onto one (it grows) and lets go to send it; letting go anywhere else sends nothing. The button
 * captures the pointer, so the row is only measured, never hit-tested.
 * A quick TAP, or the keyboard, leaves the row open to be tapped instead: the hold is not
 * something a learner can discover, or a keyboard can do.
 *
 * Presses never reach the card: the gesture surface skips every `button`.
 */

/** A press let go within this long, without leaving the button, is a tap. */
const TAP_MS = 300;
/** Row inset from the screen's sides, gap above the button, and the row's height, px. */
const ROW_SIDE_PX = 10;
const ROW_GAP_PX = 10;
const ROW_HEIGHT_PX = 48;

interface StudyGroupReactionButtonProps {
    /** Gone: the hint pawn's bubble or a game break has the space. */
    hidden: boolean;
    /** The plate's left inset, px. Default: the exit plate's mirror image. */
    left?: number;
    /**
     * Send it to the room. Omitted until the room socket exists: the button then only shows
     * its own echo.
     */
    onReact?: (reaction: StudyGroupReactionId) => void;
}

const StudyGroupReactionButton: React.FC<StudyGroupReactionButtonProps> = ({ hidden, left = FLOATING_CORNER_PLATE_EDGE_PX, onReact }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const rowRef = useRef<HTMLDivElement>(null);
    const echoRef = useRef<HTMLSpanElement>(null);
    const pressRef = useRef<{ pointerId: number; at: number; wasOpen: boolean } | null>(null);
    const [openState, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const open = openState && !hidden;

    // Hidden mid-press (a hint's bubble grew): drop the press, so it cannot send unseen.
    useEffect(() => {
        if (!hidden) return;
        pressRef.current = null;
        setOpen(false);
        setActive(-1);
    }, [hidden]);

    // A row left open by a tap closes on a press anywhere else.
    useEffect(() => {
        if (!open) return;
        const onPress = (e: PointerEvent) => {
            if (!(e.target instanceof Node && rootRef.current?.contains(e.target))) setOpen(false);
        };
        document.addEventListener("pointerdown", onPress, true);
        return () => document.removeEventListener("pointerdown", onPress, true);
    }, [open]);

    const react = (index: number) => {
        const reaction = STUDY_GROUP_REACTIONS[index];
        if (!reaction) return;
        onReact?.(reaction.id);
        // The viewer has no pawn on their own screen, so the button shows that it went.
        const emoji = reactionEmoji(reaction.id);
        if (echoRef.current && emoji) playReactionFloat(echoRef.current, emoji);
    };
    const close = () => {
        setOpen(false);
        setActive(-1);
    };
    const indexUnder = (e: React.PointerEvent) =>
        rowRef.current ? reactionIndexAt(e.clientX, e.clientY, rowRef.current.getBoundingClientRect()) : -1;

    const onPointerDown = (e: React.PointerEvent) => {
        if (e.button !== 0 || pressRef.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pressRef.current = { pointerId: e.pointerId, at: e.timeStamp, wasOpen: open };
        setOpen(true);
    };
    const onPointerMove = (e: React.PointerEvent) => {
        if (pressRef.current?.pointerId === e.pointerId) setActive(indexUnder(e));
    };
    const onPointerUp = (e: React.PointerEvent) => {
        const press = pressRef.current;
        if (press?.pointerId !== e.pointerId) return;
        pressRef.current = null;
        const index = indexUnder(e);
        if (index >= 0) {
            react(index);
            close();
            return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        const onButton = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
        const tapped = onButton && e.timeStamp - press.at < TAP_MS;
        if (tapped && !press.wasOpen) setActive(-1);
        else close();
    };
    const onPointerCancel = (e: React.PointerEvent) => {
        if (pressRef.current?.pointerId !== e.pointerId) return;
        pressRef.current = null;
        close();
    };

    return (
        <Box ref={rootRef} className="study-group-reactions" data-card-gesture="off" sx={{ display: "contents" }}>
            {/* Over the chat box and the hint pawn. Mounted only while open, so it is measured where it stands. */}
            {open && (
                <Box
                    ref={rowRef}
                    className="study-group-reactions__row"
                    role="group"
                    aria-label="Reactions"
                    sx={{
                        position: "absolute",
                        left: ROW_SIDE_PX,
                        right: ROW_SIDE_PX,
                        bottom: `calc(${floatingCornerPlateClearance()} + ${FLOATING_CORNER_PLATE_PX + ROW_GAP_PX}px)`,
                        height: ROW_HEIGHT_PX,
                        zIndex: 5,
                        display: "flex",
                        alignItems: "stretch",
                        borderRadius: `${ROW_HEIGHT_PX / 2}px`,
                        backgroundColor: COLORS.white,
                        border: `1px solid ${COLORS.border}`,
                        boxSizing: "border-box",
                        touchAction: "none",
                        animation: "studyGroupReactionRowIn 140ms ease-out",
                        "@keyframes studyGroupReactionRowIn": { from: { opacity: 0 } },
                    }}
                >
                    {STUDY_GROUP_REACTIONS.map((reaction, i) => (
                        <Box
                            key={reaction.id}
                            component="button"
                            type="button"
                            className={`study-group-reactions__option study-group-reactions__option--${reaction.id}`}
                            aria-label={reaction.label}
                            onClick={() => {
                                react(i);
                                close();
                            }}
                            sx={{
                                flex: "1 1 0",
                                minWidth: 0,
                                p: 0,
                                border: "none",
                                background: "none",
                                cursor: "pointer",
                                fontSize: 22,
                                lineHeight: 1,
                                WebkitTapHighlightColor: "transparent",
                                // Lifted clear of the finger that is on it.
                                transform: i === active ? "translateY(-30px) scale(1.7)" : "none",
                                transition: "transform 120ms ease-out",
                            }}
                        >
                            {reaction.emoji}
                        </Box>
                    ))}
                </Box>
            )}
            <Box
                component="button"
                type="button"
                className="study-group-reactions__plate"
                aria-label="Send a reaction"
                aria-expanded={open}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                // The pointer handlers own presses; a click with no pointer behind it is the keyboard's.
                onClick={(e: React.MouseEvent) => {
                    if (e.detail === 0) setOpen((v) => !v);
                }}
                // A long press must not raise the browser's own menu.
                onContextMenu={(e: React.MouseEvent) => e.preventDefault()}
                sx={{
                    ...floatingCornerPlateFaceSx({ walls: "down" }),
                    position: "absolute",
                    left,
                    bottom: floatingCornerPlateClearance(),
                    // Over the hint pawn's stage (2), whose box reaches toward it.
                    zIndex: 3,
                    cursor: "pointer",
                    visibility: hidden ? "hidden" : "visible",
                    touchAction: "none",
                    WebkitTouchCallout: "none",
                }}
            >
                <Icon name="add_reaction" size={24} weight={600} color={COLORS.onSurface} className="study-group-reactions__glyph" />
            </Box>
            <Box
                component="span"
                ref={echoRef}
                className="study-group-reactions__echo"
                aria-hidden
                sx={{
                    position: "absolute",
                    left: left + FLOATING_CORNER_PLATE_PX / 2,
                    bottom: `calc(${floatingCornerPlateClearance()} + ${FLOATING_CORNER_PLATE_PX}px)`,
                    zIndex: 5,
                    fontSize: 28,
                    lineHeight: 1,
                    opacity: 0,
                    pointerEvents: "none",
                }}
            />
        </Box>
    );
};

export default StudyGroupReactionButton;
