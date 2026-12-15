/**
 * Shared access-token refresh core for the proper refresh-token scheme
 * (server migration 85). Single source of truth so the fetch interceptor, the
 * axios client, and AuthContext all share ONE in-flight refresh — a burst of
 * concurrent 401s triggers exactly one /api/auth/refresh, and everyone awaits it.
 *
 * Flow: POST /api/auth/refresh sends the httpOnly refresh-token cookie; on
 * success the server rotates the refresh cookie and returns a new short-lived
 * access token, which we hold in authStorage's in-memory slot (for the
 * Authorization header) and broadcast to AuthContext via the registered
 * handler. The token is never persisted to disk.
 */
import { API_BASE_URL } from '../constants';
import * as authStorage from './authStorage';
import { authLog, authError, tokenPreview } from './authDebug';
import { getBrowserTimezone } from './browserTimezone';
import type { User } from '../types';

/**
 * One successful rotation: the new access token AND the signed-in user's profile. The
 * server's POST /api/auth/refresh has always returned both (UserController.refresh →
 * `{ user, token }`, the same `userDAL.findById` row GET /api/auth/me returns), so a cold
 * start restores the whole session in ONE round trip (`restoreSession`) instead of
 * refresh → /me (docs/LAUNCH_SCREEN.md § "Auth on a cold start").
 */
export interface RestoredSession {
  token: string;
  user: User;
}

// The unpatched fetch, captured at MODULE-EVAL time.
//
// Why capture it: setupFetchInterceptor() replaces window.fetch (from a useEffect)
// so every request gets transparent refresh-and-retry on a 401. The refresh request
// itself must NOT go through that — a failing refresh would re-enter the
// interceptor, which would await the very in-flight promise it is trying to
// resolve, and hang. Module eval runs before any useEffect, so this binding is
// always the original.
//
// The `typeof window` guard is what makes this module importable without a DOM.
// It used to be a bare `window.fetch.bind(window)`, which threw
// `ReferenceError: window is not defined` the moment ANY module in this import
// subtree was loaded by a Node test runner — that is why the route registry could
// not be unit-tested. The guard keeps the eager capture (so the no-recursion
// guarantee is unchanged) and simply falls back to the global fetch off-DOM.
const nativeFetch: typeof fetch =
  typeof window !== 'undefined'
    ? window.fetch.bind(window)
    : globalThis.fetch.bind(globalThis);

// Set by AuthContext so a refreshed token can flow back into React state.
let onAccessTokenRefreshed: ((token: string) => void) | null = null;

export const setRefreshHandlers = (onRefreshed: (token: string) => void): void => {
  onAccessTokenRefreshed = onRefreshed;
};

// The single shared in-flight refresh promise (null when idle).
let inflight: Promise<RestoredSession | null> | null = null;

/** The one shared rotation: concurrent callers (a burst of 401s, the cold-start restore) await one request. */
function sharedRefresh(): Promise<RestoredSession | null> {
  if (!inflight) {
    inflight = doRefresh().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

/**
 * Attempt to refresh the access token. Returns the new token on success, or null
 * if the refresh failed (no/expired/revoked refresh cookie) — callers treat null
 * as "session is truly over, redirect to login". Concurrent callers share one
 * request.
 */
export async function attemptTokenRefresh(): Promise<string | null> {
  return (await sharedRefresh())?.token ?? null;
}

/**
 * Restore the session on a cold start: one rotation that yields the token AND the user
 * (AuthContext's mount restore). Shares the in-flight request with `attemptTokenRefresh`,
 * so a data call that 401s while the restore is running waits on the same rotation.
 */
export function restoreSession(): Promise<RestoredSession | null> {
  return sharedRefresh();
}

/**
 * End the session on the SERVER: revoke the presented refresh token and clear
 * both auth cookies (POST /api/auth/logout).
 *
 * Every client-side "you are logged out now" path must call this. Clearing only
 * the in-memory access token leaves the httpOnly refresh cookie alive, so the
 * login screen ends up sitting on top of a still-valid session — AuthContext's
 * silent refresh signs the user straight back in, and deleting "/login" from the
 * URL walks into the app. Revoking makes the redirect mean what it says.
 *
 * Uses the captured native fetch so it can never re-enter the interceptor (which
 * is what calls it) and swallows failures — the client-side clear happens
 * regardless.
 */
export async function endServerSession(): Promise<void> {
  // Log the caller: a session ending unexpectedly is almost always someone
  // calling this at the wrong moment, and the stack names them.
  authLog('endServerSession: revoking refresh token', {
    calledFrom: new Error().stack?.split('\n').slice(2, 5).join(' | '),
  });
  try {
    await nativeFetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include', // send the httpOnly refresh cookie so it can be revoked
    });
  } catch (e) {
    // Network error — nothing more we can do client-side.
    authError('endServerSession: logout request failed', e);
  } finally {
    authStorage.clearToken();
  }
}

async function doRefresh(): Promise<RestoredSession | null> {
  try {
    const res = await nativeFetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // send the httpOnly refresh cookie
      headers: { 'Content-Type': 'application/json' },
      // Piggyback the browser's timezone on the ~15-minute rotation. This is the
      // app's only heartbeat for a logged-in client, so it is the cheapest way to
      // keep `users.timezone` fresh — and the only trigger that catches a zone
      // changing MID-session (travel, an OS clock fix). The server treats it as
      // best-effort: a failed tz write never fails the rotation.
      // See utils/authSync.ts for the full freshness contract.
      body: JSON.stringify({ tz: getBrowserTimezone() }),
    });

    if (!res.ok) {
      // 401 here = no/expired/revoked refresh cookie (or reuse detected, which
      // revokes the whole family). 429 = refreshLimiter. Both surface as "you got
      // logged out", so distinguishing them matters.
      authError('refresh: FAILED', {
        status: res.status,
        retryAfter: res.headers.get('retry-after'),
      });
      return null;
    }

    const data = await res.json();
    const newToken: unknown = data?.token;
    const user: unknown = data?.user;
    if (typeof newToken === 'string' && newToken.length > 0 && isUserPayload(user)) {
      authLog('refresh: OK', { token: tokenPreview(newToken), userId: user.id });
      authStorage.setToken(newToken);
      onAccessTokenRefreshed?.(newToken);
      return { token: newToken, user };
    }
    authError('refresh: 200 but the payload lacks a token or a user');
    return null;
  } catch (e) {
    // Network error etc. — treat as a failed refresh.
    authError('refresh: network error', e);
    return null;
  }
}

/** The minimum a refresh payload's `user` must carry to be adopted as the signed-in user. */
function isUserPayload(value: unknown): value is User {
  return !!value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string';
}
