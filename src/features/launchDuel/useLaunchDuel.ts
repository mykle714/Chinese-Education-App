import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../AuthContext";
import { openLaunchSocket, sendLaunchMessage } from "../../api/launchDuelSocket";
import {
    LAUNCH_CLOSE_FORBIDDEN,
    LAUNCH_CLOSE_REPLACED,
    LAUNCH_CLOSE_UNAUTHORIZED,
    type LaunchClientMessage,
    type LaunchServerEvent,
    type LaunchView,
} from "../../../server/contracts/launchDuel";

/**
 * useLaunchDuel — the Launch page's one connection (docs/LAUNCH_GAME.md § 8, § 9).
 *
 * LAYER: feature hook. Owns the socket and the latest server SNAPSHOT; the page renders only from
 * `view`. Reconnects with a capped backoff, except after a terminal close (signed out, not a
 * tester, opened in another tab). The server puts a returning player back in their duel.
 *
 * CLOCK. Flights carry absolute server times, so both phones play one path in step. `serverNow()`
 * is this device's clock plus an offset measured from each snapshot. A snapshot that was slow to
 * arrive measures too small an offset, so the LARGEST one seen on this connection is kept: the
 * clock never steps backwards mid-flight.
 *
 * AWAY. Backgrounding the app counts as leaving, so it is reported to the server.
 *
 * Referenced by: src/features/launchDuel/LaunchDuelPage.tsx.
 */
export interface LaunchDuelConnection {
    view: LaunchView | null;
    connected: boolean;
    /** A terminal problem, shown instead of the game. */
    fatal: string | null;
    /** A passing problem (a duel that could not start); cleared by the next message sent. */
    notice: string | null;
    serverNow(): number;
    send(message: LaunchClientMessage): void;
}

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 10_000;

export function useLaunchDuel(): LaunchDuelConnection {
    const { user } = useAuth();
    const [view, setView] = useState<LaunchView | null>(null);
    const [connected, setConnected] = useState(false);
    const [fatal, setFatal] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const offsetRef = useRef(0);

    useEffect(() => {
        if (!user?.id) return;
        let disposed = false;
        let attempt = 0;
        let retryTimer: ReturnType<typeof setTimeout> | null = null;

        const reportAway = () => sendLaunchMessage(wsRef.current, { type: "away", away: document.hidden });

        const connect = () => {
            const ws = openLaunchSocket();
            wsRef.current = ws;
            let measured = -Infinity;
            ws.addEventListener("message", (e) => {
                let event: LaunchServerEvent;
                try {
                    event = JSON.parse(String(e.data));
                } catch {
                    return;
                }
                if (event.type === "error") {
                    if (event.fatal) setFatal(event.message);
                    else setNotice(event.message);
                    return;
                }
                if (measured === -Infinity) {
                    // The first snapshot: the server has accepted `hello`.
                    attempt = 0;
                    setConnected(true);
                    if (document.hidden) reportAway();
                }
                measured = Math.max(measured, event.view.serverNow - Date.now());
                offsetRef.current = measured;
                setView(event.view);
            });
            ws.addEventListener("close", (e) => {
                if (wsRef.current === ws) wsRef.current = null;
                if (disposed) return;
                setConnected(false);
                if (e.code === LAUNCH_CLOSE_FORBIDDEN || e.code === LAUNCH_CLOSE_UNAUTHORIZED) return;
                if (e.code === LAUNCH_CLOSE_REPLACED) {
                    setFatal("Launch is open in another tab.");
                    return;
                }
                retryTimer = setTimeout(connect, Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempt));
                attempt += 1;
            });
        };
        connect();
        document.addEventListener("visibilitychange", reportAway);

        return () => {
            disposed = true;
            document.removeEventListener("visibilitychange", reportAway);
            if (retryTimer) clearTimeout(retryTimer);
            wsRef.current?.close(1000, "page left");
            wsRef.current = null;
        };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id]);

    const serverNow = useCallback(() => Date.now() + offsetRef.current, []);
    const send = useCallback((message: LaunchClientMessage) => {
        setNotice(null);
        sendLaunchMessage(wsRef.current, message);
    }, []);

    return { view, connected, fatal, notice, serverNow, send };
}

/** Milliseconds left until a server time, updated every 100 ms; 0 once passed or when null. */
export function useMsLeft(until: number | null, serverNow: () => number): number {
    const [left, setLeft] = useState(0);
    useEffect(() => {
        const update = () => {
            const ms = until === null ? 0 : Math.max(0, until - serverNow());
            setLeft(ms);
            return ms;
        };
        if (update() === 0) return;
        const id = setInterval(() => {
            if (update() === 0) clearInterval(id);
        }, 100);
        return () => clearInterval(id);
    }, [until, serverNow]);
    return left;
}
