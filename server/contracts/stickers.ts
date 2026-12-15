/**
 * stickers.ts — the calendar-sticker wire contract (docs/CALENDAR_STICKERS.md).
 *
 * A sticker sits on the calendar cell of the streak day it was EARNED on, at a point
 * relative to that cell (x, y in 0–1), rotated `angle` degrees and drawn `size` cell-widths
 * wide. Placements are immutable except for a tiered kind's upgrade (the flame).
 *
 * Pure data — no value imports beyond the bracket floors — so the Node build and the client
 * bundle both load it.
 *
 * Referenced by: server/services/StickerService.ts, server/dal/implementations/CalendarStickersDAL.ts,
 * src/api/stickers.ts, src/stickers/*.
 */
import type { ProgressBracketId } from './wire.js';

/**
 * Every sticker kind.
 *   flame   one per day, tiered by the day's minutes (FLAME_TIERS); upgradable.
 *   trophy  tierless; earned by being PROMOTED in the arena, queued by the arena cron on the
 *           streak day of the arena's close (owner, 2026-12-14; docs/CALENDAR_STICKERS.md § 2a).
 */
export type StickerKind = 'flame' | 'trophy';

/** Every kind, for validating a wire value. */
export const STICKER_KINDS: readonly StickerKind[] = ['flame', 'trophy'];

/** The flame's tiers: the progress brackets a day can EARN a flame in (not 'penalty'). */
export type FlameTier = Exclude<ProgressBracketId, 'penalty'>;

/** Ascending flame tiers, so "is this an upgrade" is an index comparison. */
export const FLAME_TIERS: readonly FlameTier[] = ['lit', 'bright', 'blazing', 'radiant'];

/** A placed sticker, as every calendar render reads it. */
export interface PlacedSticker {
  id: number;
  /** The streak day (YYYY-MM-DD) whose cell holds it. */
  streakDate: string;
  kind: StickerKind;
  /** The flame's tier; null for a tierless kind (the trophy). */
  tier: FlameTier | null;
  /** Centre, as a fraction of the cell's width / height (0–1). */
  x: number;
  y: number;
  /** Clockwise rotation, degrees. */
  angle: number;
  /** Width as a fraction of the cell's width. */
  size: number;
  /** ISO timestamp; the newest draws on top. */
  placedAt: string;
}

/** A sticker that has been earned but not yet placed. */
export interface PendingSticker {
  /** The streak day it was earned on — the cell it must be placed in. */
  streakDate: string;
  kind: StickerKind;
  tier: FlameTier | null;
  /**
   * The placed sticker this one replaces (a flame upgrade), or null. The scene erases it
   * before the learner places the new tier.
   */
  replacesId: number | null;
}

/** POST /api/stickers/place body. */
export interface PlaceStickerRequest {
  language: string;
  streakDate: string;
  kind: StickerKind;
  x: number;
  y: number;
  angle: number;
  size: number;
}

/**
 * Placement bounds, shared so the client clamps exactly as the server validates.
 * A one-finger placement uses `DEFAULT_SIZE` (owner, 2026-12-12: "about 40% of cell width");
 * a two-finger placement sizes from the fingers' spread, clamped to [MIN_SIZE, MAX_SIZE].
 */
export const STICKER_PLACEMENT = {
  DEFAULT_SIZE: 0.4,
  MIN_SIZE: 0.2,
  MAX_SIZE: 1.6,
  /** A one-finger placement's random tilt is within ±this many degrees. */
  RANDOM_ANGLE_BOUND_DEG: 20,
} as const;
