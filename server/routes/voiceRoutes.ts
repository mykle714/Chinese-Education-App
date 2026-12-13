import type { Server } from 'http';
import { Router } from 'express';
import { WebSocketServer } from 'ws';
import { authenticateToken } from '../authMiddleware.js';
import { voiceSessionController } from '../dal/setup.js';
import { VOICE_SOCKET_PATH } from '../contracts/voice.js';
import { handle } from './asyncHandler.js';
import { registerSocketPath } from './socketUpgrade.js';

/**
 * Voice Assistant routes — /api/voice/* (docs/VOICE_ASSISTANT.md § 2, § 9).
 *
 * LAYER: HTTP route layer (registration only). Mounted in server/server.ts only when
 * FEATURE_FLAGS.voiceAssistant is on (docs/FEATURE_FLAGS.md); `attachVoiceSocket` is applied
 * under the same flag. Handlers live on VoiceSessionController.
 *
 * This was the app's FIRST WebSocket (Q3); the Imposter game's is the second (both share
 * ./socketUpgrade.ts). The client derives the socket URL from
 * API_BASE_URL (src/api/voiceSocket.ts): in dev that is the backend directly
 * (http://localhost:5000), so no dev proxy is involved; on PPE it is same-origin through the
 * frontend nginx, whose `/api` block already forwards `Upgrade`/`Connection` (nginx.conf).
 * See docs/VOICE_ASSISTANT_DEPLOY_RUNBOOK.md for PPE.
 */
const router = Router();

router.get('/api/voice/sessions', authenticateToken, handle(voiceSessionController.listSessions, voiceSessionController));
router.get('/api/voice/sessions/:id', authenticateToken, handle(voiceSessionController.getTranscript, voiceSessionController));
router.post('/api/voice/speak', authenticateToken, handle(voiceSessionController.speak, voiceSessionController));
router.get('/api/voice/usage', authenticateToken, handle(voiceSessionController.usage, voiceSessionController));

/**
 * Attach the voice WebSocket to the HTTP server, on VOICE_SOCKET_PATH through the shared
 * upgrade dispatcher (./socketUpgrade.ts — other paths belong to other sockets or are refused).
 * Auth happens in the first frame (VoiceSessionController.handleSocket), not at upgrade time.
 */
export function attachVoiceSocket(server: Server): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  registerSocketPath(server, VOICE_SOCKET_PATH, (req, socket, head) => {
    wss.handleUpgrade(req, socket, head, (ws) => voiceSessionController.handleSocket(ws, req));
  });
}

export default router;
