/**
 * imposterSocket.ts — opens the Imposter game's WebSocket (docs/IMPOSTER_GAME.md § 6, § 7).
 *
 * Auth: the same pattern as src/api/voiceSocket.ts — a browser WebSocket cannot set an
 * Authorization header, so the live access token is read at call time from authStorage (never
 * passed in: FRONTEND_LAYERING "no API function takes a token") and sent in the first `hello`
 * frame. The server also accepts the httpOnly access cookie on the upgrade.
 *
 * The socket is NOT re-opened on a silent token refresh: the server authenticates once at
 * `hello` (CLAUDE.md "never reload on token refresh"). A dropped socket is re-opened by
 * useImposterGame, and the server puts a seated player back in their room.
 *
 * Caller: src/features/imposter/useImposterGame.ts.
 */
import { API_BASE_URL } from '../constants';
import * as authStorage from '../utils/authStorage';
import {
    IMPOSTER_SOCKET_PATH,
    type ImposterClientMessage,
    type ImposterHelloMessage,
} from '../../server/contracts/imposter';

function socketUrl(): string {
    const base = API_BASE_URL || window.location.origin;
    const url = new URL(IMPOSTER_SOCKET_PATH, base);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.toString();
}

/** Open the Imposter socket and send `hello` as soon as it connects. */
export function openImposterSocket(): WebSocket {
    const ws = new WebSocket(socketUrl());
    ws.addEventListener(
        'open',
        () => {
            const hello: ImposterHelloMessage = { type: 'hello', token: authStorage.getToken(), language: 'zh' };
            ws.send(JSON.stringify(hello));
        },
        { once: true },
    );
    return ws;
}

/** Send a message if the socket is open (silently dropped otherwise). */
export function sendImposterMessage(ws: WebSocket | null, message: ImposterClientMessage): void {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}
