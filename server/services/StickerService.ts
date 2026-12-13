import type { ICalendarStickersDAL } from '../dal/interfaces/ICalendarStickersDAL.js';
import type { IUserMinutePointsDAL } from '../dal/interfaces/IUserMinutePointsDAL.js';
import {
  FLAME_TIERS,
  PENDING_LOOKBACK_DAYS,
  STICKER_PLACEMENT,
  type FlameTier,
  type PendingSticker,
  type PlacedSticker,
  type PlaceStickerRequest,
} from '../contracts/stickers.js';
import { progressBracketFor } from '../contracts/wire.js';
import { ValidationError, ConflictError } from '../types/dal.js';
import { resolveTimezone, streakDateOf, addDaysToDateString, isValidDateString } from '../utils/streakDate.js';

/**
 * StickerService — calendar stickers (docs/CALENDAR_STICKERS.md).
 *
 * LAYER: service. Owns the two rules the client must not be trusted with:
 *   • WHAT IS OWED. Not stored: for the flame it is derived from the day ledger
 *     (userminutepoints."minutesEarned" → `progressBracketFor`) against the placed tier,
 *     over the last `PENDING_LOOKBACK_DAYS` streak days. A closed app or a second device
 *     therefore loses nothing, and there is no queue to drift.
 *   • IMMUTABILITY. A placement is written once; the only rewrite is a flame upgrade to a
 *     strictly higher earned tier, guarded compare-and-set in the DAL.
 *
 * "Today" is resolved from SERVER time in the client's timezone, so a skewed device clock
 * cannot reach another day's cell.
 *
 * Depended on by: server/controllers/StickerController.ts. Docs: docs/CALENDAR_STICKERS.md § 3c, § 6.
 */
export class StickerService {
  constructor(
    private readonly stickersDAL: ICalendarStickersDAL,
    private readonly minutePointsDAL: IUserMinutePointsDAL
  ) {}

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

  /** Every sticker earned but not yet placed, oldest day first. */
  async listPending(userId: string, language: string, tz: string): Promise<PendingSticker[]> {
    const today = streakDateOf(new Date(), resolveTimezone(tz));
    const days = Array.from({ length: PENDING_LOOKBACK_DAYS }, (_, i) =>
      addDaysToDateString(today, -(PENDING_LOOKBACK_DAYS - 1 - i))
    );
    const owed = await Promise.all(days.map((day) => this.pendingFlameFor(userId, language, day)));
    return owed.filter((p): p is PendingSticker => p !== null);
  }

  /**
   * Place an owed sticker. Rejects (409) a sticker that is not owed — already placed, not
   * earned, or outside the lookback window — so a placement can never be moved by replaying
   * the request.
   */
  async place(userId: string, request: PlaceStickerRequest, tz: string): Promise<PlacedSticker> {
    const { language, streakDate, kind } = request;
    if (kind !== 'flame') throw new ValidationError(`unknown sticker kind: ${String(kind)}`);
    if (!isValidDateString(streakDate)) throw new ValidationError('streakDate must be YYYY-MM-DD');
    const placement = StickerService.validatePlacement(request);

    const pending = await this.listPending(userId, language, tz);
    const owed = pending.find((p) => p.kind === 'flame' && p.streakDate === streakDate);
    if (!owed || !owed.tier) throw new ConflictError('No sticker is owed for that day');

    const current = await this.stickersDAL.findFlame(userId, language, streakDate);
    const written = await this.stickersDAL.writeFlame(
      userId,
      language,
      streakDate,
      (current?.tier as FlameTier | null) ?? null,
      { tier: owed.tier, ...placement }
    );
    // The DAL's guard failed: another device placed (or upgraded) this flame in between.
    if (!written) throw new ConflictError('That sticker was already placed');
    return written;
  }

  /** The flame owed for one day, or null. Skips straight to the earned tier (owner, 2026-12-12). */
  private async pendingFlameFor(userId: string, language: string, streakDate: string): Promise<PendingSticker | null> {
    const [minutes, placed] = await Promise.all([
      this.minutePointsDAL.getMinutesForDateAndLanguage(userId, streakDate, language),
      this.stickersDAL.findFlame(userId, language, streakDate),
    ]);
    const bracket = progressBracketFor(minutes);
    if (bracket === 'penalty') return null;
    const earnedRank = FLAME_TIERS.indexOf(bracket);
    const placedRank = placed?.tier ? FLAME_TIERS.indexOf(placed.tier) : -1;
    if (earnedRank <= placedRank) return null;
    return { streakDate, kind: 'flame', tier: bracket, replacesId: placed?.id ?? null };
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
