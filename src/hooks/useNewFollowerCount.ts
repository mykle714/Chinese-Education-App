import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "../AuthContext";
import { fetchNewFollowerCount } from "../api/follows";

/**
 * useNewFollowerCount — the "someone followed you" notification count
 * (docs/FOLLOW_FEATURE.md § "New-follower notifications").
 *
 * The count is the viewer's followers whose follow is NEWER than this device's SEEN mark.
 * LEAVING the Follow tab's Followers sub-tab (FollowListsBody) calls `markSeen`, which
 * clears it everywhere it is shown: the Followers sub-tab, the Follows tile, the
 * AccountSheet's Follow tab and the Deck Tower avatar. What it marks is the newest follow
 * as of ARRIVAL (`readFollowersMark`), so a follow that lands mid-visit stays counted.
 *
 * ── SEEN IS PER DEVICE (user, 2026-12-22) ──
 * The mark lives in localStorage, keyed by user id — no schema change, so clearing on the
 * phone does not clear desktop. The stored value is the server's `latestFollowedAt`, never
 * `Date.now()`, so a device clock that runs fast or slow cannot hide or repeat a follow.
 * A device with NO mark yet adopts the newest follow as seen on its first read (count 0):
 * otherwise every follower you already have would arrive as "new" on a new device.
 *
 * ── ONE STORE, MANY READERS ──
 * The avatar (td) and the AccountSheet (portaled over td) are separate trees, so the state
 * is a module-level store read through useSyncExternalStore: one fetch serves every reader,
 * and `markSeen` in the sheet zeroes the avatar's badge in the same frame. It re-reads on
 * mount of a reader and when the window regains focus.
 *
 * Keyed on `user?.id`, never on `token` (CLAUDE.md § "Never reload/reset a page on a silent
 * token refresh").
 *
 * Layer: shared hook (src/hooks) — read by features/deckTower and features/follows, so it
 * cannot live inside either feature.
 */

interface Snapshot {
    userId: string | null;
    count: number;
}

let snapshot: Snapshot = { userId: null, count: 0 };
const listeners = new Set<() => void>();
/** The in-flight read per user, so many readers mounting at once cost one request. */
let inflight: { userId: string; since: string | null; promise: Promise<void> } | null = null;

function emit(next: Snapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

const seenKey = (userId: string) => `follows.followersSeenAt.${userId}`;

function readSeen(userId: string): string | null {
    try { return localStorage.getItem(seenKey(userId)); } catch { return null; }
}

function writeSeen(userId: string, latestFollowedAt: string | null) {
    try {
        // No followers yet: store the epoch, so the device counts as "has a mark" and the
        // first follower ever is counted as new rather than adopted as seen.
        localStorage.setItem(seenKey(userId), latestFollowedAt ?? new Date(0).toISOString());
    } catch {
        // Storage refused (private mode, quota): the count just re-reads as unseen.
    }
}

/** Re-read the count for `userId`. Never throws: a failed read leaves the last count. */
function refresh(userId: string): Promise<void> {
    const since = readSeen(userId);
    // Shared only while the seen mark is the same: a read begun before `markSeen` moved the
    // mark would answer with the old count.
    if (inflight?.userId === userId && inflight.since === since) return inflight.promise;
    const promise = fetchNewFollowerCount(since)
        .then(({ count, latestFollowedAt }) => {
            // The mark moved while this was in flight: its count is out of date.
            if (readSeen(userId) !== since) return;
            if (since === null) {
                // First read on this device: adopt everything as seen (see header).
                writeSeen(userId, latestFollowedAt);
                emit({ userId, count: 0 });
            } else {
                emit({ userId, count });
            }
        })
        .catch(() => { /* keep the last count; the next focus retries */ })
        .finally(() => { if (inflight?.promise === promise) inflight = null; });
    inflight = { userId, since, promise };
    return promise;
}

/** The newest follow at the start of a visit to the Followers list; null = the read failed. */
export type FollowersMark = { latestFollowedAt: string | null } | null;

/** Read the mark a visit will leave behind. Call on ARRIVAL; never rejects. */
export function readFollowersMark(): Promise<FollowersMark> {
    return fetchNewFollowerCount(null)
        .then(({ latestFollowedAt }) => ({ latestFollowedAt }))
        .catch(() => null);
}

/**
 * Mark every follower up to `pendingMark` as seen on this device and clear the count, then
 * re-read it for any follow that landed during the visit. Takes the promise, so leaving
 * before the arrival read has answered still clears once it does. A failed read changes
 * nothing: the count stays until a visit that could learn the server's "now".
 */
async function markSeen(userId: string, pendingMark: Promise<FollowersMark>): Promise<void> {
    const mark = await pendingMark;
    if (!mark) return;
    writeSeen(userId, mark.latestFollowedAt);
    // Guard against a different account having signed in while the read was pending.
    if (snapshot.userId === userId) emit({ userId, count: 0 });
    await refresh(userId);
}

export function useNewFollowerCount(): { count: number; markSeen: (pendingMark: Promise<FollowersMark>) => void } {
    const { user } = useAuth();
    const userId = user?.id ?? null;
    // A guest is never shown to anyone, so nobody can follow them (docs/GUEST_MODE.md).
    const enabled = Boolean(userId) && !user?.isGuest;

    useEffect(() => {
        if (!enabled || !userId) return;
        void refresh(userId);
        const onFocus = () => { void refresh(userId); };
        window.addEventListener("focus", onFocus);
        return () => window.removeEventListener("focus", onFocus);
    }, [enabled, userId]);

    const current = useSyncExternalStore(subscribe, () => snapshot);
    const count = enabled && current.userId === userId ? current.count : 0;
    const markSeenForUser = useCallback((pendingMark: Promise<FollowersMark>) => {
        if (enabled && userId) void markSeen(userId, pendingMark);
    }, [enabled, userId]);
    return { count, markSeen: markSeenForUser };
}
