import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Box, CircularProgress, Typography } from "@mui/material";
import NodePage from "../../components/NodePage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useBlockEdgeSwipe } from "../../hooks/useBlockEdgeSwipe";
import { navigateBackOr } from "../../utils/navigateBack";
import { setMinutePointsPaused } from "../../minutePoints/minutePointsPause";
import { pulseMinutePointsActivity } from "../../minutePoints/activityPulse";
import { IMPOSTER_ACTIVE_PHASES } from "../../../server/contracts/imposter";
import { useCountdown, useImposterGame } from "./useImposterGame";
import ImposterLobby from "./ImposterLobby";
import ImposterStatus from "./ImposterStatus";
import ImposterBoard from "./ImposterBoard";
import ImposterChat from "./ImposterChat";
import ImposterWordBox from "./ImposterWordBox";
import ImposterRoleReveal from "./ImposterRoleReveal";
import { mutedSx, turnGlowSx } from "./imposterStyles";
import { ImposterOpenWordContext } from "./imposterWordContext";
import { useWordEip } from "../../hooks/useWordEip";
import EipSheet from "../flashcards/FlashcardsLearnPage/EipSheet";

/**
 * ImposterPage — `/imposter`, the whole game on one page (docs/IMPOSTER_GAME.md).
 *
 * A NODE page reached from the Menu popover's Imposter row (flag `imposter`, testing features
 * on); the server refuses non-testers (close 4403 → shown as `fatal`). Everything renders from
 * the server's latest snapshot (useImposterGame):
 *   idle / queue / refill → ImposterLobby
 *   roles                 → ImposterRoleReveal (full-page overlay) over the room below
 *   roles … guess         → ImposterStatus + (your turn / your guess) ImposterWordBox + ImposterBoard
 *   results               → ImposterStatus (winners, Play again) + the board
 *
 * LAYOUT: a FOOTERLESS, NON-SCROLLING node page (NodePage `footerless scrollable={false}`,
 * owner 2026-12-12). The game scrolls inside `.imposter-page__scroller`; ImposterChat is a
 * static tray pinned under it whenever you hold a seat (game, results, the open room), so chat
 * never scrolls out of reach. No footer: Back is the way out.
 *
 * WORDS: every shown word is an ImposterWord, whose tap popup (the dd) drills into the word's
 * eip. The page owns that eip (useWordEip + EipSheet, as Sentence Tiles does) and hands
 * `openWord` (and whether the eip is open) down through ImposterOpenWordContext. On your move
 * the eip's inside edge glows like the chat tray (imposterStyles → turnGlowSx).
 *
 * Leaving the page closes the socket: mid-game the server marks the seat AFK and plays its
 * turns (§ 2h); coming back resumes it.
 *
 * MINUTE POINTS (§ 6): `/imposter` is in MINUTE_POINTS_ELIGIBLE_PAGES, but only an ACTIVE game
 * earns (role reveal → guess). Outside one the page holds `setMinutePointsPaused(true)`. During
 * one it pulses activity every few seconds (minutePoints/activityPulse), because a player may
 * only watch the board and read chat for long stretches.
 *
 * Referenced by: src/routes/registry.ts. Docs: docs/IMPOSTER_GAME.md § 6, § 7.
 */
const ACTIVITY_PULSE_MS = 10_000;

