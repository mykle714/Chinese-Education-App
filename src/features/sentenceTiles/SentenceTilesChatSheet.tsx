import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box, InputBase, Typography } from "@mui/material";
import SheetPanel, { type SheetPanelBodyHandle } from "../../components/sheet/SheetPanel";
import Icon from "../../components/Icon";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { SENTENCE_TILES_CHAT_MAX_CHARS } from "../../../server/contracts/sentenceTiles";
import type { SentenceTilesChatMessageView, SentenceTilesGameView } from "../../../server/contracts/sentenceTiles";
import { sendSentenceTilesMessage, sentenceTilesErrorMessage } from "../../api/sentenceTiles";
import { mutedTextSx, PLAYER_HUE } from "./sentenceTilesStyles";

/**
 * SentenceTilesChatSheet — the two players' chat for one game, as a pull-up panel
 * (docs/SENTENCE_TILES_GAME.md § "Chat").
 *
 * Raised by the game page's header **Chat** button. A standard modal SheetPanel (titled
 * "Chat", ✕ + drag-down to dismiss), the History sheet's pattern: the body is the gesture
 * root, the message list inside it is the scroller, and the composer sits below the list.
 *
 * Bubbles wear each player's hue at the pale `tint` shade, the same fill as the header score
 * pills (PLAYER_HUE): yours on the right, the opponent's on the left. A faint time label
 * heads the thread and every message sent TIME_GAP_MS or more after the one before it.
 *
 * Posting: free text up to SENTENCE_TILES_CHAT_MAX_CHARS, Enter (or the send key) posts. The
 * server answers with the whole thread, which the page swaps into `game.chat` without
 * touching the rest of the game state (`onChat`). On a draft a note says the messages reach the
 * opponent with the opening move (and die with an unsent draft). New messages from the opponent arrive by
 * the page's heartbeat (`?chatSince=`). Once the game is over the composer is replaced by a
 * read-only note.
 *
 * Mounted only while open: the host unmounts it on `onClose`.
 *
 * Layer: feature component (owns only its draft text + send state). Depended on by:
 * SentenceTilesGamePage.tsx.
 */

/** A gap this long between two messages earns a new time label. */
const TIME_GAP_MS = 15 * 60 * 1000;
const SEND_BTN_PX = 36;

const timeLabel = (iso: string): string => {
    const d = new Date(iso);
    const sameDay = d.toDateString() === new Date().toDateString();
    const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    return sameDay ? time : `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${time}`;
};

