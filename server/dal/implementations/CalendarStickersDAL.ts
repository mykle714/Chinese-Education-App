import type { ICalendarStickersDAL } from '../interfaces/ICalendarStickersDAL.js';
import type { PlacedSticker, FlameTier } from '../../contracts/stickers.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import { ValidationError } from '../../types/dal.js';

/**
 * calendar_stickers (migration 215) — see ICalendarStickersDAL.
 * Docs: docs/CALENDAR_STICKERS.md § 6.
 */
export class CalendarStickersDAL implements ICalendarStickersDAL {
  constructor(protected readonly dbManager: DatabaseManager = defaultDbManager) {}

  /** `streakDate` as text so a pg `date` never shifts through a JS Date's timezone. */
  private static readonly COLS =
    `id, to_char("streakDate", 'YYYY-MM-DD') AS "streakDate", kind, tier, x, y, angle, size, "placedAt"`;

  private static toSticker(row: any): PlacedSticker {
    return {
      id: Number(row.id),
      streakDate: String(row.streakDate),
      kind: row.kind,
      tier: row.tier ?? null,
      x: Number(row.x),
      y: Number(row.y),
      angle: Number(row.angle),
      size: Number(row.size),
      placedAt: row.placedAt instanceof Date ? row.placedAt.toISOString() : String(row.placedAt),
    };
  }

  async listBetween(userId: string, language: string, fromDate: string, toDate: string): Promise<PlacedSticker[]> {
    if (!userId) throw new ValidationError('userId is required');
    const result = await this.dbManager.executeQuery(async (client) =>
      client.query(
        `SELECT ${CalendarStickersDAL.COLS}
           FROM calendar_stickers
          WHERE "userId" = $1 AND language = $2 AND "streakDate" BETWEEN $3 AND $4
          ORDER BY "placedAt", id`,
        [userId, language, fromDate, toDate]
      )
    );
    return result.recordset.map(CalendarStickersDAL.toSticker);
  }

  async findFlame(userId: string, language: string, streakDate: string): Promise<PlacedSticker | null> {
    if (!userId) throw new ValidationError('userId is required');
    const result = await this.dbManager.executeQuery(async (client) =>
      client.query(
        `SELECT ${CalendarStickersDAL.COLS}
           FROM calendar_stickers
          WHERE "userId" = $1 AND language = $2 AND "streakDate" = $3 AND kind = 'flame'`,
        [userId, language, streakDate]
      )
    );
    const row = result.recordset[0];
    return row ? CalendarStickersDAL.toSticker(row) : null;
  }

  async writeFlame(
    userId: string,
    language: string,
    streakDate: string,
    previousTier: FlameTier | null,
    placement: { tier: FlameTier; x: number; y: number; angle: number; size: number }
  ): Promise<PlacedSticker | null> {
    if (!userId) throw new ValidationError('userId is required');
    const { tier, x, y, angle, size } = placement;
    const result = await this.dbManager.executeQuery(async (client) => {
      if (previousTier === null) {
        // First flame of the day. DO NOTHING on a conflict: another device placed it first,
        // and a placement is never overwritten except by an upgrade.
        return client.query(
          `INSERT INTO calendar_stickers ("userId", language, "streakDate", kind, tier, x, y, angle, size)
           VALUES ($1, $2, $3, 'flame', $4, $5, $6, $7, $8)
           ON CONFLICT ("userId", language, "streakDate") WHERE kind = 'flame' DO NOTHING
           RETURNING ${CalendarStickersDAL.COLS}`,
          [userId, language, streakDate, tier, x, y, angle, size]
        );
      }
      // Upgrade: rewrite in place, guarded on the tier the caller saw (compare-and-set), so
      // a second device's identical upgrade finds the guard already moved and writes nothing.
      return client.query(
        `UPDATE calendar_stickers
            SET tier = $5, x = $6, y = $7, angle = $8, size = $9, "placedAt" = now()
          WHERE "userId" = $1 AND language = $2 AND "streakDate" = $3 AND kind = 'flame' AND tier = $4
          RETURNING ${CalendarStickersDAL.COLS}`,
        [userId, language, streakDate, previousTier, tier, x, y, angle, size]
      );
    });
    const row = result.recordset[0];
    return row ? CalendarStickersDAL.toSticker(row) : null;
  }
}
