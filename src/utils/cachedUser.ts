/**
 * cachedUser — the device's copy of the last signed-in user, so a cold start can render the
 * app at once instead of waiting on the silent refresh (optimistic auth).
 *
 * Why: the access token lives in memory only (utils/authStorage.ts), so every cold start must
 * ask the server who the learner is (POST /api/auth/refresh) before anything signed-in can
 * render. That round trip sat on the launch screen's critical path. With this copy,
 * AuthContext adopts the cached user at once and runs the refresh in the BACKGROUND:
 *   - refresh succeeds → the fresh profile replaces the cached one (and is re-cached);
 *   - refresh fails    → the cache is cleared and the learner is sent to /login.
 *
 * Not a credential: it carries no token, and every data request still needs the session
 * (the httpOnly cookies, or the token the refresh mints). A request made before the restore
 * lands 401s and the fetch interceptor waits on the same shared rotation and retries.
 *
 * Cleared on every path that ends a session: logout, account deletion, an interceptor-ended
 * session, a failed restore (AuthContext).
 *
 * Referenced by: docs/LAUNCH_SCREEN.md § "Auth on a cold start"; src/AuthContext.tsx.
 */
import type { User } from '../types';

const CACHED_USER_KEY = 'auth.cachedUser';
/** Bump when the stored shape changes; an entry of another version is ignored. */
const CACHED_USER_VERSION = 1;

interface CachedUserEntry {
    v: number;
    user: User;
}

/** The cached user, or null when none is stored (or the entry is unreadable / of another version). */
export function readCachedUser(): User | null {
    try {
        const raw = localStorage.getItem(CACHED_USER_KEY);
        if (!raw) return null;
        const entry = JSON.parse(raw) as Partial<CachedUserEntry> | null;
        if (entry?.v !== CACHED_USER_VERSION) return null;
        const user = entry.user;
        if (!user || typeof user !== 'object' || typeof user.id !== 'string') return null;
        return user;
    } catch {
        // Storage unavailable or a corrupt entry: behave as if nothing is cached.
        return null;
    }
}

/** Store the signed-in user (called whenever AuthContext's `user` changes to a non-null value). */
export function writeCachedUser(user: User): void {
    try {
        const entry: CachedUserEntry = { v: CACHED_USER_VERSION, user };
        localStorage.setItem(CACHED_USER_KEY, JSON.stringify(entry));
    } catch {
        // Storage full / unavailable: the next cold start simply waits on the refresh.
    }
}

/** Forget the cached user (every session-ending path). */
export function clearCachedUser(): void {
    try {
        localStorage.removeItem(CACHED_USER_KEY);
    } catch {
        // Nothing persisted to clear.
    }
}
