/**
 * follows.ts — the client's typed calls against /api/follows/* and /api/blocks/*
 * (migration 219, the follow system).
 *
 * Mirrors server/types/follows.ts; keep the two in step. See docs/FOLLOW_FEATURE.md.
 *
 * Per docs/FRONTEND_LAYERING.md §3.2 none of these take a `token`: they go through
 * src/api/http.ts, which resolves the Authorization header at call time.
 */
import { apiGet, apiPut, apiDelete, withFallback } from './http';

/** Another account's public identity. Never the email (docs/LOGIN_REWORK.md Q20). */
export interface PublicUserIdentity {
    userId: string;
    name: string | null;
    /** The public handle (migration 188) — unique, and what search matches. */
    username: string;
    avatarIconId: string | null;
}

/** A person on a Following / Followers / search list, with both follow directions. */
export interface FollowUserSummary extends PublicUserIdentity {
    /** The viewer follows this person. */
    viewerFollows: boolean;
    /** This person follows the viewer. */
    followsViewer: boolean;
}

/** One account the viewer has blocked (Settings → Blocked accounts). */
export interface BlockedUserSummary extends PublicUserIdentity {
    blockedAt: string;
}

/**
 * One row of the follow leaderboard — mirrors server/types/follows.ts.
 *
 * Both numbers are scoped to `language`, which is the ROW'S OWN person's selected
 * language, not the viewer's (see the server type for why).
 */
export interface FollowLeaderboardEntry extends PublicUserIdentity {
    language: string;
    /** utcm band-steps climbed in the last `windowDays` days. The ranked metric. */
    velocity: number;
    /** Net minute-point wallet in `language`. */
    netMinutes: number;
    rank: number;
    isCurrentUser: boolean;
}

export interface FollowLeaderboardResponse {
    entries: FollowLeaderboardEntry[];
    windowDays: number;
}

/** The viewer + everyone they follow, ranked by 7-day velocity. Powers the Follow tab's board. */
export function fetchFollowLeaderboard(): Promise<FollowLeaderboardResponse> {
    return withFallback(apiGet<FollowLeaderboardResponse>('/api/follows/leaderboard'), 'Could not load the leaderboard');
}

/** The accounts the viewer follows, most recent first (the Following tile; Sentence Tiles' picker). */
export function fetchFollowing(): Promise<FollowUserSummary[]> {
    return withFallback(apiGet<FollowUserSummary[]>('/api/follows/following'), 'Could not load who you follow');
}

/** The accounts that follow the viewer, most recent first (the Followers tile). */
export function fetchFollowers(): Promise<FollowUserSummary[]> {
    return withFallback(apiGet<FollowUserSummary[]>('/api/follows/followers'), 'Could not load your followers');
}

/** Mirrors server/types/follows.ts → NewFollowerCountResponse. */
export interface NewFollowerCountResponse {
    count: number;
    /** ISO time of the newest follow (a SERVER time), or null with no followers. */
    latestFollowedAt: string | null;
}

/**
 * Followers newer than `since` (every follower without it) + the newest follow's time —
 * the new-follower notification (src/hooks/useNewFollowerCount.ts).
 */
export function fetchNewFollowerCount(since: string | null): Promise<NewFollowerCountResponse> {
    return withFallback(
        apiGet<NewFollowerCountResponse>('/api/follows/followers/new-count', { params: since ? { since } : {} }),
        'Could not load new followers'
    );
}

/**
 * Live prefix search over usernames and display names (the Search tile). The server
 * ignores a query under two characters (returns []), so this is safe to call per keystroke;
 * pass `signal` to cancel a stale one.
 */
export function searchUsers(query: string, signal?: AbortSignal): Promise<FollowUserSummary[]> {
    return withFallback(
        apiGet<FollowUserSummary[]>('/api/follows/search', { params: { q: query }, signal }),
        'Search failed'
    );
}

/** Follow an account. Idempotent. */
export function followUser(userId: string): Promise<void> {
    return withFallback(apiPut<void>(`/api/follows/${encodeURIComponent(userId)}`), 'Could not follow this account');
}

/** Stop following an account. Idempotent. */
export function unfollowUser(userId: string): Promise<void> {
    return withFallback(apiDelete<void>(`/api/follows/${encodeURIComponent(userId)}`), 'Could not unfollow this account');
}

/** The viewer's block list (Settings → Blocked accounts). */
export function fetchBlocked(): Promise<BlockedUserSummary[]> {
    return withFallback(apiGet<BlockedUserSummary[]>('/api/blocks'), 'Could not load your blocked accounts');
}

/**
 * Block an account: removes follows both ways, ends any shared games, and hides each of
 * you from the other. Idempotent.
 */
export function blockUser(userId: string): Promise<void> {
    return withFallback(apiPut<void>(`/api/blocks/${encodeURIComponent(userId)}`), 'Could not block this account');
}

/** Lift a block. Follows it removed are not restored. Idempotent. */
export function unblockUser(userId: string): Promise<void> {
    return withFallback(apiDelete<void>(`/api/blocks/${encodeURIComponent(userId)}`), 'Could not unblock this account');
}