export default function SentenceTilesChatSheet({
    game,
    onChat,
    onClose,
}: {
    game: SentenceTilesGameView;
    /** Adopt the thread a send returned. */
    onChat: (chat: SentenceTilesChatMessageView[]) => void;
    onClose: () => void;
}) {
    const bodyRef = useRef<SheetPanelBodyHandle | null>(null);
    const rootElRef = useRef<HTMLDivElement | null>(null);
    const scrollElRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useCallback((node: HTMLDivElement | null) => {
        rootElRef.current = node;
        bodyRef.current = { root: node, scroll: scrollElRef.current };
    }, []);
    const setScroll = useCallback((node: HTMLDivElement | null) => {
        scrollElRef.current = node;
        bodyRef.current = { root: rootElRef.current, scroll: node };
    }, []);

    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canPost = game.status === "draft" || game.status === "pending" || game.status === "active";
    const opponentName = game.opponent.name || game.opponent.username;
    const youId = game.you.userId;
    const latestId = game.chat.length > 0 ? game.chat[game.chat.length - 1].id : 0;

    // Keep the newest message in view: on open, and whenever one arrives.
    useLayoutEffect(() => {
        const el = scrollElRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [latestId]);

    const send = useCallback(async () => {
        const body = draft.trim();
        if (!body || sending) return;
        setSending(true);
        setError(null);
        try {
            const res = await sendSentenceTilesMessage(game.id, body);
            onChat(res.chat);
            setDraft("");
        } catch (err) {
            // The draft stays in the field so nothing typed is lost.
            setError(sentenceTilesErrorMessage(err, "Couldn't send. Please try again."));
        } finally {
            setSending(false);
        }
    }, [draft, sending, game.id, onChat]);

    // Clear a stale error as soon as the learner edits the draft.
    useEffect(() => { if (error) setError(null); }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

    const canSend = canPost && !sending && draft.trim().length > 0;

    return (
        <SheetPanel onClose={onClose} bodyRef={bodyRef} bodyKey="sentence-tiles-chat-sheet" title="Chat">
            <Box ref={setRoot} className="sentence-tiles-chat-sheet" sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
                <Box
                    ref={setScroll}
                    className="sentence-tiles-chat-sheet__thread"
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        overflow: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                        padding: "8px 16px 12px",
                        // `pan-y`, not `none`: SheetPanel leaves scroll gestures to the browser.
                        touchAction: "pan-y",
                        overscrollBehavior: "contain",
                    }}
                >
                    {/* A draft is invisible to the opponent until the opening move is sent; say so. */}
                    {game.status === "draft" && (
                        <Typography className="sentence-tiles-chat-sheet__draft-note" sx={{ ...mutedTextSx, textAlign: "center", fontSize: SIZE.caption }}>
                            {opponentName} will see these messages when you send your opening move. If you don't send it, they're discarded with the challenge.
                        </Typography>
                    )}
                    {game.chat.length === 0 ? (
                        <Typography className="sentence-tiles-chat-sheet__empty" sx={{ ...mutedTextSx, textAlign: "center" }}>
                            {canPost ? `Say hi to ${opponentName}.` : "No messages."}
                        </Typography>
                    ) : (
                        game.chat.map((m, i) => {
                            const mine = m.userId === youId;
                            const prev = game.chat[i - 1];
                            const showTime = !prev || Date.parse(m.createdAt) - Date.parse(prev.createdAt) >= TIME_GAP_MS;
                            return (
                                <Box key={m.id} className="sentence-tiles-chat-sheet__item" sx={{ display: "flex", flexDirection: "column" }}>
                                    {showTime && (
                                        <Typography
                                            className="sentence-tiles-chat-sheet__time"
                                            sx={{ alignSelf: "center", margin: "8px 0 4px", fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textFaint }}
                                        >
                                            {timeLabel(m.createdAt)}
                                        </Typography>
                                    )}
                                    <Typography
                                        className={`sentence-tiles-chat-sheet__bubble sentence-tiles-chat-sheet__bubble--${mine ? "you" : "opponent"}`}
                                        sx={{
                                            alignSelf: mine ? "flex-end" : "flex-start",
                                            maxWidth: "78%",
                                            padding: "8px 12px",
                                            // The tail corner points at the sender's side.
                                            borderRadius: mine ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                                            border: `1px solid ${COLORS.border}`,
                                            backgroundColor: mine ? PLAYER_HUE.you.tint : PLAYER_HUE.opponent.tint,
                                            fontFamily: FONTS.sans,
                                            fontSize: SIZE.body,
                                            lineHeight: LEADING.relaxed,
                                            color: COLORS.onSurface,
                                            whiteSpace: "pre-wrap",
                                            overflowWrap: "anywhere",
                                        }}
                                    >
                                        {m.body}
                                    </Typography>
                                </Box>
                            );
                        })
                    )}
                </Box>

                {canPost ? (
                    <Box className="sentence-tiles-chat-sheet__composer" sx={{ padding: "8px 16px 16px", borderTop: `1px solid ${COLORS.rowBorder}` }}>
                        <Box sx={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
                            <InputBase
                                className="sentence-tiles-chat-sheet__input"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    // Enter posts; Shift+Enter is a new line (desktop).
                                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        void send();
                                    }
                                }}
                                placeholder="Message"
                                multiline
                                maxRows={4}
                                inputProps={{ maxLength: SENTENCE_TILES_CHAT_MAX_CHARS, enterKeyHint: "send", "aria-label": "Message" }}
                                sx={{
                                    flex: 1,
                                    minHeight: SEND_BTN_PX,
                                    padding: "6px 14px",
                                    borderRadius: `${SEND_BTN_PX / 2}px`,
                                    border: `1px solid ${COLORS.border}`,
                                    backgroundColor: COLORS.white,
                                    fontFamily: FONTS.sans,
                                    fontSize: SIZE.body,
                                    color: COLORS.onSurface,
                                }}
                            />
                            <Box
                                component="button"
                                type="button"
                                className="sentence-tiles-chat-sheet__send"
                                aria-label="Send"
                                disabled={!canSend}
                                onClick={() => void send()}
                                sx={{
                                    flexShrink: 0,
                                    width: SEND_BTN_PX,
                                    height: SEND_BTN_PX,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    borderRadius: "50%",
                                    border: `1px solid ${COLORS.border}`,
                                    backgroundColor: PLAYER_HUE.you.surface,
                                    cursor: canSend ? "pointer" : "default",
                                    opacity: canSend ? 1 : 0.45,
                                    WebkitTapHighlightColor: "transparent",
                                }}
                            >
                                <Icon name="arrow_upward" size={20} color={COLORS.onSurface} />
                            </Box>
                        </Box>
                        {error && (
                            <Typography className="sentence-tiles-chat-sheet__error" sx={{ marginTop: "6px", fontFamily: FONTS.sans, fontSize: SIZE.caption, fontWeight: WEIGHT.semibold, color: COLORS.dangerInk }}>
                                {error}
                            </Typography>
                        )}
                    </Box>
                ) : (
                    <Typography className="sentence-tiles-chat-sheet__closed" sx={{ ...mutedTextSx, textAlign: "center", borderTop: `1px solid ${COLORS.rowBorder}` }}>
                        This game is over. The chat is read-only.
                    </Typography>
                )}
            </Box>
        </SheetPanel>
    );
}
