import type { IncomingMessage } from 'http';
import type { WebSocket, RawData } from 'ws';
import {
  LAUNCH_CLOSE_FORBIDDEN,
  LAUNCH_CLOSE_UNAUTHORIZED,
  type LaunchClientMessage,
  type LaunchServerEvent,
} from '../contracts/launchDuel.js';
import { ForbiddenError } from '../types/dal.js';
import { upgradeCookieToken, verifyAccessToken } from '../utils/socketAuth.js';
import type { LaunchConnection, LaunchDuelService } from '../services/launchDuel/LaunchDuelService.js';

/** How long a new socket may wait before sending `hello`. */
const HELLO_TIMEOUT_MS = 10_000;
/** Largest inbound frame accepted (every client message is a small JSON object). */
const MAX_INBOUND_BYTES = 4 * 1024;

/**
 * LaunchDuelController — the Launch duel's transport layer (docs/LAUNCH_GAME.md § 8, § 10).
 *
 * LAYER: controller. Authenticates the socket on its first frame (`hello`, the Voice/Imposter
 * pattern — server/utils/socketAuth.ts), parses every later frame and forwards it. Holds no game
 * state. LaunchDuelService.connect applies the feature-tester gate (close 4403).
 *
 * Referenced by: server/dal/setup.ts, server/routes/launchDuelRoutes.ts.
 */
export class LaunchDuelController {
  constructor(private readonly launchDuelService: LaunchDuelService) {}

  handleSocket(ws: WebSocket, req: IncomingMessage): void {
    const cookieToken = upgradeCookieToken(req);
    let userId: string | null = null;
    let starting = false;

    const conn: LaunchConnection = {
      send: (event: LaunchServerEvent) => {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(event));
      },
      close: (code, reason) => {
        if (ws.readyState === ws.OPEN || ws.readyState === ws.CONNECTING) ws.close(code, reason);
      },
    };
    const fatal = (code: Extract<LaunchServerEvent, { type: 'error' }>['code'], message: string, closeCode: number) => {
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
      let msg: LaunchClientMessage;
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
          fatal('unauthorized', 'Please sign in again.', LAUNCH_CLOSE_UNAUTHORIZED);
          return;
        }
        // Spanish is paused (CLAUDE.md): duels are Chinese-only for now.
        if (msg.language !== 'zh') {
          fatal('badRequest', 'Launch is Chinese-only for now.', 1008);
          return;
        }
        this.launchDuelService
          .connect(id, conn)
          .then(() => {
            clearTimeout(helloTimer);
            if (ws.readyState !== ws.OPEN) {
              this.launchDuelService.disconnect(id, conn);
              return;
            }
            userId = id;
          })
          .catch((err) => {
            clearTimeout(helloTimer);
            if (err instanceof ForbiddenError) {
              fatal('forbidden', err.message, LAUNCH_CLOSE_FORBIDDEN);
              return;
            }
            console.error('[launchDuel] connect failed:', err instanceof Error ? err.message : err);
            fatal('internal', 'Could not join the game.', 1011);
          });
        return;
      }

      void this.launchDuelService.handle(userId, msg).catch((err) => {
        console.error('[launchDuel] message failed:', err instanceof Error ? err.message : err);
      });
    });

    ws.on('close', () => {
      clearTimeout(helloTimer);
      if (userId) this.launchDuelService.disconnect(userId, conn);
    });
    ws.on('error', (err) => console.error('[launchDuel] socket error:', err.message));
  }
}
