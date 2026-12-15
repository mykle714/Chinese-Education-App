import type { PoolClient } from 'pg';
import type { IUserBlockDAL } from '../interfaces/IUserBlockDAL.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type { BlockedUserSummary } from '../../types/follows.js';
import { ValidationError } from '../../types/dal.js';

/**
 * Persists blocks (`user_blocks`, migration 219).
 *
 * LAYER: DAL. SQL only (docs/BACKEND_LAYERING.md). Optional PoolClient on every method so
 * FollowsService.block can write the block inside the same transaction that drops the
 * pair's follows and ends their games. See docs/FOLLOW_FEATURE.md § "Blocking".
 */
export class UserBlockDAL implements IUserBlockDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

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

  async block(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(blockerId, 'blockerId');
    this.requireId(blockedId, 'blockedId');
    if (blockerId === blockedId) throw new ValidationError('Cannot block yourself');
    const { rowCount } = await this.run(client, (c) =>
      c.query(
        `INSERT INTO user_blocks ("blockerId", "blockedId") VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [blockerId, blockedId]
      )
    );
    return rowCount > 0;
  }

  async unblock(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(blockerId, 'blockerId');
    this.requireId(blockedId, 'blockedId');
    const { rowCount } = await this.run(client, (c) =>
      c.query(`DELETE FROM user_blocks WHERE "blockerId" = $1 AND "blockedId" = $2`, [blockerId, blockedId])
    );
    return rowCount > 0;
  }

  async hasBlocked(blockerId: string, blockedId: string, client?: PoolClient): Promise<boolean> {
    this.requireId(blockerId, 'blockerId');
    this.requireId(blockedId, 'blockedId');
    const { rows } = await this.run<{ exists: boolean }>(client, (c) =>
      c.query(
        `SELECT EXISTS (SELECT 1 FROM user_blocks WHERE "blockerId" = $1 AND "blockedId" = $2) AS exists`,
        [blockerId, blockedId]
      )
    );
    return rows[0]?.exists === true;
  }

  async isBlockedEitherWay(userA: string, userB: string, client?: PoolClient): Promise<boolean> {
    this.requireId(userA, 'userA');
    this.requireId(userB, 'userB');
    const { rows } = await this.run<{ exists: boolean }>(client, (c) =>
      c.query(
        `SELECT EXISTS (
           SELECT 1 FROM user_blocks
            WHERE ("blockerId" = $1 AND "blockedId" = $2)
               OR ("blockerId" = $2 AND "blockedId" = $1)
         ) AS exists`,
        [userA, userB]
      )
    );
    return rows[0]?.exists === true;
  }

  async listBlocked(blockerId: string, client?: PoolClient): Promise<BlockedUserSummary[]> {
    this.requireId(blockerId, 'blockerId');
    const { rows } = await this.run<BlockedUserSummary>(client, (c) =>
      c.query(
        `SELECT u.id             AS "userId",
                u.name           AS name,
                u.username       AS username,
                u."avatarIconId" AS "avatarIconId",
                b."createdAt"    AS "blockedAt"
           FROM user_blocks b
           JOIN users u ON u.id = b."blockedId"
          WHERE b."blockerId" = $1
          ORDER BY b."createdAt" DESC`,
        [blockerId]
      )
    );
    return rows;
  }
}
