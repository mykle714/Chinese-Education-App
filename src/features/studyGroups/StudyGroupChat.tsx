import React, { useEffect, useRef, useState } from "react";
import { Box, Button, InputBase, Typography } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { halfKeycapSx } from "../../theme/halfKeycap";
import { SIZE, WEIGHT } from "../../theme/scale";
import { DEFAULT_SOURCE_ATTRIBUTE, KEEP_OPEN_VALUE, KEYBOARD_INSET_TIMING_CSS_VARIABLE, OPT_OUT_ATTRIBUTE, useKeyboardInset } from "../beginnerKeyboard";
import { FLP_CARD_CORNER_RATIO } from "../flashcards/constants";
import { PANEL_AWAY, PANEL_SLIDE_MS } from "../flashcards/FlashcardsLearnPage/useCardsPullDown";
import RoomLineText from "./RoomLineText";
import { STUDY_GROUP_CHAT_MAX_CHARS, useRoomFeed } from "./roomFeed";
import { useCardFrameBox } from "./useCardFrameBox";

/**
 * StudyGroupChat — the chat box that slides up in the cards' place once they are dragged off the
 * bottom of the screen, and is dragged down the same way to bring them back
 * (docs/STUDY_GROUPS.md § 5a; both drags are the flp's useCardsPullDown).
 *
 * Layer: feature view. Mounted by FlashcardsLearnPage inside ContentArea while there is a group.
 * It stays mounted when closed, hidden, so an unsent draft survives a look at the cards.
 *
 * It is exactly the card's size, place and corner (owner, 2026-12-17). Only the keyboard changes
 * that: its bottom edge then rises to stay clear. The PANEL around it reaches the bottom of the
 * study area: it is what slides, so that its own height always clears the screen.
 *
 * It shows the newest lines that fit and does not scroll (owner, 2026-12-17), so a drag anywhere
 * on it but the field and Send is the one that closes it.
 *
 * Any language: the field opens on the phone's keyboard with the app's switch bar, as the
 * Imposter chat does.
 */

/** Kept between the box and the keyboard, px. */
const KEYBOARD_GAP_PX = 8;
/** The topmost stretch of the lines, where one that does not fit fades out. */
const LINES_FADE = "linear-gradient(to bottom, transparent, #000 20px)";

// Send must not take focus from the field: a blur would drop the keyboard between press and
// release, so the tap would land on whatever slid under it.
const keepFieldFocus = (event: React.MouseEvent) => event.preventDefault();

interface StudyGroupChatProps {
    /** The sliding panel (useCardsPullDown `chatRef`). */
    panelRef: React.RefObject<HTMLDivElement | null>;
    open: boolean;
    cardFrameRef: React.RefObject<HTMLElement | null>;
    onSend: (text: string) => void;
}