function ImposterPage() {
    usePageTitle("Imposter");
    useBlockEdgeSwipe(true);
    const navigate = useNavigate();
    const { view, clockOffset, connected, fatal, refusal, send } = useImposterGame();
    // Imposter is Chinese-only (ImposterService's LANGUAGE).
    const wordEip = useWordEip("zh");
    const { openWord } = wordEip;
    const wordEipContext = useMemo(
        () => ({ openWord: (word: string) => { void openWord(word); }, eipOpen: wordEip.open }),
        [openWord, wordEip.open],
    );

    const phase = view?.phase ?? "idle";
    const room = view?.room ?? null;
    const active = (IMPOSTER_ACTIVE_PHASES as readonly string[]).includes(phase);

    // Minute points: paused outside an active game, pulsed during one.
    useEffect(() => {
        setMinutePointsPaused(!active);
        if (!active) return;
        pulseMinutePointsActivity();
        const id = setInterval(() => {
            if (document.visibilityState === "visible") pulseMinutePointsActivity();
        }, ACTIVITY_PULSE_MS);
        return () => clearInterval(id);
    }, [active]);
    useEffect(() => () => setMinutePointsPaused(false), []);

    const myTurn = phase === "turns" && room?.turn?.seat === room?.mySeat;
    const myGuess = phase === "guess" && room?.guess?.seat === room?.mySeat;
    const turnSeconds = useCountdown(myTurn ? room?.turn?.deadline : myGuess ? room?.guess?.deadline : null, clockOffset);
    const myVote = useMemo(() => room?.vote?.votes.find((v) => v.voter === room.mySeat)?.target ?? null, [room]);
    const refusalFor = (action: string) => (refusal && refusal.action === action ? refusal.message : null);

    let body: React.ReactNode;
    if (fatal) {
        body = <Typography sx={mutedSx}>{fatal}</Typography>;
    } else if (!view) {
        body = (
            <Box className="imposter-page__connecting" sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                <CircularProgress size={24} />
            </Box>
        );
    } else if (!room || phase === "refill") {
        body = (
            <ImposterLobby
                view={view}
                clockOffset={clockOffset}
                onQueue={() => send({ type: "queue" })}
                onPlayBots={() => send({ type: "playBots" })}
                onLeaveQueue={() => send({ type: phase === "refill" ? "leave" : "leaveQueue" })}
            />
        );
    } else {
        body = (
            <Box className="imposter-page__room" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <ImposterStatus
                    phase={phase}
                    room={room}
                    clockOffset={clockOffset}
                    onReady={() => send({ type: "ready" })}
                    onPlayAgain={() => send({ type: "playAgain" })}
                    onLeave={() => send({ type: "leave" })}
                />
                {myTurn && room.turn && (
                    <ImposterWordBox
                        // A fresh box per turn: last round's text must not carry over.
                        key={`emit-${room.turn.index}`}
                        mode="emit"
                        target={room.myRole === "crew" ? room.target : null}
                        secondsLeft={turnSeconds}
                        onDraft={(text) => send({ type: "draft", text })}
                        onSubmit={(word) => send({ type: "emit", word })}
                        refusal={refusalFor("emit")}
                    />
                )}
                {myGuess && (
                    <ImposterWordBox
                        key="guess"
                        mode="guess"
                        target={null}
                        secondsLeft={turnSeconds}
                        onSubmit={(word) => send({ type: "guess", word })}
                        refusal={refusalFor("guess")}
                    />
                )}
                <ImposterBoard room={room} myVote={myVote} onVote={(target) => send({ type: "vote", target })} />
            </Box>
        );
    }

    // The chat tray shows whenever you hold a seat (the game, the results, the open room
    // while it refills) — not in the lobby or the queue, where there is no room to talk to.
    const showChat = !fatal && !!room;

    return (
        <NodePage
            title="Imposter"
            contentClassName="imposter-page-root"
            onBack={() => navigateBackOr(navigate, "/")}
            // No footer, no page scroll: the game scrolls in its own area and the chat tray
            // stays pinned to the bottom edge.
            footerless
            scrollable={false}
            // The role reveal: a full-page card in your role's hue for the whole `roles` phase.
            overlay={room && active ? <ImposterRoleReveal open={phase === "roles"} room={room} /> : undefined}
        >
            <Box
                className="imposter-page__scroller"
                sx={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", touchAction: "pan-y", overscrollBehavior: "contain" }}
            >
                <Box className="imposter-page" sx={{ display: "flex", flexDirection: "column", gap: 1.5, p: "13px 16px 16px", maxWidth: 640, mx: "auto", width: "100%", boxSizing: "border-box" }}>
                    {!connected && view && !fatal && (
                        <Typography className="imposter-page__reconnecting" sx={{ ...mutedSx, textAlign: "center" }}>Reconnecting…</Typography>
                    )}
                    <ImposterOpenWordContext.Provider value={wordEipContext}>{body}</ImposterOpenWordContext.Provider>
                </Box>
            </Box>
            {showChat && room && (
                <ImposterChat room={room} yourTurn={myTurn || myGuess} onSend={(text, channel) => send({ type: "chat", text, channel })} />
            )}
            <EipSheet
                eip={wordEip.eip}
                open={wordEip.open}
                onClose={wordEip.close}
                onSpeak={wordEip.tts.speak}
                onSpeakSentence={wordEip.tts.speakSentence}
                speakingKey={wordEip.tts.speakingKey}
                showSynonymsRelated
                showWordTools
                showLearning
                sharedLearning={wordEip.sharedLearning}
                // Your move while you read a word: the eip's inside edge glows like the chat tray.
                edgeOverlaySx={myTurn || myGuess ? turnGlowSx : undefined}
            />
        </NodePage>
    );
}

export default ImposterPage;
