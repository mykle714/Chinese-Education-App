import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  arenaCloseFor,
  arenaWeekKey,
  arenaWeekStart,
  isBreakPeriod,
  nextArenaOpensAt,
  nextArenaWeekKey,
  ARENA_CLOSE_HOUR,
  ARENA_WEEK_START_HOUR,
} from '../shared/arenaWeek.js';
import {
  acceptDeadline,
  challengeWeekIndex,
  challengeWeekKey,
  issueWindowClose,
  isIssueWindowOpen,
  isTestWindowOpen,
  latestTestWindowClose,
  localChallengeWeekIndex,
  testWindowClose,
  testWindowOpen,
  weekOpen,
  CHALLENGE_BOUNDARY_HOUR,
  CHALLENGE_WEEK_EPOCH_UTC,
} from '../shared/challengeWeek.js';
import { partsInZone, MONDAY, SUNDAY, TUESDAY } from '../shared/zonedTime.js';

/**
 * PROPERTY-BASED tests for the two week calendars built on shared/zonedTime.ts:
 *   - the ARENA week (`server/shared/arenaWeek.ts`; docs/ARENA_FEATURE.md § 3):
 *     Tue 04:00 local → Sun 16:00 local live, then the break until the next Tue 04:00;
 *   - the STUDY CHALLENGE week (`server/shared/challengeWeek.ts`; docs/STUDY_CHALLENGE.md
 *     § 2): a UTC week COUNTER whose boundaries open at Monday 04:00 on each player's
 *     own clock.
 * For any instant and any IANA zone: the instant lies in its computed week, the
 * boundaries sit on the promised local wall-clock time, consecutive weeks abut (no gap,
 * no overlap) — including across DST shifts, which is the reason these modules exist.
 *
 * The zone list is chosen for awkward offsets and DST rules: half/quarter-hour
 * offsets, a 30-minute DST (Lord Howe), the date line (Kiritimati +14, Pago Pago −11),
 * southern-hemisphere DST, midnight-switching DST (Havana, Santiago), Casablanca's
 * Ramadan suspension and Troll's 2-hour shift.
 */

const ZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Asia/Kathmandu',
  'Asia/Tehran',
  'Australia/Sydney',
  'Australia/Lord_Howe',
  'Pacific/Auckland',
  'Pacific/Chatham',
  'Pacific/Kiritimati',
  'Pacific/Pago_Pago',
  'America/St_Johns',
  'America/Havana',
  'America/Santiago',
  'Africa/Casablanca',
  'Antarctica/Troll',
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

const zoneArb = fc.constantFrom(...ZONES);
/** Any millisecond between 2024 and 2032 — spans many DST transitions in every zone. */
const instantArb = fc
  .integer({ min: Date.UTC(2024, 0, 1), max: Date.UTC(2032, 0, 1) })
  .map((ms) => new Date(ms));

/** Local wall clock of `d` in `tz`, as [dow, hour, minute, second]. */
function wall(d: Date, tz: string): [number, number, number, number] {
  const p = partsInZone(d, tz);
  return [p.dow, p.hour, p.minute, p.second];
}

describe('arena week properties', () => {
  it('the instant lies inside its week: start ≤ t < next open', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const start = arenaWeekStart(t, tz);
        const next = nextArenaOpensAt(t, tz);
        expect(start.getTime()).toBeLessThanOrEqual(t.getTime());
        expect(t.getTime()).toBeLessThan(next.getTime());
      }),
      { numRuns: 300 }
    );
  });

  it('opens Tue 04:00 local, closes Sun 16:00 local, start < close < next open', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const start = arenaWeekStart(t, tz);
        const close = arenaCloseFor(start, tz);
        const next = nextArenaOpensAt(t, tz);
        expect(wall(start, tz)).toEqual([TUESDAY, ARENA_WEEK_START_HOUR, 0, 0]);
        expect(wall(close, tz)).toEqual([SUNDAY, ARENA_CLOSE_HOUR, 0, 0]);
        expect(wall(next, tz)).toEqual([TUESDAY, ARENA_WEEK_START_HOUR, 0, 0]);
        expect(start.getTime()).toBeLessThan(close.getTime());
        expect(close.getTime()).toBeLessThan(next.getTime());
      }),
      { numRuns: 300 }
    );
  });

  it('consecutive weeks abut: the next week starts exactly at next-open, and the ms before it is still this week', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const start = arenaWeekStart(t, tz);
        const next = nextArenaOpensAt(t, tz);
        expect(arenaWeekStart(next, tz).getTime()).toBe(next.getTime());
        expect(arenaWeekStart(new Date(next.getTime() - 1), tz).getTime()).toBe(start.getTime());
        // A week is 7 days ± a DST shift (at most 2h — Troll), never a day off.
        expect(Math.abs(next.getTime() - start.getTime() - WEEK)).toBeLessThanOrEqual(2 * HOUR);
      }),
      { numRuns: 300 }
    );
  });

  it('isBreakPeriod ⇔ at or after this week’s close', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const close = arenaCloseFor(arenaWeekStart(t, tz), tz);
        expect(isBreakPeriod(t, tz)).toBe(t.getTime() >= close.getTime());
      }),
      { numRuns: 300 }
    );
  });

  it('week keys are Tuesday dates, and nextArenaWeekKey is the key of the next opening', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const start = arenaWeekStart(t, tz);
        const key = arenaWeekKey(start, tz);
        expect(new Date(`${key}T12:00:00Z`).getUTCDay()).toBe(TUESDAY);
        const nextKey = nextArenaWeekKey(t, tz);
        expect(nextKey).toBe(arenaWeekKey(nextArenaOpensAt(t, tz), tz));
        expect(Date.parse(`${nextKey}T00:00:00Z`) - Date.parse(`${key}T00:00:00Z`)).toBe(WEEK);
      }),
      { numRuns: 200 }
    );
  });
});

