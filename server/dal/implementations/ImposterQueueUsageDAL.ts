import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type { IImposterQueueUsageDAL, ImposterQueueUsageRow } from '../interfaces/IImposterQueueUsageDAL.js';

/**
 * Reads and writes `imposter_queue_usage` (migration 216).
 * LAYER: DAL (SQL only, no policy — the EWMA fold is ImposterMatchmaker's).
 *
 * Referenced by: server/dal/setup.ts, server/services/imposter/ImposterMatchmaker.ts.
 * Docs: docs/IMPOSTER_GAME.md § 3a.
 */
export class ImposterQueueUsageDAL implements IImposterQueueUsageDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  async listForLanguage(language: string): Promise<ImposterQueueUsageRow[]> {
    const result = await this.dbManager.executeQuery<ImposterQueueUsageRow>((c) =>
      c.query(
        `SELECT language, "hourOfWeek", "arrivalsPerMinute"
           FROM imposter_queue_usage
          WHERE language = $1`,
        [language],
      ),
    );
    return result.recordset;
  }

  async upsert(row: ImposterQueueUsageRow): Promise<void> {
    await this.dbManager.executeQuery((c) =>
      c.query(
        `INSERT INTO imposter_queue_usage (language, "hourOfWeek", "arrivalsPerMinute", "updatedAt")
         VALUES ($1, $2, $3, now())
         ON CONFLICT (language, "hourOfWeek")
         DO UPDATE SET "arrivalsPerMinute" = EXCLUDED."arrivalsPerMinute", "updatedAt" = now()`,
        [row.language, row.hourOfWeek, row.arrivalsPerMinute],
      ),
    );
  }
}
