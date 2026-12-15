import type { ICalendarStickersDAL, OwedStickerRow } from '../dal/interfaces/ICalendarStickersDAL.js';
import {
  FLAME_TIERS,
  STICKER_KINDS,
  STICKER_PLACEMENT,
  type FlameTier,
  type PendingSticker,
  type PlacedSticker,
  type PlaceStickerRequest,
  type StickerKind,
} from '../contracts/stickers.js';
import { progressBracketFor } from '../contracts/wire.js';
import { ValidationError, ConflictError } from '../types/dal.js';
import { addDaysToDateString, isValidDateString } from '../utils/streakDate.js';

/**
 * StickerService — calendar stickers (docs/CALENDAR_STICKERS.md).
 *
 * LAYER: service. Owns the rules the client must not be trusted with:
 *   • WHAT IS OWED. A real queue, `owed_stickers` (migration 218). A sticker is ENQUEUED
 *     the moment the server sees it earned — the flame by `noteMinutesEarned`, called from
 *     the minute write — and stays queued, never lapsing, until it is placed (owner,
 *     2026-12-13). So a sticker earned while the scene is locked survives the learner
 *     leaving the app. A future kind joins by calling `enqueue` from its own trigger.
 *   • IMMUTABILITY. A placement is written once; the only rewrite is a flame upgrade to a
 *     strictly higher owed tier, guarded compare-and-set in the DAL, which dequeues in the
 *     same transaction.
 *
 * Depended on by: server/controllers/StickerController.ts,
 * server/services/UserMinutePointsService.ts (noteMinutesEarned),
 * server/services/ArenaService.ts (enqueue: the promotion trophy).
 * Docs: docs/CALENDAR_STICKERS.md § 3b, § 6.
 */
export class StickerService {
  constructor(private readonly stickersDAL: ICalendarStickersDAL) {}

  /** A month's placements (YYYY-MM), for every calendar render. */
  async listMonth(userId: string, language: string, yearMonth: string): Promise<PlacedSticker[]> {
    if (!/^\d{4}-\d{2}$/.test(yearMonth)) throw new ValidationError('yearMonth must be YYYY-MM');
    const first = `${yearMonth}-01`;
    if (!isValidDateString(first)) throw new ValidationError('yearMonth is not a valid month');
    // The month's last day: the day before the next month's first.
    const [y, m] = yearMonth.split('-').map(Number);
    const nextFirst = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    return this.stickersDAL.listBetween(userId, language, first, addDaysToDateString(nextFirst, -1));
  }

  /** The queue: every sticker earned but not yet placed, oldest day first. */
  async listPending(userId: string, language: string): Promise<PendingSticker[]> {
    const rows = await this.stickersDAL.listOwed(userId, language);
    return rows.map(StickerService.toPending).filter((p): p is PendingSticker => p !== null);
  }

  /**
   * The minute write's hook (UserMinutePointsService.incrementMinutePoints): when a day's
   * minutes in `language` move into a higher progress bracket, that day owes the flame of
   * the new bracket. A jump queues only the earned tier (owner, 2026-12-12).
   */
  async noteMinutesEarned(
    userId: string,
    language: string,
    streakDate: string,
    previousMinutes: number,
    newMinutes: number
  ): Promise<void> {
    const before = progressBracketFor(previousMinutes);
    const after = progressBracketFor(newMinutes);
    if (after === before || after === 'penalty') return;
    await this.enqueue(userId, language, streakDate, 'flame', after);
  }

  /** Queue a sticker (idempotent; a repeat of a tiered kind only ever raises the tier). */
  async enqueue(userId: string, language: string, streakDate: string, kind: StickerKind, tier: FlameTier | null): Promise<void> {
    if (!isValidDateString(streakDate)) throw new ValidationError('streakDate must be YYYY-MM-DD');
    await this.stickersDAL.enqueueOwed(userId, language, streakDate, kind, tier, FLAME_TIERS);
  }

  /**
   * Place a queued sticker. Rejects (409) one that is not queued — already placed or never
   * earned — so a placement can never be moved by replaying the request.
   */
  async place(userId: string, request: PlaceStickerRequest): Promise<PlacedSticker> {
    const { language, streakDate, kind } = request;
    if (!STICKER_KINDS.includes(kind)) throw new ValidationError(`unknown sticker kind: ${String(kind)}`);
    if (!isValidDateString(streakDate)) throw new ValidationError('streakDate must be YYYY-MM-DD');
    const placement = StickerService.validatePlacement(request);

    const row = await this.stickersDAL.findOwed(userId, language, streakDate, kind);
    const owed = row ? StickerService.toPending(row) : null;
    if (!owed) throw new ConflictError('No sticker is owed for that day');

    // A tierless kind (the trophy): a plain insert that dequeues its owed row. Only one row is
    // ever owed per (day, kind), so it can only be placed once.
    if (kind !== 'flame') {
      const placed = await this.stickersDAL.writeTierless(userId, language, streakDate, kind, placement);
      if (!placed) throw new ConflictError('That sticker was already placed');
      return placed;
    }
    if (!owed.tier) throw new ConflictError('No sticker is owed for that day');

    const written = await this.stickersDAL.writeFlame(
      userId,
      language,
      streakDate,
      row?.placedTier ?? null,
      { tier: owed.tier, ...placement }
    );
    // The DAL's guard failed: another device placed (or upgraded) this flame in between.
    if (!written) throw new ConflictError('That sticker was already placed');
    return written;
  }

  /**
   * A queue row as the client's PendingSticker, or null when the placement already covers
   * it (a placed flame of the same or a higher tier — e.g. a second device placed it after
   * this row was raised and the dequeue missed). Such a row is inert: it is never offered,
   * and `place` refuses it.
   */
  private static toPending(row: OwedStickerRow): PendingSticker | null {
    if (row.kind === 'flame' && row.placedId !== null) {
      const owedRank = row.tier ? FLAME_TIERS.indexOf(row.tier) : -1;
      const placedRank = row.placedTier ? FLAME_TIERS.indexOf(row.placedTier) : -1;
      if (owedRank <= placedRank) return null;
    }
    return { streakDate: row.streakDate, kind: row.kind, tier: row.tier, replacesId: row.placedId };
  }

  /** Bounds-check a placement; the angle is normalised to (−180, 180]. */
  private static validatePlacement(r: PlaceStickerRequest): { x: number; y: number; angle: number; size: number } {
    const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    if (!finite(r.x) || !finite(r.y) || r.x < 0 || r.x > 1 || r.y < 0 || r.y > 1) {
      throw new ValidationError('x and y must be within the cell (0–1)');
    }
    if (!finite(r.angle)) throw new ValidationError('angle must be a number');
    if (!finite(r.size) || r.size < STICKER_PLACEMENT.MIN_SIZE || r.size > STICKER_PLACEMENT.MAX_SIZE) {
      throw new ValidationError('size is out of range');
    }
    let angle = r.angle % 360;
    if (angle > 180) angle -= 360;
    if (angle <= -180) angle += 360;
    return { x: r.x, y: r.y, angle, size: r.size };
  }
}
