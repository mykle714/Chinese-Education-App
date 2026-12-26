import type { PoolClient } from 'pg';
import { dbManager } from '../dal/base/DatabaseManager.js';
import type { TransactionRunner } from '../types/dal.js';
import type { IFollowDAL } from '../dal/interfaces/IFollowDAL.js';
import type { IUserBlockDAL } from '../dal/interfaces/IUserBlockDAL.js';
import type { IUserDAL } from '../dal/interfaces/IUserDAL.js';
import type { ICategoryPromotionDAL } from '../dal/interfaces/ICategoryPromotionDAL.js';
import type { IUserLanguagesDAL } from '../dal/interfaces/IUserLanguagesDAL.js';
import { ValidationError, NotFoundError } from '../types/dal.js';
import { VELOCITY_WINDOW_DAYS } from '../types/velocity.js';
import { activeWorlds } from '../utils/masteryCompute.js';
import type {
  BlockedUserSummary,
  FollowLeaderboardEntry,
  FollowLeaderboardResponse,
  FollowUserSummary,
  NewFollowerCountResponse,
} from '../types/follows.js';
import { UUID_RE } from '../shared/uuid.js';

/** Search needs this many characters before it queries — one letter matches half the table. */
export const USER_SEARCH_MIN_CHARS = 2;
/** At most this many search results; the list is a picker, not a directory. */
export const USER_SEARCH_LIMIT = 20;

/**
 * Something shared between two people that a block must end — Study Challenge's in-flight
 * challenges, Sentence Tiles' open games. Called INSIDE the block's transaction with its
 * client, so there is no window where a game outlives the block.
 *
 * A one-method interface rather than the owning services, so the dependency points one way
 * and this file learns nothing about games beyond "there is something to end".
 */
export interface BlockSeveranceHook {
  endSharedStateForBlock(userA: string, userB: string, client: PoolClient): Promise<void>;
}

/**
 * Follow-graph policy (docs/FOLLOW_FEATURE.md).
 *
 * LAYER: service. Owns every rule about who may follow / block whom; writes no SQL and
 * touches no Express types (docs/BACKEND_LAYERING.md §2).
 *
 * The rules, in one place:
 *   • Following is ONE-WAY and INSTANT: no request, no approval (user, 2026-12-14).
 *   • A block is stored one-way but acts both ways. While either has blocked the other,
 *     neither may follow the other, neither appears in the other's search, and the
 *     profile read 404s. Only the blocker may lift it.
 *   • Blocking removes the pair's follows in BOTH directions and ends every shared game
 *     (BlockSeveranceHook), all in one transaction.
 *   • A blocked user is never told. Every "blocked by them" answer is the same NotFound a
 *     non-existent account gets.
 */
export class FollowsService {
  constructor(
    private followDAL: IFollowDAL,
    private blockDAL: IUserBlockDAL,
    private userDAL: IUserDAL,
    private categoryPromotionDAL: ICategoryPromotionDAL,
    private userLanguagesDAL: IUserLanguagesDAL,
    /** What a block must end besides the follows. Empty in tests. */
    private severanceHooks: BlockSeveranceHook[] = [],
    /** Injected (docs/BACKEND_LAYERING.md § 3); tests pass a fake. */
    private txRunner: TransactionRunner = dbManager
  ) {}

  // ── Reads ────────────────────────────────────────────────────────────────

  /** The accounts the viewer follows (the Following tile). */
  async listFollowing(userId: string): Promise<FollowUserSummary[]> {
    if (!userId) throw new ValidationError('User ID is required');
    return this.followDAL.listFollowing(userId);
  }

  /** The accounts that follow the viewer (the Followers tile). */
  async listFollowers(userId: string): Promise<FollowUserSummary[]> {
    if (!userId) throw new ValidationError('User ID is required');
    return this.followDAL.listFollowers(userId);
  }

