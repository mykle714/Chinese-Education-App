import type { IncomingMessage } from 'http';
import type { WebSocket, RawData } from 'ws';
import {
  IMPOSTER_CLOSE_FORBIDDEN,
  IMPOSTER_CLOSE_UNAUTHORIZED,
  type ImposterClientMessage,
  type ImposterServerEvent,
} from '../contracts/imposter.js';
import { ForbiddenError } from '../types/dal.js';
import { upgradeCookieToken, verifyAccessToken } from '../utils/socketAuth.js';
import type { ImposterConnection, ImposterService } from '../services/imposter/ImposterService.js';

/** How long a new socket may wait before sending `hello`. */
const HELLO_TIMEOUT_MS = 10_000;
/** Largest inbound frame accepted (every client message is a small JSON object). */
const MAX_INBOUND_BYTES = 4 * 1024;

/**
 * ImposterController — the Imposter game's transport layer (docs/IMPOSTER_GAME.md § 6, § 7).
 *
 * WebSocket (`/api/imposter/socket`, attached by server/routes/imposterRoutes.ts):
 *   1. The socket opens unauthenticated. The FIRST frame must be `hello` with the live access
 *      token (or the upgrade carries the httpOnly cookie) — the Voice pattern (server/utils/socketAuth.ts).
 *   2. ImposterService.connect applies the TESTER GATE: a non-tester is closed with 4403.
 *   3. Every later frame is parsed and forwarded to the service; this layer holds no game state.
 *   4. On close, the service marks the player AFK (mid-game) or drops them from the queue/room.
 *
 * Referenced by: server/dal/setup.ts, server/routes/imposterRoutes.ts.
 */
export class ImposterController {
  constructor(private readonly imposterService: ImposterService) {}

  handleSocket(ws: WebSocket, req: IncomingMessage): void {
    const cookieToken = upgradeCookieToken(req);
    let userId: string | null = null;
    let starting = false;

    const conn: ImposterConnection = {
      send: (event: ImposterServerEvent) => {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(event));
      },
      close: (code, reason) => {
        if (ws.readyState === ws.OPEN || ws.readyState === ws.CONNECTING) ws.close(code, reason);
      },
    };
    const fatal = (code: Extract<ImposterServerEvent, { type: 'error' }>['code'], message: string, closeCode: number) => {
      conn.send({ type: 'error', code, message, fatal: true });
      conn.close(closeCode, code);
    };

    const helloTimer = setTimeout(() => {
      if (!userId) fatal('badRequest', 'No hello message received.', 1008);
    }, HELLO_TIMEOUT_MS);

    ws.on('message', (data: RawData, isBinary: boolean) => {
      if (isBinary) return;
      const buf = Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data as ArrayBuffer);
      if (buf.length > MAX_INBOUND_BYTES) return;
      let msg: ImposterClientMessage;
      try {
        msg = JSON.parse(buf.toString('utf8'));
      } catch {
        return; // a malformed frame is ignored, not fatal
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

      if (!userId) {
        if (msg.type !== 'hello' || starting) return;
        starting = true;
        const id = verifyAccessToken(typeof msg.token === 'string' && msg.token ? msg.token : cookieToken);
        if (!id) {
          fatal('unauthorized', 'Please sign in again.', IMPOSTER_CLOSE_UNAUTHORIZED);
          return;
        }
        // Spanish is paused (CLAUDE.md): rooms are Chinese-only for now.
        if (msg.language !== 'zh') {
          fatal('badRequest', 'Imposter is Chinese-only for now.', 1008);
          return;
        }
        this.imposterService
          .connect(id, conn)
          .then(() => {
            clearTimeout(helloTimer);
            if (ws.readyState !== ws.OPEN) {
              this.imposterService.disconnect(id, conn);
              return;
            }
            userId = id;
          })
          .catch((err) => {
            clearTimeout(helloTimer);
            if (err instanceof ForbiddenError) {
              fatal('forbidden', err.message, IMPOSTER_CLOSE_FORBIDDEN);
              return;
            }
            console.error('[imposter] connect failed:', err instanceof Error ? err.message : err);
            fatal('internal', 'Could not join the game.', 1011);
          });
        return;
      }

      void this.imposterService.handle(userId, msg).catch((err) => {
        console.error('[imposter] message failed:', err instanceof Error ? err.message : err);
      });
    });

    ws.on('close', () => {
      clearTimeout(helloTimer);
      if (userId) this.imposterService.disconnect(userId, conn);
    });
    ws.on('error', (err) => console.error('[imposter] socket error:', err.message));
  }
}
