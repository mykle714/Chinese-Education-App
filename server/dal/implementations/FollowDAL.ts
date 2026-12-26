import type { PoolClient } from 'pg';
import type { IFollowDAL } from '../interfaces/IFollowDAL.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type { FollowUserSummary } from '../../types/follows.js';
import { ValidationError } from '../../types/dal.js';

/**
 * The public identity columns of `u` plus both relationship directions relative to the
 * viewer ($1). Shared by every list so the three lists cannot drift in shape.
 */
const SUMMARY_COLUMNS = `
  u.id               AS "userId",
  u.name             AS name,
  u.username         AS username,
  u."avatarIconId"   AS "avatarIconId",
  EXISTS (SELECT 1 FROM follows vf WHERE vf."followerId" = $1 AND vf."followeeId" = u.id) AS "viewerFollows",
  EXISTS (SELECT 1 FROM follows fv WHERE fv."followerId" = u.id AND fv."followeeId" = $1) AS "followsViewer"`;

/** Escape LIKE's metacharacters so a typed "_" (legal in usernames) matches only "_". */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

/**
 * Persists the follow graph (`follows`, migration 219).
 *
 * LAYER: DAL. SQL only, no policy (docs/BACKEND_LAYERING.md). Every method takes an optional
 * PoolClient so FollowsService.block can enlist the follow deletes in its transaction.
 *
 * See docs/FOLLOW_FEATURE.md § "Data model".
 */
export class FollowDAL implements IFollowDAL {
  /** Injected so a test can substitute a manager; defaults to the process singleton. */
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  /** Run `fn` on the caller's client when given one, otherwise on a pooled connection. */
  private async run<T>(
    client: PoolClient | undefined,
    fn: (c: PoolClient) => Promise<any>
  ): Promise<{ rows: T[]; rowCount: number }> {
    if (client) {
      const r = await fn(client);
      return { rows: r.rows || [], rowCount: r.rowCount || 0 };
    }
    const r = await this.dbManager.executeQuery<T>(fn);
    return { rows: r.recordset, rowCount: r.rowsAffected };
  }

  private requireId(value: string | undefined | null, label: string): string {
    if (!value || typeof value !== 'string') throw new ValidationError(`${label} is required`);
    return value;
  }

