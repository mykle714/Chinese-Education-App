import type { Server } from 'http';
import { WebSocketServer } from 'ws';
import { imposterController } from '../dal/setup.js';
import { IMPOSTER_SOCKET_PATH } from '../contracts/imposter.js';
import { registerSocketPath } from './socketUpgrade.js';

/**
 * Imposter — its one transport is a WebSocket on IMPOSTER_SOCKET_PATH (docs/IMPOSTER_GAME.md § 6).
 *
 * LAYER: HTTP route layer (registration only). Attached in server/server.ts only when
 * FEATURE_FLAGS.imposter is on — the game has no REST router, so this is its one server-side
 * chokepoint. The tester gate is ImposterService.connect. Same-origin on PPE through nginx's
 * `/api` block, which already forwards `Upgrade`/`Connection` (nginx.conf), as for Voice.
 */
export function attachImposterSocket(server: Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  registerSocketPath(server, IMPOSTER_SOCKET_PATH, (req, socket, head) => {
    wss.handleUpgrade(req, socket, head, (ws) => imposterController.handleSocket(ws, req));
  });
}