describe('study challenge week properties', () => {
  const weekIndexArb = fc.integer({ min: -60, max: 320 }); // ≈ 2024 .. 2032

  it('challengeWeekIndex: the instant lies in [epoch + k·week, epoch + (k+1)·week) in UTC', async () => {
    await fc.assert(
      fc.property(instantArb, (t) => {
        const k = challengeWeekIndex(t);
        expect(CHALLENGE_WEEK_EPOCH_UTC + k * WEEK).toBeLessThanOrEqual(t.getTime());
        expect(t.getTime()).toBeLessThan(CHALLENGE_WEEK_EPOCH_UTC + (k + 1) * WEEK);
        expect(new Date(`${challengeWeekKey(k)}T12:00:00Z`).getUTCDay()).toBe(MONDAY);
      }),
      { numRuns: 300 }
    );
  });

  it('localChallengeWeekIndex: the player is between their own Monday 04:00s, within one week of UTC', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        const k = localChallengeWeekIndex(tz, t);
        expect(weekOpen(k, tz).getTime()).toBeLessThanOrEqual(t.getTime());
        expect(t.getTime()).toBeLessThan(weekOpen(k + 1, tz).getTime());
        expect(Math.abs(k - challengeWeekIndex(t))).toBeLessThanOrEqual(1);
      }),
      { numRuns: 300 }
    );
  });

  it('every boundary sits at 04:00 local on its promised weekday, in timeline order', async () => {
    await fc.assert(
      fc.property(weekIndexArb, zoneArb, (k, tz) => {
        const open = weekOpen(k, tz);
        const issueClose = issueWindowClose(k, tz);
        const accept = acceptDeadline(k, tz);
        const testOpen = testWindowOpen(k, tz);
        const testClose = testWindowClose(k, tz);
        const H = CHALLENGE_BOUNDARY_HOUR;
        expect(wall(open, tz)).toEqual([1, H, 0, 0]); // Mon
        expect(wall(issueClose, tz)).toEqual([2, H, 0, 0]); // Tue
        expect(wall(accept, tz)).toEqual([3, H, 0, 0]); // Wed
        expect(wall(testOpen, tz)).toEqual([5, H, 0, 0]); // Fri
        expect(wall(testClose, tz)).toEqual([1, H, 0, 0]); // next Mon
        const ts = [open, issueClose, accept, testOpen, testClose].map((d) => d.getTime());
        for (let i = 1; i < ts.length; i++) expect(ts[i]).toBeGreaterThan(ts[i - 1]);
      }),
      { numRuns: 300 }
    );
  });

  it('consecutive weeks abut: this week’s test close IS next week’s open', async () => {
    await fc.assert(
      fc.property(weekIndexArb, zoneArb, (k, tz) => {
        expect(testWindowClose(k, tz).getTime()).toBe(weekOpen(k + 1, tz).getTime());
        const len = weekOpen(k + 1, tz).getTime() - weekOpen(k, tz).getTime();
        expect(Math.abs(len - WEEK)).toBeLessThanOrEqual(2 * HOUR);
      }),
      { numRuns: 300 }
    );
  });

  it('window predicates agree with their boundaries', async () => {
    await fc.assert(
      fc.property(instantArb, zoneArb, (t, tz) => {
        // Ask about the player's own week and its neighbours, so both sides of each edge occur.
        const base = localChallengeWeekIndex(tz, t);
        for (const k of [base - 1, base, base + 1]) {
          const ms = t.getTime();
          expect(isIssueWindowOpen(k, tz, t)).toBe(
            ms >= weekOpen(k, tz).getTime() && ms < issueWindowClose(k, tz).getTime()
          );
          expect(isTestWindowOpen(k, tz, t)).toBe(
            ms >= testWindowOpen(k, tz).getTime() && ms < testWindowClose(k, tz).getTime()
          );
        }
        // A player is inside at most one test window and one issue window at a time.
        const openTests = [base - 1, base, base + 1].filter((k) => isTestWindowOpen(k, tz, t));
        expect(openTests.length).toBeLessThanOrEqual(1);
      }),
      { numRuns: 200 }
    );
  });

  it('latestTestWindowClose is the later of the two closes, whichever order the players are given', async () => {
    await fc.assert(
      fc.property(weekIndexArb, zoneArb, zoneArb, (k, a, b) => {
        const latest = latestTestWindowClose(k, a, b).getTime();
        const ca = testWindowClose(k, a).getTime();
        const cb = testWindowClose(k, b).getTime();
        expect(latest).toBe(Math.max(ca, cb));
        expect(latestTestWindowClose(k, b, a).getTime()).toBe(latest);
      }),
      { numRuns: 200 }
    );
  });
});
