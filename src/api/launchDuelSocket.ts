/**
 * launchDuelSocket.ts — opens the Launch duel's WebSocket (docs/LAUNCH_GAME.md § 8).
 *
 * Auth as in src/api/imposterSocket.ts: the live access token is read from authStorage at call
 * time and sent in the first `hello` frame. The socket is not re-opened on a token refresh.
 *
 * Caller: src/features/launchDuel/useLaunchDuel.ts.
 */
import { API_BASE_URL } from '../constants';
import * as authStorage from '../utils/authStorage';
import {
    LAUNCH_SOCKET_PATH,
    type LaunchClientMessage,
} from '../../server/contracts/launchDuel';

function socketUrl(): string {
    const base = API_BASE_URL || window.location.origin;
    const url = new URL(LAUNCH_SOCKET_PATH, base);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.toString();
}

/** Open the Launch socket and send `hello` as soon as it connects. */
export function openLaunchSocket(): WebSocket {
    const ws = new WebSocket(socketUrl());
    ws.addEventListener(
        'open',
        () => {
            const hello: LaunchClientMessage = { type: 'hello', token: authStorage.getToken(), language: 'zh' };
            ws.send(JSON.stringify(hello));
        },
        { once: true },
    );
    return ws;
}

/** Send a message if the socket is open (silently dropped otherwise). */
export function sendLaunchMessage(ws: WebSocket | null, message: LaunchClientMessage): void {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}
