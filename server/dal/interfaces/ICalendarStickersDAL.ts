import type { PlacedSticker, FlameTier, StickerKind } from '../../contracts/stickers.js';

/**
 * A queued (owed) sticker joined to the flame already placed on its day, if any — the
 * service drops a row the placement already covers and turns the rest into PendingSticker.
 */
export interface OwedStickerRow {
  streakDate: string;
  kind: StickerKind;
  tier: FlameTier | null;
  /** The placed sticker of the same kind on that day (a flame upgrade erases it), or null. */
  placedId: number | null;
  placedTier: FlameTier | null;
}

/**
 * Data-access contract for `calendar_stickers` (migration 215) and the `owed_stickers`
 * queue (migration 218) — docs/CALENDAR_STICKERS.md § 3b, § 6.
 * Pure storage: what is owed and whether a placement is allowed is StickerService's call.
 */
export interface ICalendarStickersDAL {
  /** One user's queued stickers in one language, oldest day first, then oldest earned. */
  listOwed(userId: string, language: string): Promise<OwedStickerRow[]>;

  /** One queued sticker, or null. */
  findOwed(userId: string, language: string, streakDate: string, kind: StickerKind): Promise<OwedStickerRow | null>;

  /**
   * Queue a sticker. If that (day, kind) is already queued, the row's tier is RAISED when
   * `tier` ranks higher in `tierOrder` and left alone otherwise (a tierless kind is
   * queued once). Idempotent.
   */
  enqueueOwed(
    userId: string,
    language: string,
    streakDate: string,
    kind: StickerKind,
    tier: FlameTier | null,
    tierOrder: readonly string[]
  ): Promise<void>;

  /** One user's stickers in one language between two streak dates (inclusive), oldest placement first. */
  listBetween(userId: string, language: string, fromDate: string, toDate: string): Promise<PlacedSticker[]>;

  /** The flame row for one day, or null. */
  findFlame(userId: string, language: string, streakDate: string): Promise<PlacedSticker | null>;

  /**
   * Place a tierless kind (the trophy) and dequeue its owed row, in one transaction. Null
   * when nothing was owed any more (another device placed it first): the insert is gated on
   * the DELETE of the owed row, so a replay can never place a second one.
   */
  writeTierless(
    userId: string,
    language: string,
    streakDate: string,
    kind: Exclude<StickerKind, 'flame'>,
    placement: { x: number; y: number; angle: number; size: number }
  ): Promise<PlacedSticker | null>;

  /**
   * Write a day's flame: insert it, or — an upgrade — overwrite the row only when
   * `previousTier` still matches (null = no row yet). Atomic, so two devices placing the
   * same flame cannot both succeed. Returns the row, or null when the guard failed.
   * In the SAME transaction it dequeues the day's owed flame of the placed tier (an owed
   * row raised to a higher tier meanwhile stays queued, and is offered next).
   */
  writeFlame(
    userId: string,
    language: string,
    streakDate: string,
    previousTier: FlameTier | null,
    placement: { tier: FlameTier; x: number; y: number; angle: number; size: number }
  ): Promise<PlacedSticker | null>;
}
