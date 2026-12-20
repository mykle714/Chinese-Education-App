import type { Server } from 'http';
import { WebSocketServer } from 'ws';
import { launchDuelController } from '../dal/setup.js';
import { LAUNCH_SOCKET_PATH } from '../contracts/launchDuel.js';
import { registerSocketPath } from './socketUpgrade.js';

/**
 * Launch — its one transport is a WebSocket on LAUNCH_SOCKET_PATH (docs/LAUNCH_GAME.md § 10).
 *
 * LAYER: HTTP route layer (registration only). Attached in server/server.ts only when
 * FEATURE_FLAGS.launchDuel is on; there is no REST router, so this is the one server chokepoint.
 */
export function attachLaunchDuelSocket(server: Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  registerSocketPath(server, LAUNCH_SOCKET_PATH, (req, socket, head) => {
    wss.handleUpgrade(req, socket, head, (ws) => launchDuelController.handleSocket(ws, req));
  });
}
