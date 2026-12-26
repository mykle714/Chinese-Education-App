/**
 * Wire + row types for the follow graph (`follows` + `user_blocks`, migration 219).
 *
 * See docs/FOLLOW_FEATURE.md (FRIENDS_FEATURE.md until 2026-12-14). Depended on by:
 *   server/dal/interfaces/IFollowDAL.ts, server/dal/interfaces/IUserBlockDAL.ts
 *   server/dal/implementations/FollowDAL.ts, server/dal/implementations/UserBlockDAL.ts
 *   server/services/FollowsService.ts
 *   server/controllers/FollowsController.ts
 *   src/api/follows.ts (client mirror — keep the two in step)
 */

/** Another account's public identity. Never the email (docs/LOGIN_REWORK.md Q20). */
export interface PublicUserIdentity {
  userId: string;
  name: string | null;
  /** The public handle (migration 188) — unique, and what search matches. */
  username: string;
  avatarIconId: string | null;
}

/**
 * One person on a Following / Followers / search list, from the viewer's point of view.
 * Both directions are always filled, so every list can draw "Follow back" / "Following"
 * without a second read.
 */
export interface FollowUserSummary extends PublicUserIdentity {
  /** The viewer follows this person. */
  viewerFollows: boolean;
  /** This person follows the viewer. */
  followsViewer: boolean;
}

/**
 * GET /api/follows/followers/new-count — the "someone followed you" notification
 * (docs/FOLLOW_FEATURE.md § "New-follower notifications"). The SEEN time lives on the
 * device (client localStorage), so the server only counts against the `since` it is given.
 */
export interface NewFollowerCountResponse {
  /** Followers whose follow is newer than `since` (all followers when `since` is absent). */
  count: number;
  /**
   * ISO time of the viewer's newest follow, or null with no followers. The client stores
   * THIS as its seen mark — a server time, so the device's clock never skews the count.
   */
  latestFollowedAt: string | null;
}

/** One account the viewer has blocked (Settings → Blocked accounts). */
export interface BlockedUserSummary extends PublicUserIdentity {
  /** ISO timestamp of the block. */
  blockedAt: string;
}

/**
 * One row of the follow leaderboard — the viewer or someone they FOLLOW, ranked by VELOCITY.
 *
 * Velocity here is the same number the Account page shows (utcm band-steps climbed
 * in the last 7 days, counting only the bars that account pursues — see
 * server/types/velocity.ts), scored in **that person's own selected language**, not
 * the viewer's. A Spanish learner is therefore never shown as a zero on a Chinese
 * viewer's board; `language` says which track the two numbers describe.
 *
 * `netMinutes` is that same language's NET wallet
 * (`user_languages.totalMinutePoints`) — penalty-debited and floored at 0,
 * NOT the monotonic `lifetimeMinutesEarned`.
 */
export interface FollowLeaderboardEntry extends PublicUserIdentity {
  /** The person's selected language — the scope of BOTH numbers below. */
  language: string;
  /** Band-steps climbed in `language` over the velocity window. */
  velocity: number;
  /** Net minute-point wallet for `language`. */
  netMinutes: number;
  /** 1-based position after sorting; the sort is total, so no two rows share one. */
  rank: number;
  /** True on the viewer's own row. */
  isCurrentUser: boolean;
}

/** GET /api/follows/leaderboard. `windowDays` labels the velocity window client-side. */
export interface FollowLeaderboardResponse {
  entries: FollowLeaderboardEntry[];
  windowDays: number;
}
