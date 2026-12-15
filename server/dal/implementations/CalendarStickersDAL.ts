import type { ICalendarStickersDAL, OwedStickerRow } from '../interfaces/ICalendarStickersDAL.js';
import type { PlacedSticker, FlameTier, StickerKind } from '../../contracts/stickers.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import { ValidationError } from '../../types/dal.js';

/**
 * calendar_stickers (migration 215) and the owed_stickers queue (migration 218) — see
 * ICalendarStickersDAL. Docs: docs/CALENDAR_STICKERS.md § 3b, § 6.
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

  /**
   * The owed read: each queued row LEFT JOINed to the placed sticker of the same kind on its
   * day (only the flame has one-per-day placements, so only it joins; a future kind that
   * allows several per day never "replaces" anything).
   */
  private static readonly OWED_SELECT = `
    SELECT to_char(o."streakDate", 'YYYY-MM-DD') AS "streakDate", o.kind, o.tier,
           c.id AS "placedId", c.tier AS "placedTier"
      FROM owed_stickers o
      LEFT JOIN calendar_stickers c
        ON o.kind = 'flame' AND c.kind = 'flame'
       AND c."userId" = o."userId" AND c.language = o.language AND c."streakDate" = o."streakDate"`;

  private static toOwed(row: any): OwedStickerRow {
    return {
      streakDate: String(row.streakDate),
      kind: row.kind,
      tier: row.tier ?? null,
      placedId: row.placedId == null ? null : Number(row.placedId),
      placedTier: row.placedTier ?? null,
    };
  }

  async listOwed(userId: string, language: string): Promise<OwedStickerRow[]> {
    if (!userId) throw new ValidationError('userId is required');
    const result = await this.dbManager.executeQuery(async (client) =>
      client.query(
        `${CalendarStickersDAL.OWED_SELECT}
          WHERE o."userId" = $1 AND o.language = $2
          ORDER BY o."streakDate", o."earnedAt", o.id`,
        [userId, language]
      )
    );
    return result.recordset.map(CalendarStickersDAL.toOwed);
  }

  async findOwed(userId: string, language: string, streakDate: string, kind: StickerKind): Promise<OwedStickerRow | null> {
    if (!userId) throw new ValidationError('userId is required');
    const result = await this.dbManager.executeQuery(async (client) =>
      client.query(
        `${CalendarStickersDAL.OWED_SELECT}
          WHERE o."userId" = $1 AND o.language = $2 AND o."streakDate" = $3 AND o.kind = $4`,
        [userId, language, streakDate, kind]
      )
    );
    const row = result.recordset[0];
    return row ? CalendarStickersDAL.toOwed(row) : null;
  }

  async enqueueOwed(
    userId: string,
    language: string,
    streakDate: string,
    kind: StickerKind,
    tier: FlameTier | null,
    tierOrder: readonly string[]
  ): Promise<void> {
    if (!userId) throw new ValidationError('userId is required');
    await this.dbManager.executeQuery(async (client) =>
      // On a repeat, only RAISE the tier (array_position ranks it; a NULL tier ranks NULL, so
      // a tierless kind's repeat is a no-op). earnedAt keeps the first earning's queue slot.
      client.query(
        `INSERT INTO owed_stickers ("userId", language, "streakDate", kind, tier)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT ("userId", language, "streakDate", kind) DO UPDATE
           SET tier = EXCLUDED.tier
         WHERE array_position($6::text[], EXCLUDED.tier)
             > COALESCE(array_position($6::text[], owed_stickers.tier), 0)`,
        [userId, language, streakDate, kind, tier, [...tierOrder]]
      )
    );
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

  async writeTierless(
    userId: string,
    language: string,
    streakDate: string,
    kind: Exclude<StickerKind, 'flame'>,
    placement: { x: number; y: number; angle: number; size: number }
  ): Promise<PlacedSticker | null> {
    if (!userId) throw new ValidationError('userId is required');
    const { x, y, angle, size } = placement;
    return this.dbManager.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      // Dequeue FIRST and place only if a row was owed: two devices racing on the same owed
      // trophy serialise on the row lock, and the loser deletes nothing and places nothing.
      const dequeued = await client.query(
        `DELETE FROM owed_stickers
          WHERE "userId" = $1 AND language = $2 AND "streakDate" = $3 AND kind = $4`,
        [userId, language, streakDate, kind]
      );
      if ((dequeued.rowCount ?? 0) === 0) return null;
      const result = await client.query(
        `INSERT INTO calendar_stickers ("userId", language, "streakDate", kind, tier, x, y, angle, size)
         VALUES ($1, $2, $3, $4, NULL, $5, $6, $7, $8)
         RETURNING ${CalendarStickersDAL.COLS}`,
        [userId, language, streakDate, kind, x, y, angle, size]
      );
      const row = result.rows[0];
      return row ? CalendarStickersDAL.toSticker(row) : null;
    });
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
    // One transaction: the placement and its dequeue land together, so a sticker is never
    // both placed and still owed, nor dequeued without being placed.
    return this.dbManager.executeInTransaction(async (tx) => {
      const client = tx.getClient();
      const result =
        previousTier === null
          ? // First flame of the day. DO NOTHING on a conflict: another device placed it
            // first, and a placement is never overwritten except by an upgrade.
            await client.query(
              `INSERT INTO calendar_stickers ("userId", language, "streakDate", kind, tier, x, y, angle, size)
               VALUES ($1, $2, $3, 'flame', $4, $5, $6, $7, $8)
               ON CONFLICT ("userId", language, "streakDate") WHERE kind = 'flame' DO NOTHING
               RETURNING ${CalendarStickersDAL.COLS}`,
              [userId, language, streakDate, tier, x, y, angle, size]
            )
          : // Upgrade: rewrite in place, guarded on the tier the caller saw (compare-and-set),
            // so a second device's identical upgrade finds the guard already moved.
            await client.query(
              `UPDATE calendar_stickers
                  SET tier = $5, x = $6, y = $7, angle = $8, size = $9, "placedAt" = now()
                WHERE "userId" = $1 AND language = $2 AND "streakDate" = $3 AND kind = 'flame' AND tier = $4
                RETURNING ${CalendarStickersDAL.COLS}`,
              [userId, language, streakDate, previousTier, tier, x, y, angle, size]
            );
      const row = result.rows[0];
      if (!row) return null;
      // Dequeue only the tier just placed: if the queue was raised to a higher tier between
      // the read and this write, that upgrade stays owed and is offered next.
      await client.query(
        `DELETE FROM owed_stickers
          WHERE "userId" = $1 AND language = $2 AND "streakDate" = $3 AND kind = 'flame' AND tier = $4`,
        [userId, language, streakDate, tier]
      );
      return CalendarStickersDAL.toSticker(row);
    });
  }
}