  /**
   * The new-follower notification (docs/FOLLOW_FEATURE.md § "New-follower notifications"):
   * followers newer than `since`, an ISO time the client sent back from an earlier answer's
   * `latestFollowedAt`. Absent / empty = count every follower. A value that is not a date
   * is the client's bug, so it is refused rather than read as "never seen".
   */
  async countNewFollowers(userId: string, since: unknown): Promise<NewFollowerCountResponse> {
    if (!userId) throw new ValidationError('User ID is required');
    let sinceDate: Date | null = null;
    if (typeof since === 'string' && since !== '') {
      sinceDate = new Date(since);
      if (Number.isNaN(sinceDate.getTime())) throw new ValidationError('since must be an ISO timestamp');
    } else if (since !== undefined && since !== '') {
      throw new ValidationError('since must be an ISO timestamp');
    }
    return this.followDAL.countFollowersSince(userId, sinceDate);
  }

  /** The accounts the viewer has blocked (Settings → Blocked accounts). */
  async listBlocked(userId: string): Promise<BlockedUserSummary[]> {
    if (!userId) throw new ValidationError('User ID is required');
    return this.blockDAL.listBlocked(userId);
  }

  /**
   * Live prefix search over usernames and display names (the Search tile).
   *
   * The query is normalised the way a username is: trimmed, a leading "@" dropped,
   * lowercased. Fewer than USER_SEARCH_MIN_CHARS characters returns [] without querying,
   * so the client can call on every keystroke.
   */
  async searchUsers(userId: string, rawQuery: unknown): Promise<FollowUserSummary[]> {
    if (!userId) throw new ValidationError('User ID is required');
    if (typeof rawQuery !== 'string') return [];
    const query = rawQuery.trim().replace(/^@/, '').toLowerCase();
    if (query.length < USER_SEARCH_MIN_CHARS) return [];
    // A username is at most 20 characters; a display name can be longer, but a 64-char
    // prefix is already one person. Capping keeps a pasted essay out of the LIKE.
    return this.followDAL.searchUsers(userId, query.slice(0, 64), USER_SEARCH_LIMIT);
  }

  /**
   * The follow leaderboard: the viewer and everyone they FOLLOW, ranked by VELOCITY
   * (user, 2026-12-14 — "people I follow + me"; following someone puts them on your board
   * whether or not they follow back).
   *
   * THE SCOPING RULE — every person is scored in **their own** selected language,
   * not the viewer's. The alternative renders a Spanish-only learner as a permanent 0 on
   * a Chinese viewer's board. Velocity for one person = Σ band-steps in the window over
   * that person's OWN active bars (`activeWorlds` on their goal flags) in that language;
   * `netMinutes` is the same language's net wallet.
   *
   * Three batched reads, no per-person query — the whole board is O(1) round trips.
   */
  async getLeaderboard(userId: string): Promise<FollowLeaderboardResponse> {
    if (!userId) throw new ValidationError('User ID is required');

    const following = await this.followDAL.listFollowing(userId);
    const userIds = [userId, ...following.map((person) => person.userId)];

    const [profiles, buckets, netPointsByUser] = await Promise.all([
      this.userDAL.findScoringProfilesByIds(userIds),
      this.categoryPromotionDAL.getVelocityBuckets(userIds, VELOCITY_WINDOW_DAYS),
      this.userLanguagesDAL.getNetPointsForUsers(userIds),
    ]);

    // Index the flat bucket rows by user so each person's sum scans only their own.
    const bucketsByUser = new Map<string, typeof buckets>();
    for (const bucket of buckets) {
      const list = bucketsByUser.get(bucket.userId);
      if (list) list.push(bucket);
      else bucketsByUser.set(bucket.userId, [bucket]);
    }

    const entries: FollowLeaderboardEntry[] = profiles.map((profile) => {
      // A brand-new account may not have picked a language yet; 'zh' is the app's default.
      const language = profile.selectedLanguage || 'zh';
      const bars = new Set<string>(
        activeWorlds({ reading: profile.readingGoal, writing: profile.writingGoal })
      );
      const velocity = (bucketsByUser.get(profile.userId) ?? []).reduce(
        (sum, bucket) =>
          bucket.language === language && bars.has(bucket.world) ? sum + bucket.bandsClimbed : sum,
        0
      );
      return {
        userId: profile.userId,
        name: profile.name,
        username: profile.username,
        avatarIconId: profile.avatarIconId,
        language,
        velocity,
        netMinutes: netPointsByUser.get(profile.userId)?.get(language) ?? 0,
        rank: 0,
        isCurrentUser: profile.userId === userId,
      };
    });

    // Velocity first, net minutes as the tiebreaker, display name last so the order is
    // TOTAL and the list cannot shuffle between refreshes.
    entries.sort((a, b) => {
      if (b.velocity !== a.velocity) return b.velocity - a.velocity;
      if (b.netMinutes !== a.netMinutes) return b.netMinutes - a.netMinutes;
      return (a.name || a.username).localeCompare(b.name || b.username);
    });
    entries.forEach((entry, index) => { entry.rank = index + 1; });

    return { entries, windowDays: VELOCITY_WINDOW_DAYS };
  }

