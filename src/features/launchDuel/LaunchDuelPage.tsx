import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Box, CircularProgress, Typography } from "@mui/material";
import NodePage from "../../components/NodePage";
import { useBlockEdgeSwipe } from "../../hooks/useBlockEdgeSwipe";
import { usePageTitle } from "../../hooks/usePageTitle";
import { pulseMinutePointsActivity } from "../../minutePoints/activityPulse";
import { setMinutePointsPaused } from "../../minutePoints/minutePointsPause";
import { useLockStickerScene } from "../../stickers/stickerSceneLock";
import { LAUNCH_ACTIVE_PHASES } from "../../../server/contracts/launchDuel";
import LaunchBoard from "./LaunchBoard";
import { LaunchIntro, LaunchLobby, LaunchResult } from "./LaunchCards";
import LaunchDraft from "./LaunchDraft";
import LaunchStage from "./LaunchStage";
import { mutedSx } from "./launchStyles";
import { useLaunchDuel } from "./useLaunchDuel";

/**
 * LaunchDuelPage — `/launch-duel`, the whole game on one page (docs/LAUNCH_GAME.md).
 *
 * A footerless NODE page reached from the Menu popover's Launch row (flag `launchDuel`, testing
 * features on; the server refuses non-testers). The lobby and queue are the page itself. From the
 * intro to the result, a full-page LaunchStage covers it.
 *
 * Leaving mid-duel does not end it: the socket closes, your side stops acting, and coming back
 * puts you in the same duel (docs § 9).
 *
 * MINUTE POINTS: only a running duel earns. The page pauses them otherwise, and pulses activity
 * during one, since a player may watch for a while without touching anything.
 *
 * Referenced by: src/routes/registry.ts.
 */
const ACTIVITY_PULSE_MS = 10_000;

export default function LaunchDuelPage() {
    usePageTitle("Launch");
    useBlockEdgeSwipe(true);
    // The whole page, not just a duel: a match can start at any moment while queued, and a
    // sticker scene that had already begun would cover it (docs/CALENDAR_STICKERS.md § 3a).
    useLockStickerScene(true);
    const navigate = useNavigate();
    const { view, connected, fatal, notice, serverNow, send } = useLaunchDuel();
    const phase = view?.phase ?? "idle";
    const room = view?.room ?? null;
    const active = LAUNCH_ACTIVE_PHASES.includes(phase);
    // Always the Deck Tower, whatever page the Menu was opened over (owner, 2026-12-19). Replaced,
    // so a later Back does not walk into Launch again (docs/BACK_NAVIGATION.md Rule 2).
    const goBack = () => navigate("/", { replace: true });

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

    let stage: ReactNode = null;
    if (room && !fatal) {
        stage = (
            <LaunchStage>
                {phase === "intro" && <LaunchIntro room={room} />}
                {phase === "draft" && <LaunchDraft room={room} serverNow={serverNow} send={send} />}
                {(phase === "countdown" || phase === "duel" || phase === "over") && (
                    // Keyed by room, so nothing of one duel's board survives into the next.
                    <LaunchBoard key={room.roomId} phase={phase} room={room} serverNow={serverNow} send={send} onExit={goBack} />
                )}
                {phase === "over" && (
                    <LaunchResult
                        room={room}
                        onAgain={() => send({ type: "queue" })}
                        onDone={() => send({ type: "leave" })}
                    />
                )}
                {!connected && (
                    <Typography className="launch-duel-page__reconnecting" sx={{ ...mutedSx, position: "absolute", left: 0, right: 0, top: "45%", textAlign: "center", zIndex: 6 } as object}>
                        Reconnecting…
                    </Typography>
                )}
            </LaunchStage>
        );
    }

    return (
        <NodePage title="Launch" contentClassName="launch-duel-page-root" onBack={goBack} footerless scrollable={false} overlay={stage}>
            <Box className="launch-duel-page" sx={{ flex: 1, minHeight: 0, overflowY: "auto", touchAction: "pan-y", overscrollBehavior: "contain" }}>
                {fatal ? (
                    <Typography sx={{ ...mutedSx, p: 2, textAlign: "center" } as object}>{fatal}</Typography>
                ) : !view || !connected ? (
                    <Box className="launch-duel-page__connecting" sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                        <CircularProgress size={24} />
                    </Box>
                ) : (
                    <LaunchLobby
                        view={view}
                        notice={notice}
                        serverNow={serverNow}
                        onQueue={() => send({ type: "queue" })}
                        onCancel={() => send({ type: "leaveQueue" })}
                    />
                )}
            </Box>
        </NodePage>
    );
}
