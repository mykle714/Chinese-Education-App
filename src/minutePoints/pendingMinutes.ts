/**
 * The unsent-minutes queue — minutes this device EARNED and counted on screen, but whose
 * `POST /api/users/minutePoints/increment` failed (backend restarting, signal dropped,
 * a 401 mid-refresh, the 59 s cooldown). Documented in docs/MINUTE_POINTS_SYSTEM.md
 * § Client → "Unsent-minutes retry queue".
 *
 * WHY IT EXISTS. The minute clock (useMinutePoints.ts → `useMinutePointsClock`) counts a
 * minute locally the instant it lands and THEN tells the server. Before this queue a failed
 * request was dropped (`.catch(() => {})`), while the loader's `Math.max(local, server)` kept
 * the local count for the rest of the day — so the fire badge showed e.g. 13 while the
 * server (and everything read from it: BankBanner, leaderboard, arena, streak) had 11.
 *
 * SHAPE. One localStorage array per (user, language) of ISO timestamps, one per minute,
 * oldest first. The timestamp is when the minute was EARNED and is sent with the retry,
 * so the server files it on the streak day it was earned on (the server clamps any
 * timestamp more than 30 min from its own clock to "now" — `clampToServerNow` in
 * server/services/UserMinutePointsService.ts — which is still the same streak day,
 * because entries from an earlier streak day are discarded, see `pruneStaleMinutes`).
 *
 * CLAIM, THEN SEND. A drain removes its entry from storage BEFORE the request and puts it
 * back on failure, so two tabs draining the same queue cannot both send the same minute.
 *
 * LAYER: client state (minute-points feature) — localStorage only, no server calls.
 */
import { isSameStreakDay } from './streakDay';

const PENDING_KEY_PREFIX = 'minutePointsPending_';

/**
 * Upper bound on queued minutes. A real outage on one device for a whole study day is
 * well under this; the cap only stops a permanently failing client growing storage forever.
 */
const MAX_PENDING_MINUTES = 240;

const pendingKey = (userId: string, language: string): string =>
    `${PENDING_KEY_PREFIX}${userId}_${language}`;

/** The queue, oldest first. Malformed storage reads as empty. */
export function loadPendingMinutes(userId: string, language: string): string[] {
    try {
        const raw = localStorage.getItem(pendingKey(userId, language));
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
    } catch {
        return [];
    }
}

function savePendingMinutes(userId: string, language: string, minutes: string[]): void {
    try {
        if (minutes.length === 0) localStorage.removeItem(pendingKey(userId, language));
        else localStorage.setItem(pendingKey(userId, language), JSON.stringify(minutes));
    } catch (error) {
        console.error('Error saving pending minute points:', error);
    }
}

/** Queue one minute earned at `earnedAt` (ISO). Oldest entries fall off past the cap. */
export function enqueuePendingMinute(userId: string, language: string, earnedAt: string): void {
    const queue = loadPendingMinutes(userId, language);
    queue.push(earnedAt);
    savePendingMinutes(userId, language, queue.slice(-MAX_PENDING_MINUTES));
}

/**
 * Drop entries earned on an earlier 4 AM-bounded streak day. They cannot be filed where
 * they belong any more (past the server's 30-min skew window they would be clamped onto
 * TODAY), and the loader already stopped showing them once the day rolled over.
 */
export function pruneStaleMinutes(userId: string, language: string, now: Date = new Date()): string[] {
    const queue = loadPendingMinutes(userId, language);
    const fresh = queue.filter((earnedAt) => isSameStreakDay(earnedAt, now));
    if (fresh.length !== queue.length) savePendingMinutes(userId, language, fresh);
    return fresh;
}

/**
 * Take the oldest entry OUT of the queue for sending (the claim). Returns null when empty.
 * The caller must `restorePendingMinute` it if the send fails.
 */
export function claimOldestPendingMinute(userId: string, language: string): string | null {
    const queue = loadPendingMinutes(userId, language);
    const oldest = queue.shift();
    if (oldest === undefined) return null;
    savePendingMinutes(userId, language, queue);
    return oldest;
}

/** Put a claimed entry back at the FRONT after a failed send, so order is kept. */
export function restorePendingMinute(userId: string, language: string, earnedAt: string): void {
    const queue = loadPendingMinutes(userId, language);
    queue.unshift(earnedAt);
    savePendingMinutes(userId, language, queue.slice(0, MAX_PENDING_MINUTES));
}
