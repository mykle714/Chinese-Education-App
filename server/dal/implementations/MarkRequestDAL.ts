import type { PoolClient } from 'pg';
import { IMarkRequestDAL, StoredMarkResponse } from '../interfaces/IMarkRequestDAL.js';
import { ValidationError } from '../../types/dal.js';

/**
 * Persists `mark_requests` (migration 224) — see IMarkRequestDAL for the contract.
 *
 * Takes the caller's transaction client on every call and never opens a connection
 * of its own: outside the mark transaction neither method is correct.
 *
 * Docs: docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent".
 */
export class MarkRequestDAL implements IMarkRequestDAL {
  async findResponse<T>(userId: string, requestId: string, client: PoolClient): Promise<StoredMarkResponse<T> | null> {
    if (!userId || !requestId) throw new ValidationError('userId and requestId are required');
    const result = await client.query(
      `SELECT "vocabEntryId", response
         FROM mark_requests
        WHERE "userId" = $1 AND "requestId" = $2`,
      [userId, requestId]
    );
    const row = result.rows[0];
    return row ? { vocabEntryId: row.vocabEntryId, response: row.response as T } : null;
  }

  async saveResponse<T>(
    userId: string,
    requestId: string,
    vocabEntryId: number,
    response: T,
    retentionHours: number,
    client: PoolClient
  ): Promise<void> {
    if (!userId || !requestId) throw new ValidationError('userId and requestId are required');
    if (!(retentionHours > 0)) throw new ValidationError('retentionHours must be positive');

    // ON CONFLICT DO NOTHING: the caller only saves after findResponse returned null
    // under the card's row lock, so a conflict means a client reused one id on two
    // DIFFERENT cards in flight at once. The first response stays authoritative.
    await client.query(
      `INSERT INTO mark_requests ("userId", "requestId", "vocabEntryId", response)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT ("userId", "requestId") DO NOTHING`,
      [userId, requestId, vocabEntryId, JSON.stringify(response)]
    );

    // The table's only cleanup (owner decision 2026-12-20: no cron). Per-user and
    // index-backed (idx_mark_requests_user_created), so it touches at most the rows
    // that aged out since this user's previous mark.
    await client.query(
      `DELETE FROM mark_requests
        WHERE "userId" = $1 AND "createdAt" < NOW() - make_interval(hours => $2)`,
      [userId, retentionHours]
    );
  }
}
