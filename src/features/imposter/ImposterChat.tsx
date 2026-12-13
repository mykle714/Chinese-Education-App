import { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, InputBase, Typography } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import {
    IMPOSTER_CHAT_MAX_CHARS,
    chatDraftMentionsTarget,
    type ImposterChatChannel,
    type ImposterRoomView,
} from "../../../server/contracts/imposter";
import { SAFE_BOTTOM } from "../../theme/safeArea";
import { DEFAULT_SOURCE_ATTRIBUTE, KEEP_OPEN_VALUE, OPT_OUT_ATTRIBUTE, transitionForInset, useKeyboardInset } from "../beginnerKeyboard";
import { GAME_HUE, ROLE_HUE, TURN_GLOW_HUE, keyButtonSx, labelSx, turnGlowSx } from "./imposterStyles";

// The message list's fixed height in the tray: room for ~5 lines while leaving the board most
// of a phone screen. The list scrolls inside it.
const CHAT_LIST_HEIGHT = 128;
// The tray's normal bottom padding, above the home indicator.
const TRAY_PAD_BOTTOM_PX = 10;

// THE YOUR-TURN GLOW (imposterStyles → turnGlowSx): while you are typing in chat (the tray
// raised) and it is your move, the tray's inside edge glows. The eip does the same (ImposterPage).

// The tray's buttons must not take focus from the field: a blur would drop the tray (and the
// keyboard) between press and release, so the tap would land on whatever slid under it.
// Keeping focus also leaves the keyboard up for the next message.
const keepFieldFocus = (event: React.MouseEvent) => event.preventDefault();

/**
 * ImposterChat — the global chat and, for imposters, the imposter chat (docs/IMPOSTER_GAME.md § 2f).
 *
 *   - Global chat is open the whole game and in the open room. Any language, so the field opens
 *     on the OS keyboard (`data-beginner-keyboard-default="os"`, like the Dictionary search),
 *     with the switch bar's 写 / ā one tap away for Chinese. It must NOT opt out with `off`:
 *     that raises nothing at all where there is no OS keyboard (desktop, the demo frame).
 *   - Imposters get a channel switch (Everyone / Imposters) until the chats MERGE (the guess or
 *     the result reveal); after that everything is one chat. Imposter lines are tinted red for
 *     the imposters who can see them.
 *   - THE WARNING (crew only): while the draft contains the target word or any of its English
 *     glosses (contract → chatDraftMentionsTarget), a passive line shows under the field. It
 *     never blocks. Imposters never see it — their view carries no target or phrases.
 *
 * A STATIC TRAY (owner, 2026-12-12): ImposterPage renders it below the game's scroll area on a
 * footerless page, so it is always on screen while you hold a seat. The message list scrolls
 * inside the tray (touchAction pan-y opts in; the app is otherwise touchAction none).
 *
 * CHAT MODE (owner, 2026-12-12): focusing the message field raises the tray above the keyboard
 * (useKeyboardInset) and scrolls the list to its newest line, so you see both what you type and
 * the chat. While in chat mode on YOUR move (emit turn or guess), the tray's inside edge glows
 * (`turnGlowSx`) as a reminder to play.
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterChatProps {
    room: ImposterRoomView;
    /** It is your move (your emit turn or your guess): the tray glows while you are chatting. */
    yourTurn: boolean;
    onSend(text: string, channel: ImposterChatChannel): void;
}