  async follow(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(followerId, 'followerId');
    this.requireId(followeeId, 'followeeId');
    // The CHECK would reject this too; failing here names the caller's bug.
    if (followerId === followeeId) throw new ValidationError('Cannot follow yourself');
    // ON CONFLICT DO NOTHING: a double-tap is a no-op, not a 409.
    const { rowCount } = await this.run(client, (c) =>
      c.query(
        `INSERT INTO follows ("followerId", "followeeId") VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [followerId, followeeId]
      )
    );
    return rowCount > 0;
  }

  async unfollow(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(followerId, 'followerId');
    this.requireId(followeeId, 'followeeId');
    const { rowCount } = await this.run(client, (c) =>
      c.query(`DELETE FROM follows WHERE "followerId" = $1 AND "followeeId" = $2`, [followerId, followeeId])
    );
    return rowCount > 0;
  }

  async deleteBetween(userA: string, userB: string, client?: PoolClient): Promise<number> {
    this.requireId(userA, 'userA');
    this.requireId(userB, 'userB');
    const { rowCount } = await this.run(client, (c) =>
      c.query(
        `DELETE FROM follows
          WHERE ("followerId" = $1 AND "followeeId" = $2)
             OR ("followerId" = $2 AND "followeeId" = $1)`,
        [userA, userB]
      )
    );
    return rowCount;
  }

  async isFollowing(followerId: string, followeeId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(followerId, 'followerId');
    this.requireId(followeeId, 'followeeId');
    const { rows } = await this.run<{ exists: boolean }>(client, (c) =>
      c.query(
        `SELECT EXISTS (SELECT 1 FROM follows WHERE "followerId" = $1 AND "followeeId" = $2) AS exists`,
        [followerId, followeeId]
      )
    );
    return rows[0]?.exists === true;
  }

  async listFollowing(userId: string, client?: PoolClient): Promise<FollowUserSummary[]> {
    this.requireId(userId, 'userId');
    const { rows } = await this.run<FollowUserSummary>(client, (c) =>
      c.query(
        `SELECT ${SUMMARY_COLUMNS}
           FROM follows f
           JOIN users u ON u.id = f."followeeId"
          WHERE f."followerId" = $1
          ORDER BY f."createdAt" DESC`,
        [userId]
      )
    );
    return rows;
  }

  async listFollowers(userId: string, client?: PoolClient): Promise<FollowUserSummary[]> {
    this.requireId(userId, 'userId');
    const { rows } = await this.run<FollowUserSummary>(client, (c) =>
      c.query(
        `SELECT ${SUMMARY_COLUMNS}
           FROM follows f
           JOIN users u ON u.id = f."followerId"
          WHERE f."followeeId" = $1
            -- A guest may follow people, but is never shown to them (docs/GUEST_MODE.md).
            AND u."claimedAt" IS NOT NULL
          ORDER BY f."createdAt" DESC`,
        [userId]
      )
    );
    return rows;
  }

  async countFollowersSince(userId: string, since: Date | null, client?: PoolClient): Promise<{ count: number; latestFollowedAt: string | null }> {
    this.requireId(userId, 'userId');
    const { rows } = await this.run<{ count: number; latestFollowedAt: Date | null }>(client, (c) =>
      c.query(
        // Truncated to ms because `since` is a JS Date's precision: compared in microseconds,
        // the very follow the mark was taken from would count as newer than its own mark.
        `SELECT COUNT(*) FILTER (WHERE $2::timestamptz IS NULL
                                    OR date_trunc('milliseconds', f."createdAt") > $2)::int AS count,
                MAX(f."createdAt") AS "latestFollowedAt"
           FROM follows f
           JOIN users u ON u.id = f."followerId"
          WHERE f."followeeId" = $1
            -- The same people listFollowers shows: never a guest (docs/GUEST_MODE.md).
            AND u."claimedAt" IS NOT NULL`,
        [userId, since]
      )
    );
    const row = rows[0];
    return {
      count: row?.count ?? 0,
      latestFollowedAt: row?.latestFollowedAt ? new Date(row.latestFollowedAt).toISOString() : null,
    };
  }

  async searchUsers(viewerId: string, prefix: string, limit: number, client?: PoolClient): Promise<FollowUserSummary[]> {
    this.requireId(viewerId, 'viewerId');
    if (!prefix) return [];
    const pattern = `${escapeLike(prefix)}%`;
    // Username matches rank above display-name matches, an exact username first of all, so
    // typing someone's full handle always puts them on top. The final `username` sort makes
    // the order total (usernames are unique), so results don't shuffle between keystrokes.
    // ⚠️ Neither LIKE can use an index (uq_users_username is a default-collation btree, not
    // text_pattern_ops), so this is a sequential scan of `users` — fine at today's size;
    // revisit with a `text_pattern_ops` / trigram index if the user base grows.
    const { rows } = await this.run<FollowUserSummary>(client, (c) =>
      c.query(
        `SELECT ${SUMMARY_COLUMNS}
           FROM users u
          WHERE u.id <> $1
            -- Guests are never found (docs/GUEST_MODE.md).
            AND u."claimedAt" IS NOT NULL
            AND (u.username LIKE $2 ESCAPE '\\' OR lower(u.name) LIKE $2 ESCAPE '\\')
            AND NOT EXISTS (
                  SELECT 1 FROM user_blocks b
                   WHERE (b."blockerId" = $1 AND b."blockedId" = u.id)
                      OR (b."blockerId" = u.id AND b."blockedId" = $1))
          ORDER BY (u.username = $3) DESC,
                   (u.username LIKE $2 ESCAPE '\\') DESC,
                   u.username
          LIMIT $4`,
        [viewerId, pattern, prefix, limit]
      )
    );
    return rows;
  }
}
