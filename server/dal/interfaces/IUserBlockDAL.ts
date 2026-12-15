import type { PoolClient } from 'pg';
import type { BlockedUserSummary } from '../../types/follows.js';

/**
 * Data-access contract for `user_blocks` (migration 219).
 *
 * Stored one-way (blocker → blocked, so only the blocker can lift it); read symmetrically
 * through `isBlockedEitherWay`, which is how every consumer — follows, search, profile
 * reads, Sentence Tiles, Study Challenge — asks "may these two interact".
 *
 * NO POLICY HERE: what a block also does (drop follows, end games) is FollowsService's.
 * See docs/FOLLOW_FEATURE.md § "Blocking".
 */
export interface IUserBlockDAL {
  /** Insert blocker → blocked. Idempotent: returns false when the block already existed. */
  block(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean>;

  /** Delete blocker → blocked. Returns true if a row went away. */
  unblock(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean>;

  /** True when `blockerId` has blocked `blockedId` (one direction only). */
  hasBlocked(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean>;

  /** True when either user has blocked the other. */
  isBlockedEitherWay(userA: string, userB: string, client?: PoolClient): Promise<boolean>;

  /** The accounts `blockerId` has blocked, most recent first. */
  listBlocked(blockerId: string, client?: PoolClient): Promise<BlockedUserSummary[]>;
}
