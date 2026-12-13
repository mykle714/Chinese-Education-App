import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../AuthContext";
import { openImposterSocket, sendImposterMessage } from "../../api/imposterSocket";
import {
    IMPOSTER_CLOSE_FORBIDDEN,
    IMPOSTER_CLOSE_REPLACED,
    IMPOSTER_CLOSE_UNAUTHORIZED,
    type ImposterClientMessage,
    type ImposterServerEvent,
    type ImposterView,
} from "../../../server/contracts/imposter";

/**
 * useImposterGame — the Imposter page's one connection (docs/IMPOSTER_GAME.md § 7).
 *
 * LAYER: feature hook (src/features/imposter). Owns the socket and the latest server SNAPSHOT
 * (`view`); the page renders only from `view`. Every server message after `hello` is a full
 * snapshot, so a reconnect needs no replay: the next snapshot is the truth, and a seated player
 * is put back in their room by the server (§ 2h).
 *
 * Reconnects with a capped backoff while the page is mounted, EXCEPT after a terminal close:
 * 4401 (signed out), 4403 (not a feature tester), 4409 (opened in another tab).
 *
 * Clock: deadlines are server epoch ms. `clockOffset` = serverNow − Date.now() at receipt, so
 * `Date.now() + clockOffset` is the server's clock (network delay ignored — a turn is 30 s).
 *
 * The connect effect keys on `user?.id`, never `token` (CLAUDE.md ⛔ rule).
 *
 * Referenced by: src/features/imposter/ImposterPage.tsx.
 */
export interface ImposterRefusal {
    action: string;
    message: string;
    /** Distinguishes two identical refusals in a row, so the UI re-shows the second. */
    seq: number;
}

export interface ImposterGame {
    view: ImposterView | null;
    clockOffset: number;
    connected: boolean;
    /** A terminal problem (not a tester, signed out, another tab): shown instead of the game. */
    fatal: string | null;
    refusal: ImposterRefusal | null;
    send(message: ImposterClientMessage): void;
}

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 10_000;

export function useImposterGame(): ImposterGame {
    const { user } = useAuth();
    const [view, setView] = useState<ImposterView | null>(null);
    const [clockOffset, setClockOffset] = useState(0);
    const [connected, setConnected] = useState(false);
    const [fatal, setFatal] = useState<string | null>(null);
    const [refusal, setRefusal] = useState<ImposterRefusal | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const refusalSeq = useRef(0);

    useEffect(() => {
        if (!user?.id) return;
        let disposed = false;
        let attempt = 0;
        let retryTimer: ReturnType<typeof setTimeout> | null = null;

        const connect = () => {
            const ws = openImposterSocket();
            wsRef.current = ws;
            ws.addEventListener("open", () => {
                attempt = 0;
                setConnected(true);
            });
            ws.addEventListener("message", (e) => {
                let event: ImposterServerEvent;
                try {
                    event = JSON.parse(String(e.data));
                } catch {
                    return;
                }
                if (event.type === "state") {
                    setClockOffset(event.view.serverNow - Date.now());
                    setView(event.view);
                } else if (event.type === "refused") {
                    refusalSeq.current += 1;
                    setRefusal({ action: event.action, message: event.message, seq: refusalSeq.current });
                } else if (event.type === "error" && event.fatal) {
                    setFatal(event.message);
                }
            });
            ws.addEventListener("close", (e) => {
                if (wsRef.current === ws) wsRef.current = null;
                setConnected(false);
                if (disposed) return;
                if (e.code === IMPOSTER_CLOSE_FORBIDDEN || e.code === IMPOSTER_CLOSE_UNAUTHORIZED) return;
                if (e.code === IMPOSTER_CLOSE_REPLACED) {
                    setFatal("Imposter is open in another tab.");
                    return;
                }
                const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempt);
                attempt += 1;
                retryTimer = setTimeout(connect, delay);
            });
        };
        connect();

        return () => {
            disposed = true;
            if (retryTimer) clearTimeout(retryTimer);
            wsRef.current?.close(1000, "page left");
            wsRef.current = null;
        };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id]);

    const send = useCallback((message: ImposterClientMessage) => sendImposterMessage(wsRef.current, message), []);

    return { view, clockOffset, connected, fatal, refusal, send };
}

/** The server's clock (ms), ticking every 250 ms while `active`. */
export function useServerNow(active: boolean, clockOffset: number): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!active) return;
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(id);
    }, [active]);
    return now + clockOffset;
}

/** Whole seconds left until a server deadline (null when there is none). */
export function useCountdown(deadline: number | null | undefined, clockOffset: number): number | null {
    const serverNow = useServerNow(!!deadline, clockOffset);
    if (!deadline) return null;
    return Math.max(0, Math.ceil((deadline - serverNow) / 1000));
}
