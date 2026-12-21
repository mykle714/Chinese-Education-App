import type { PoolClient } from 'pg';

/**
 * Data-access contract for `mark_requests` (migration 224): the first response to
 * each client-identified mark request, kept so a RETRY of that request replays it
 * instead of writing a second mark.
 *
 * Every method takes the mark transaction's client: the response must be stored in
 * the same transaction as the mark it describes (a committed mark always has its
 * stored response), and the lookup must run after the card's row lock is held (so a
 * retry racing the original waits for its commit and then sees the row).
 *
 * Consumer: server/services/FlashcardMarkService.ts → applyMark.
 * Docs: docs/FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md § "Retried marks are idempotent",
 *       docs/formal/README.md.
 */
export interface StoredMarkResponse<T> {
  /** The card the original request marked. */
  vocabEntryId: number;
  /** The original response, exactly as it was returned. */
  response: T;
}

export interface IMarkRequestDAL {
  /** The stored response for (userId, requestId), or null when this is a first attempt. */
  findResponse<T>(userId: string, requestId: string, client: PoolClient): Promise<StoredMarkResponse<T> | null>;

  /**
   * Store the first response for (userId, requestId), then prune the user's rows older
   * than `retentionHours`. A conflicting row is left as it is (first response wins).
   */
  saveResponse<T>(
    userId: string,
    requestId: string,
    vocabEntryId: number,
    response: T,
    retentionHours: number,
    client: PoolClient
  ): Promise<void>;
}