  // ── Writes ───────────────────────────────────────────────────────────────

  /**
   * Follow `targetUserId`. Idempotent — following someone you already follow succeeds.
   *
   * Refused while a block stands in EITHER direction. When the TARGET blocked the caller
   * the answer is the same NotFound an unknown id gets, so a block is never disclosed;
   * when the CALLER blocked the target, they are told, since it is their own setting.
   */
  async follow(userId: string, targetUserId: string): Promise<void> {
    const targetId = await this.requireOtherAccount(userId, targetUserId, 'You cannot follow yourself');
    if (await this.blockDAL.hasBlocked(userId, targetId)) {
      throw new ValidationError('You have blocked this account. Unblock it in Settings first.');
    }
    if (await this.blockDAL.isBlockedEitherWay(userId, targetId)) throw new NotFoundError('User not found');
    await this.followDAL.follow(userId, targetId);
  }

  /** Stop following `targetUserId`. Idempotent. Ends nothing else: games need no follow. */
  async unfollow(userId: string, targetUserId: string): Promise<void> {
    const targetId = this.requireUuid(targetUserId);
    await this.followDAL.unfollow(userId, targetId);
  }

  /**
   * Block `targetUserId`: write the block, drop the pair's follows in BOTH directions, and
   * end every shared game (Study Challenge, Sentence Tiles) — one transaction, block LAST,
   * so a failing hook leaves the pair exactly as they were and the tap is retryable.
   *
   * Blocking is never refused because of a game in flight: it is a safety action and must
   * succeed on the first tap. The accepted cost is a rage-quit — a losing player can block
   * to end the game — which resolves to no-contest / cancelled rather than a forfeit.
   */
  async block(userId: string, targetUserId: string): Promise<void> {
    const targetId = await this.requireOtherAccount(userId, targetUserId, 'You cannot block yourself');
    await this.txRunner.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      for (const hook of this.severanceHooks) {
        await hook.endSharedStateForBlock(userId, targetId, client);
      }
      await this.followDAL.deleteBetween(userId, targetId, client);
      await this.blockDAL.block(userId, targetId, client);
    });
  }

  /** Lift the caller's own block. Follows removed by the block are NOT restored. */
  async unblock(userId: string, targetUserId: string): Promise<void> {
    const targetId = this.requireUuid(targetUserId);
    await this.blockDAL.unblock(userId, targetId);
  }

  // ── Internals ────────────────────────────────────────────────────────────

  private requireUuid(targetUserId: unknown): string {
    if (typeof targetUserId !== 'string' || !UUID_RE.test(targetUserId.trim())) {
      throw new ValidationError('Invalid user ID');
    }
    return targetUserId.trim().toLowerCase();
  }

  /** A valid, existing account that is not the caller. */
  private async requireOtherAccount(userId: string, targetUserId: unknown, selfMessage: string): Promise<string> {
    if (!userId) throw new ValidationError('User ID is required');
    const targetId = this.requireUuid(targetUserId);
    if (targetId === userId.toLowerCase()) throw new ValidationError(selfMessage);
    const target = await this.userDAL.findById(targetId);
    // A guest is invisible to other users (docs/GUEST_MODE.md): it cannot be followed or
    // blocked, and the answer is the same NotFound an unknown id gets.
    if (!target || target.isGuest) throw new NotFoundError('User not found');
    return targetId;
  }
}
