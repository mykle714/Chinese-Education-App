import type { PoolClient } from 'pg';
import type { FollowUserSummary } from '../../types/follows.js';

/**
 * Data-access contract for `follows` (migration 219) — the one-way follow graph.
 *
 * A row (followerId → followeeId) exists exactly while the follower follows the followee.
 * VIEWER-RELATIVE READS: the list methods take the viewer's id and return the OTHER user,
 * with both relationship directions filled in (`viewerFollows`, `followsViewer`).
 *
 * NO POLICY HERE. Whether a follow is allowed (blocks, self, the target existing) is
 * FollowsService's business; the DAL only refuses input that would corrupt a row.
 *
 * See docs/FOLLOW_FEATURE.md.
 */
export interface IFollowDAL {
  /** Insert follower → followee. Idempotent: returns false when the row already existed. */
  follow(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean>;

  /** Delete follower → followee. Returns true if a row went away. */
  unfollow(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean>;

  /** Delete the follows between two users in BOTH directions — the block's first effect. */
  deleteBetween(userA: string, userB: string, client?: PoolClient): Promise<number>;

  /** Whether follower → followee exists. */
  isFollowing(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean>;

  /** The accounts `userId` follows, most recently followed first. */
  listFollowing(userId: string, client?: PoolClient): Promise<FollowUserSummary[]>;

  /** The accounts that follow `userId`, most recent follower first. */
  listFollowers(userId: string, client?: PoolClient): Promise<FollowUserSummary[]>;

  /**
   * The new-follower notification's numbers: how many follows of `userId` are newer than
   * `since` (every follow when `since` is null), and the newest follow's time. Counts the
   * same people `listFollowers` shows (no guests). Served by `follows_followee_idx`.
   */
  countFollowersSince(userId: string, since: Date | null, client?: PoolClient): Promise<{ count: number; latestFollowedAt: string | null }>;

  /**
   * Accounts whose username — or display name, case-insensitively — STARTS WITH `prefix`,
   * for the Search tile. Excludes the viewer and every account blocked in EITHER direction
   * (the block hides each from the other's search). `prefix` arrives already normalised
   * (lowercase, no "@"); LIKE wildcards in it are matched literally.
   */
  searchUsers(viewerId: string, prefix: string, limit: number, client?: PoolClient): Promise<FollowUserSummary[]>;
}
