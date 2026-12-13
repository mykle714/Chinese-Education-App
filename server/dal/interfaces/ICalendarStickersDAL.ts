import type { PlacedSticker, FlameTier } from '../../contracts/stickers.js';

/**
 * Data-access contract for `calendar_stickers` (migration 215, docs/CALENDAR_STICKERS.md § 6).
 * Pure storage: what is owed and whether a placement is allowed is StickerService's call.
 */
export interface ICalendarStickersDAL {
  /** One user's stickers in one language between two streak dates (inclusive), oldest placement first. */
  listBetween(userId: string, language: string, fromDate: string, toDate: string): Promise<PlacedSticker[]>;

  /** The flame row for one day, or null. */
  findFlame(userId: string, language: string, streakDate: string): Promise<PlacedSticker | null>;

  /**
   * Write a day's flame: insert it, or — an upgrade — overwrite the row only when
   * `previousTier` still matches (null = no row yet). Atomic, so two devices placing the
   * same flame cannot both succeed. Returns the row, or null when the guard failed.
   */
  writeFlame(
    userId: string,
    language: string,
    streakDate: string,
    previousTier: FlameTier | null,
    placement: { tier: FlameTier; x: number; y: number; angle: number; size: number }
  ): Promise<PlacedSticker | null>;
}
