import type { IncomingMessage } from 'http';
import jwt from 'jsonwebtoken';
import { isAllowedOrigin } from '../middleware/allowedOrigins.js';

/**
 * WebSocket authentication helpers, shared by every socket controller.
 *
 * A browser WebSocket cannot set an Authorization header, so each socket authenticates in its
 * FIRST frame (the live access token) and falls back to the httpOnly `token` cookie sent on the
 * upgrade — the cookie only when the upgrade's Origin is one of ours (CSRF-style guard).
 *
 * Referenced by: server/controllers/VoiceSessionController.ts, server/controllers/ImposterController.ts,
 * server/controllers/LaunchDuelController.ts.
 * Docs: docs/VOICE_ASSISTANT.md § 3, docs/IMPOSTER_GAME.md § 6.
 */

/** The userId in a valid access token, or null. Mirrors authMiddleware.authenticateToken. */
export function verifyAccessToken(token: string | null | undefined): string | null {
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { userId?: string };
    return typeof decoded.userId === 'string' ? decoded.userId : null;
  } catch {
    return null;
  }
}

/** One cookie's value from a raw Cookie header. */
export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** The upgrade's access cookie, only when the request comes from an allowed origin. */
export function upgradeCookieToken(req: IncomingMessage): string | null {
  return isAllowedOrigin(req.headers.origin) ? readCookie(req.headers.cookie, 'token') : null;
}
