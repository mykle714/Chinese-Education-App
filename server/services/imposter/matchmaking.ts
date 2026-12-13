import { IMPOSTER_ROOM_SIZE } from '../../contracts/imposter.js';
import { ZH_OBJECTS, type ImposterObject } from './objectList.zh.js';

/**
 * Imposter matchmaking — the PURE parts (docs/IMPOSTER_GAME.md § 3, § 4a): the adaptive level
 * gap, the room-forming pass over a queue, the room level, the target draw and the usage-history
 * fold. No timers, no I/O: ImposterMatchmaker (the stateful queue) and ImposterService call
 * these, and server/__tests__/imposterMatchmaking.test.ts pins them.
 *
 * Referenced by: server/services/imposter/ImposterMatchmaker.ts, ImposterService.ts.
 */

/** The goal: a game within this long (owner, 2026-12-08). By then the gap is "any level". */
export const TARGET_WAIT_MS = 30_000;
/** "Any level" on the 1–6 scale. */
export const MAX_LEVEL_GAP = 5;
/**
 * Bots fill the empty seats once the OLDEST player of a would-be room has waited this long
 * (owner, 2026-12-12: "after the queue hits a certain time, we fill the room with bots"). Past
 * TARGET_WAIT_MS on purpose, so the gap has already reached "any level" and every human who
 * could join has been offered first. `IMPOSTER_BOT_FILL_AFTER_MS` overrides it (dev testing).
 */
export const DEFAULT_BOT_FILL_AFTER_MS = 45_000;
/** Slowest / fastest widening: one level per this many ms in a busy / thin slot. */
const WIDEN_STEP_BUSY_MS = 12_000;
const WIDEN_STEP_THIN_MS = 4_000;
/** EWMA weight of the newest hour when folding it into its time-of-week slot. */
export const USAGE_EWMA_ALPHA = 0.3;

/** The bot-fill threshold in force: the env override when it parses, else the default. */
export function botFillAfterMs(env: string | undefined = process.env.IMPOSTER_BOT_FILL_AFTER_MS): number {
  const n = Number(env);
  return env !== undefined && env !== '' && Number.isFinite(n) && n >= 0 ? n : DEFAULT_BOT_FILL_AFTER_MS;
}

/**
 * The allowed level gap for a would-be room whose oldest member has waited `waitMs`.
 *
 * Adaptive (§ 3): `arrivalsPerMinute` is this time-of-week slot's usage history. When enough
 * players are expected within the target wait to fill the room, the gap widens slowly (one level
 * per 12 s); when the slot is thin it widens fast (one per 4 s). At TARGET_WAIT_MS it is "any".
 */
export function allowedLevelGap(waitMs: number, arrivalsPerMinute: number, seatsNeeded: number): number {
  if (waitMs >= TARGET_WAIT_MS) return MAX_LEVEL_GAP;
  const expectedSoon = Math.max(0, arrivalsPerMinute) * (TARGET_WAIT_MS / 60_000);
  const busy = Math.min(1, expectedSoon / Math.max(1, seatsNeeded));
  const stepMs = WIDEN_STEP_THIN_MS + (WIDEN_STEP_BUSY_MS - WIDEN_STEP_THIN_MS) * busy;
  return Math.min(MAX_LEVEL_GAP, Math.floor(Math.max(0, waitMs) / stepMs));
}

/**
 * One queue entry: a solo player, or a GROUP — the humans of an open room who all pressed Play
 * again (§ 2g). A group is matched against its room's level (`anchorLevel`) and never split.
 */
export interface QueueUnit {
  unitId: string;
  playerIds: string[];
  /** Each player's own level (estimateLevel), parallel to playerIds. */
  levels: number[];
  /** The level the unit is matched against: a solo's own level, a group's room level. */
  anchorLevel: number;
  joinedAt: number;
}

export interface FormedRoom {
  units: QueueUnit[];
  /** Empty seats to fill with bots (0 for an all-human room). */
  bots: number;
  /** The gap in force when it formed, and the oldest member's wait — for the gameStart log. */
  levelGap: number;
  waitMs: number;
}

/**
 * One pass over a language's queue: form every room that can form NOW.
 *
 * Oldest first: each unit in join order is tried as an anchor, and the oldest compatible units
 * (|anchorLevel − anchor's| ≤ the anchor's gap) are packed in until 7 seats are full. A full
 * room forms; a short one forms with bots only once its anchor has waited `botFillMs`. Units
 * used by a formed room are not offered again in the same pass.
 */
export function formRooms(units: readonly QueueUnit[], now: number, arrivalsPerMinute: number, botFillMs: number): FormedRoom[] {
  const queue = [...units].sort((a, b) => a.joinedAt - b.joinedAt);
  const used = new Set<string>();
  const rooms: FormedRoom[] = [];
  for (const anchor of queue) {
    if (used.has(anchor.unitId)) continue;
    const waitMs = now - anchor.joinedAt;
    const gap = allowedLevelGap(waitMs, arrivalsPerMinute, IMPOSTER_ROOM_SIZE - anchor.playerIds.length);
    const picked = [anchor];
    let size = anchor.playerIds.length;
    for (const u of queue) {
      if (size >= IMPOSTER_ROOM_SIZE) break;
      if (u === anchor || used.has(u.unitId)) continue;
      if (Math.abs(u.anchorLevel - anchor.anchorLevel) > gap) continue;
      if (size + u.playerIds.length > IMPOSTER_ROOM_SIZE) continue;
      picked.push(u);
      size += u.playerIds.length;
    }
    const full = size === IMPOSTER_ROOM_SIZE;
    if (!full && waitMs < botFillMs) continue;
    for (const u of picked) used.add(u.unitId);
    rooms.push({ units: picked, bots: IMPOSTER_ROOM_SIZE - size, levelGap: gap, waitMs });
  }
  return rooms;
}

/** Room level = the rounded mean of its HUMAN players' levels (§ 3), clamped to 1–6. */
export function roomLevel(levels: readonly number[]): number {
  if (levels.length === 0) return 1;
  const mean = levels.reduce((a, b) => a + b, 0) / levels.length;
  return Math.min(6, Math.max(1, Math.round(mean)));
}

/**
 * Draw a target at the room's level (§ 4a). Levels 1 and 2 are ONE pool (owner, 2026-12-09):
 * each alone is too thin. A level with no objects (should not happen) falls back to the list.
 */
export function drawTarget(level: number, rng: () => number, objects: readonly ImposterObject[] = ZH_OBJECTS): ImposterObject {
  const usable = objects.filter((o) => o.hints.length > 0);
  const atLevel = usable.filter((o) => (level <= 2 ? o.level <= 2 : o.level === level));
  const pool = atLevel.length > 0 ? atLevel : usable;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

/** UTC hour slot of the week, 0–167, Monday 00:00 UTC = 0 (migration 216). */
export function hourOfWeek(epochMs: number): number {
  const d = new Date(epochMs);
  const mondayBased = (d.getUTCDay() + 6) % 7;
  return mondayBased * 24 + d.getUTCHours();
}

/** Fold one finished hour's joins into its slot's smoothed per-minute rate. */
export function foldArrivals(previousPerMinute: number | undefined, joinsInHour: number): number {
  const observed = Math.max(0, joinsInHour) / 60;
  if (previousPerMinute === undefined) return observed;
  return USAGE_EWMA_ALPHA * observed + (1 - USAGE_EWMA_ALPHA) * previousPerMinute;
}
