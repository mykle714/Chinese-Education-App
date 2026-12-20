import type { IncomingMessage, Server } from 'http';
import type { Duplex } from 'stream';

/**
 * The HTTP server's ONE `upgrade` listener, dispatching WebSocket upgrades by path.
 *
 * LAYER: HTTP route layer (registration only). Each socket feature registers its path here
 * instead of adding its own `upgrade` listener: two listeners that each destroy "any other
 * path" would kill each other's upgrades. An upgrade on an unregistered path is refused.
 *
 * Registered today (each under its own feature flag, in server/server.ts):
 *   - /api/voice/session  — server/routes/voiceRoutes.ts → attachVoiceSocket (flag voiceAssistant)
 *   - /api/imposter/socket — server/routes/imposterRoutes.ts → attachImposterSocket (flag imposter)
 *   - /api/launchDuel/socket — server/routes/launchDuelRoutes.ts → attachLaunchDuelSocket (flag launchDuel)
 *
 * Docs: docs/VOICE_ASSISTANT.md § 3, docs/IMPOSTER_GAME.md § 6, docs/LAUNCH_GAME.md § 10.
 */
export type UpgradeHandler = (req: IncomingMessage, socket: Duplex, head: Buffer) => void;

const handlers = new Map<string, UpgradeHandler>();
const attachedServers = new WeakSet<Server>();

export function registerSocketPath(server: Server, path: string, handler: UpgradeHandler): void {
  handlers.set(path, handler);
  if (attachedServers.has(server)) return;
  attachedServers.add(server);
  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const reqPath = (req.url ?? '').split('?')[0];
    const handle = handlers.get(reqPath);
    if (!handle) {
      socket.destroy();
      return;
    }
    handle(req, socket, head);
  });
}