export default function ImposterChat({ room, yourTurn, onSend }: ImposterChatProps) {
    const [draft, setDraft] = useState("");
    // CHAT MODE: the message field has focus. The tray then rises above whatever keyboard is
    // up (the OS's — the field opts out of ours) by padding its bottom with the keyboard's
    // height; it sits at the bottom of the page's flex column, so the game's scroll area above
    // shrinks to make room. Only in chat mode: the word box's handwriting keyboard must not
    // lift the tray over the word being written.
    const [focused, setFocused] = useState(false);
    const keyboardInset = useKeyboardInset();
    const lift = focused ? keyboardInset : 0;
    const [channel, setChannel] = useState<ImposterChatChannel>("global");
    const listRef = useRef<HTMLDivElement | null>(null);
    const isImposter = room.myRole === "imposter";
    const canWhisper = isImposter && !room.chatsMerged;
    const activeChannel: ImposterChatChannel = canWhisper ? channel : "global";

    // Follow new messages.
    const lastId = room.chat[room.chat.length - 1]?.id;
    // Also on entering chat mode, so the latest lines are in view above what you type.
    useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [lastId, focused]);

    const warn = useMemo(
        () => !isImposter && !!room.target && chatDraftMentionsTarget(draft, room.target, room.warnPhrases),
        [draft, isImposter, room.target, room.warnPhrases],
    );

    const send = () => {
        const text = draft.trim();
        if (!text) return;
        onSend(text, activeChannel);
        setDraft("");
    };

    return (
        <Box
            className="imposter-chat"
            sx={{
                // A docked tray, not a floating card: full-bleed, flat bottom on the screen edge,
                // rounded top corners, a hairline over the top and no shadow (theme/shadows.ts: light
                // only comes from above, so a tray cannot cast upward). Clears the home indicator itself
                // (the page is footerless).
                flexShrink: 0,
                // Side hairlines too, so the line follows the rounded corners down to the edge.
                border: `1px solid ${COLORS.border}`,
                borderBottom: "none",
                borderRadius: "14px 14px 0 0",
                backgroundColor: COLORS.cardFace,
                pt: "8px",
                px: "12px",
                // Raised: clear the keyboard. Resting: clear the home indicator.
                pb: lift > 0 ? `${lift + TRAY_PAD_BOTTOM_PX}px` : `calc(${TRAY_PAD_BOTTOM_PX}px + ${SAFE_BOTTOM})`,
                transition: transitionForInset(lift, "padding-bottom"),
                ...(focused && yourTurn ? { borderColor: TURN_GLOW_HUE.mid, ...turnGlowSx } : {}),
            }}
        >
        <Box className="imposter-chat__inner" sx={{ maxWidth: 640, mx: "auto", display: "flex", flexDirection: "column", gap: 0.75 }}>
            <Box className="imposter-chat__head" sx={{ display: "flex", alignItems: "center", gap: 1, px: 0.5 }}>
                <Typography sx={{ ...labelSx, flex: 1 }}>{room.chatsMerged && isImposter ? "Chat (merged)" : "Chat"}</Typography>
                {canWhisper && (
                    <Box className="imposter-chat__channels" sx={{ display: "flex", gap: 0.5 }}>
                        {(["global", "imposter"] as const).map((ch) => (
                            <Button
                                key={ch}
                                className={`imposter-chat__channel imposter-chat__channel--${ch}`}
                                onClick={() => setChannel(ch)}
                                onMouseDown={keepFieldFocus}
                                sx={{
                                    ...keyButtonSx(channel === ch ? (ch === "imposter" ? ROLE_HUE.imposter.tint : GAME_HUE.tint) : COLORS.cardFace),
                                    minHeight: 28,
                                    px: 1.25,
                                    fontSize: SIZE.caption,
                                } as object}
                            >
                                {ch === "global" ? "Everyone" : "Imposters"}
                            </Button>
                        ))}
                    </Box>
                )}
            </Box>

            <Box
                ref={listRef}
                className="imposter-chat__list"
                sx={{ height: CHAT_LIST_HEIGHT, overflowY: "auto", touchAction: "pan-y", display: "flex", flexDirection: "column", gap: 0.5, px: 0.5 }}
            >
                {room.chat.length === 0 && (
                    <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textFaint }}>No messages yet.</Typography>
                )}
                {room.chat.map((m) => (
                    <Box
                        key={m.id}
                        className={`imposter-chat__message imposter-chat__message--${m.seat === null ? "system" : m.channel}`}
                        sx={{
                            px: m.channel === "imposter" ? 0.75 : 0,
                            borderRadius: "6px",
                            backgroundColor: m.channel === "imposter" ? ROLE_HUE.imposter.tint : "transparent",
                        }}
                    >
                        {m.seat === null ? (
                            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, fontStyle: "italic", color: COLORS.textSecondary }}>{m.text}</Typography>
                        ) : (
                            <Typography sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface, wordBreak: "break-word" }}>
                                <Box component="span" sx={{ fontWeight: WEIGHT.semibold }}>{room.seats[m.seat]?.name ?? "?"}: </Box>
                                {m.text}
                            </Typography>
                        )}
                    </Box>
                ))}
            </Box>

            <Box
                className="imposter-chat__composer"
                // `keep`: tapping Send (or anything else in the composer) leaves the keyboard up.
                {...{ [OPT_OUT_ATTRIBUTE]: KEEP_OPEN_VALUE }}
                sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <InputBase
                    className="imposter-chat__input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value.slice(0, IMPOSTER_CHAT_MAX_CHARS))}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            send();
                        }
                    }}
                    placeholder={activeChannel === "imposter" ? "Message the other imposter…" : "Message everyone…"}
                    inputProps={{ [DEFAULT_SOURCE_ATTRIBUTE]: "os", "aria-label": "Chat message", autoComplete: "off" }}
                    sx={{
                        flex: 1,
                        px: 1.25,
                        height: 38,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: "10px",
                        backgroundColor: COLORS.white,
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.body,
                    }}
                />
                <Button className="imposter-chat__send" onClick={send} onMouseDown={keepFieldFocus} disabled={!draft.trim()} sx={{ ...keyButtonSx(GAME_HUE.tint), minHeight: 38 } as object}>
                    Send
                </Button>
            </Box>
            {warn && (
                <Typography className="imposter-chat__warning" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary, px: 0.5 }}>
                    Careful — your message gives the word away.
                </Typography>
            )}
        </Box>
        </Box>
    );
}
