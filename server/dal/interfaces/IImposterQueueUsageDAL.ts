/**
 * imposter_queue_usage (migration 216) — the Imposter matchmaker's time-of-week queue statistics.
 * Docs: docs/IMPOSTER_GAME.md § 3a.
 * Implemented by: server/dal/implementations/ImposterQueueUsageDAL.ts.
 * Read by: server/services/imposter/ImposterMatchmaker.ts.
 */
export interface ImposterQueueUsageRow {
  language: string;
  /** UTC hour slot of the week, 0–167 (Monday 00:00 UTC = 0). */
  hourOfWeek: number;
  arrivalsPerMinute: number;
}

export interface IImposterQueueUsageDAL {
  /** Every slot stored for a language (at most 168 rows). */
  listForLanguage(language: string): Promise<ImposterQueueUsageRow[]>;
  /** Write one slot's new smoothed rate (insert or replace). */
  upsert(row: ImposterQueueUsageRow): Promise<void>;
}