const StudyGroupChat: React.FC<StudyGroupChatProps> = ({ panelRef, open, cardFrameRef, onSend }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const box = useCardFrameBox(panelRef, cardFrameRef);
    const lines = useRoomFeed();
    const [draft, setDraft] = useState("");
    const [focused, setFocused] = useState(false);
    const keyboardInset = useKeyboardInset();
    const lift = open && focused ? keyboardInset : 0;

    // The cards coming back take the keyboard down with the box.
    useEffect(() => {
        if (!open) inputRef.current?.blur();
    }, [open]);

    const send = () => {
        if (!draft.trim()) return;
        onSend(draft);
        setDraft("");
    };

    return (
        <Box
            ref={panelRef}
            className="study-group-chat-panel"
            sx={{
                position: "absolute",
                bottom: 0,
                zIndex: 1,
                // Below the screen until useCardsPullDown, which owns the inline transform, brings it up.
                transform: PANEL_AWAY,
                pointerEvents: "none",
            }}
            style={{ top: box?.top ?? 0, left: box?.left ?? 0, width: box?.width ?? 0 }}
        >
            <Box
                className={`study-group-chat study-group-chat--${open ? "open" : "closed"}`}
                role="region"
                aria-label="Study group chat"
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    display: "flex",
                    flexDirection: "column",
                    boxSizing: "border-box",
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.white,
                    p: "10px",
                    gap: "8px",
                    pointerEvents: "auto",
                    touchAction: "none",
                    // Hidden once it is down, so a closed box takes no focus or screen reader.
                    visibility: open && box ? "visible" : "hidden",
                    // The keyboard's own timing, published app-wide (beginnerKeyboard/transition.ts).
                    transition: `visibility 0s linear ${open ? 0 : PANEL_SLIDE_MS}ms, bottom var(${KEYBOARD_INSET_TIMING_CSS_VARIABLE}, 0ms)`,
                }}
                style={{
                    bottom: Math.max(box?.bottom ?? 0, lift > 0 ? lift + KEYBOARD_GAP_PX : 0),
                    borderRadius: (box?.width ?? 0) * FLP_CARD_CORNER_RATIO,
                }}
            >
                {/* Filled from the bottom; what does not fit runs out under the fade at the top. */}
                <Box
                    className="study-group-chat__lines"
                    role="log"
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "flex-end",
                        gap: "6px",
                        px: "4px",
                        WebkitMaskImage: LINES_FADE,
                        maskImage: LINES_FADE,
                    }}
                >
                    {lines.length === 0 && (
                        <Typography className="study-group-chat__empty" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.textSecondary }}>
                            Say hi to your study group.
                        </Typography>
                    )}
                    {lines.map((line) => (
                        <Typography
                            key={line.id}
                            className={`study-group-chat__line study-group-chat__line--${line.kind}`}
                            sx={{ flexShrink: 0, fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface, overflowWrap: "anywhere" }}
                        >
                            <RoomLineText line={line} />
                        </Typography>
                    ))}
                </Box>
                <Box
                    className="study-group-chat__composer"
                    // `keep`: tapping Send leaves the keyboard up for the next message.
                    {...{ [OPT_OUT_ATTRIBUTE]: KEEP_OPEN_VALUE }}
                    sx={{ flexShrink: 0, display: "flex", gap: "8px", alignItems: "center" }}
                >
                    <InputBase
                        className="study-group-chat__input"
                        inputRef={inputRef}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value.slice(0, STUDY_GROUP_CHAT_MAX_CHARS))}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onKeyDown={(e) => {
                            // Enter also confirms a word in a pinyin keyboard; that is not a send.
                            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                            e.preventDefault();
                            send();
                        }}
                        placeholder="Message your group…"
                        inputProps={{ [DEFAULT_SOURCE_ATTRIBUTE]: "os", "aria-label": "Message your study group", autoComplete: "off", enterKeyHint: "send" }}
                        sx={{
                            flex: 1,
                            px: "10px",
                            height: 40,
                            border: `1px solid ${COLORS.border}`,
                            borderRadius: "10px",
                            backgroundColor: COLORS.white,
                            fontFamily: FONTS.sans,
                            // 16px: iOS zooms the page into a smaller field on focus.
                            fontSize: SIZE.bodyLg,
                        }}
                    />
                    <Button
                        className="study-group-chat__send"
                        onClick={send}
                        onMouseDown={keepFieldFocus}
                        disabled={!draft.trim()}
                        sx={{
                            height: 40,
                            px: "14px",
                            minWidth: 0,
                            color: COLORS.onSurface,
                            fontFamily: FONTS.sans,
                            fontSize: SIZE.body,
                            fontWeight: WEIGHT.semibold,
                            textTransform: "none",
                            // The exit plate's gold pair. Disabled keeps the face, faded, as Reader keys do.
                            ...halfKeycapSx({ face: COLORS.gld, lip: COLORS.gldFrame, outline: COLORS.border }),
                            "&:hover": { backgroundColor: COLORS.gld },
                            "&.Mui-disabled": { backgroundColor: COLORS.gld, color: COLORS.onSurface, opacity: 0.45 },
                        }}
                    >
                        Send
                    </Button>
                </Box>
            </Box>
        </Box>
    );
};

export default StudyGroupChat;
