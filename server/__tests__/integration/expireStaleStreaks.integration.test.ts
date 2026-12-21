import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { STREAK_CONFIG } from '../../constants.js';
import { dbStreakToday, describeDb, resetBetweenTests, sql } from './harness/db.js';
import { createUser, createUserLanguage } from './harness/fixtures.js';

/**
 * The hourly inactivity-penalty cron, run as the ACTUAL SQL file PPE runs
 * (database/cron/expire-stale-streaks.sql, via database/cron/run-sql-job.sh there),
 * against seeded user_languages rows. Rules under test — docs/STREAK_EXPIRATION_CRON.md
 * and the header of the SQL file:
 *
 *   • escalating penalty by consecutive missed day: 3, 15, 30, 60, 90, 120, then the
 *     whole remainder at day 7+;
 *   • floored at the balance's 24 h (1440) checkpoint; under 1440 it can reach 0;
 *   • the streak breaks on a missed day even when the checkpoint absorbs the penalty;
 *   • per (user, language) (migration 130);
 *   • at most once per local day (lastPenaltyDate guard);
 *   • never touches lifetimeMinutesEarned.
 *
 * The SQL reads now(), so dates are seeded RELATIVE to the database's own "today"
 * (dbStreakToday — the 04:00-bounded local day), never to the JS clock.
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CRON_SQL = readFileSync(path.resolve(HERE, '../../../database/cron/expire-stale-streaks.sql'), 'utf8');

/** Run the cron file exactly as written (its own BEGIN/COMMIT included). */
async function runCron(): Promise<void> {
  await sql(CRON_SQL);
}

/** 'YYYY-MM-DD' `n` days before `day` (pure calendar arithmetic, no timezone). */
function daysBefore(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

interface LanguageRow {
  totalMinutePoints: number;
  lifetimeMinutesEarned: number;
  currentStreak: number;
  lastStreakDate: string | null;
  lastPenaltyDate: string | null;
}

async function readLanguage(userId: string, language = 'zh'): Promise<LanguageRow> {
  const [row] = await sql<LanguageRow>(
    `SELECT "totalMinutePoints", "lifetimeMinutesEarned", "currentStreak",
            to_char("lastStreakDate", 'YYYY-MM-DD')  AS "lastStreakDate",
            to_char("lastPenaltyDate", 'YYYY-MM-DD') AS "lastPenaltyDate"
       FROM user_languages WHERE "userId" = $1 AND language = $2`,
    [userId, language],
  );
  return row;
}

async function readLedger(userId: string, language = 'zh') {
  return sql<{ day: string; minutesEarned: number; penaltyMinutes: number }>(
    `SELECT to_char("streakDate", 'YYYY-MM-DD') AS day, "minutesEarned", "penaltyMinutes"
       FROM userminutepoints WHERE "userId" = $1 AND language = $2 ORDER BY "streakDate"`,
    [userId, language],
  );
}

/** A zh learner whose last 3-minute day was `missedDays + 1` days ago (tier = missedDays). */
async function seedLapsed(opts: { missedDays: number; balance: number; streak?: number; timezone?: string }) {
  const user = await createUser({ timezone: opts.timezone ?? 'UTC' });
  const today = await dbStreakToday(opts.timezone ?? 'UTC');
  await createUserLanguage({
    userId: user.id,
    totalMinutePoints: opts.balance,
    lifetimeMinutesEarned: 9999,
    currentStreak: opts.streak ?? 12,
    lastStreakDate: daysBefore(today, opts.missedDays + 1),
  });
  return { userId: user.id, today };
}

describeDb('database/cron/expire-stale-streaks.sql (real SQL)', () => {
  resetBetweenTests();

  it('keeps its schedule in sync with STREAK_CONFIG.PENALTY_SCHEDULE_MINUTES', () => {
    // The SQL file says "Keep this schedule in sync with STREAK_CONFIG..." — enforce it.
    expect(STREAK_CONFIG.PENALTY_SCHEDULE_MINUTES.slice(0, 6)).toEqual([3, 15, 30, 60, 90, 120]);
    expect(STREAK_CONFIG.CHECKPOINT_MINUTES).toBe(1440);
  });

  it.each([
    [1, 3],
    [2, 15],
    [3, 30],
    [4, 60],
    [5, 90],
    [6, 120],
  ])('tier %i (missed days) debits %i minutes, breaks the streak and stamps the missed day', async (tier, penalty) => {
    const { userId, today } = await seedLapsed({ missedDays: tier, balance: 1000 });
    await runCron();

    expect(await readLanguage(userId)).toEqual({
      totalMinutePoints: 1000 - penalty,
      lifetimeMinutesEarned: 9999, // gross is monotonic: never debited
      currentStreak: 0,
      lastStreakDate: daysBefore(today, tier + 1), // the cron never moves it
      lastPenaltyDate: today,
    });
    expect(await readLedger(userId)).toEqual([{ day: daysBefore(today, 1), minutesEarned: 0, penaltyMinutes: penalty }]);
  });

  it('tier 7+ takes everything remaining when the balance is under the first checkpoint', async () => {
    const { userId } = await seedLapsed({ missedDays: 9, balance: 1000 });
    await runCron();
    const row = await readLanguage(userId);
    expect(row.totalMinutePoints).toBe(0);
    expect(row.lifetimeMinutesEarned).toBe(9999);
  });

  it('escalates day by day: 3+15+30+60+90+120 over six ticks, then the remainder on day 7', async () => {
    const { userId } = await seedLapsed({ missedDays: 1, balance: 1000 });
    const balances: number[] = [];
    for (let day = 1; day <= 7; day++) {
      await runCron();
      balances.push((await readLanguage(userId)).totalMinutePoints);
      // Simulate the next local day without moving now(): age both reference dates
      // by one day, which is exactly what tomorrow's tick would see.
      await sql(
        `UPDATE user_languages SET "lastStreakDate" = "lastStreakDate" - 1, "lastPenaltyDate" = "lastPenaltyDate" - 1 WHERE "userId" = $1`,
        [userId],
      );
      await sql(`UPDATE userminutepoints SET "streakDate" = "streakDate" - 1 WHERE "userId" = $1`, [userId]);
    }
    expect(balances).toEqual([997, 982, 952, 892, 802, 682, 0]);
    expect((await readLedger(userId)).map((r) => r.penaltyMinutes)).toEqual([3, 15, 30, 60, 90, 120, 682]);
  });

  it('floors at the 1440 checkpoint and stamps only the minutes actually removed', async () => {
    const { userId, today } = await seedLapsed({ missedDays: 3, balance: 1450 }); // tier 3 = 30, floor 1440
    await runCron();
    expect((await readLanguage(userId)).totalMinutePoints).toBe(1440);
    expect(await readLedger(userId)).toEqual([{ day: daysBefore(today, 1), minutesEarned: 0, penaltyMinutes: 10 }]);
  });

  it('tier 7+ above a checkpoint stops at the HIGHEST checkpoint under the balance (3300 → 2880)', async () => {
    const { userId } = await seedLapsed({ missedDays: 8, balance: 3300 });
    await runCron();
    expect((await readLanguage(userId)).totalMinutePoints).toBe(2880);
  });

  it('a balance sitting ON a checkpoint loses nothing, writes no ledger row, but STILL breaks the streak', async () => {
    const { userId, today } = await seedLapsed({ missedDays: 2, balance: 1440, streak: 30 });
    await runCron();
    const row = await readLanguage(userId);
    expect(row.totalMinutePoints).toBe(1440);
    expect(row.currentStreak).toBe(0);
    expect(row.lastPenaltyDate).toBe(today);
    expect(await readLedger(userId)).toEqual([]);
  });

  it('adds to an existing ledger row for the missed day (sub-threshold minutes earned that day)', async () => {
    const { userId, today } = await seedLapsed({ missedDays: 1, balance: 500 });
    await sql(
      `INSERT INTO userminutepoints ("userId", "streakDate", language, "minutesEarned", "penaltyMinutes") VALUES ($1, $2, 'zh', 2, 0)`,
      [userId, daysBefore(today, 1)],
    );
    await runCron();
    expect(await readLedger(userId)).toEqual([{ day: daysBefore(today, 1), minutesEarned: 2, penaltyMinutes: 3 }]);
  });

  it('applies at most once per local day: a second tick the same day is a no-op', async () => {
    const { userId } = await seedLapsed({ missedDays: 4, balance: 1000 });
    await runCron();
    await runCron();
    expect((await readLanguage(userId)).totalMinutePoints).toBe(940);
    expect((await readLedger(userId))[0].penaltyMinutes).toBe(60);
  });

  it('leaves alone: yesterday-studied, never-studied (NULL lastStreakDate) and zero-balance languages', async () => {
    const today = await dbStreakToday();
    const studiedYesterday = await createUser();
    await createUserLanguage({ userId: studiedYesterday.id, totalMinutePoints: 100, currentStreak: 4, lastStreakDate: daysBefore(today, 1) });
    const neverStudied = await createUser();
    await createUserLanguage({ userId: neverStudied.id, totalMinutePoints: 100, currentStreak: 0, lastStreakDate: null });
    const broke = await createUser();
    await createUserLanguage({ userId: broke.id, totalMinutePoints: 0, currentStreak: 0, lastStreakDate: daysBefore(today, 5) });

    await runCron();

    expect(await readLanguage(studiedYesterday.id)).toMatchObject({ totalMinutePoints: 100, currentStreak: 4, lastPenaltyDate: null });
    expect(await readLanguage(neverStudied.id)).toMatchObject({ totalMinutePoints: 100, lastPenaltyDate: null });
    expect(await readLanguage(broke.id)).toMatchObject({ totalMinutePoints: 0, lastPenaltyDate: null });
    expect(await sql(`SELECT 1 FROM userminutepoints`)).toEqual([]);
  });

  it('is per (user, language): a lapsed zh track is debited while a kept-up second language is not', async () => {
    const { userId, today } = await seedLapsed({ missedDays: 2, balance: 1000 });
    // Second language: a fixture row only (Spanish is paused; nothing Spanish-specific runs).
    await createUserLanguage({ userId, language: 'es', totalMinutePoints: 200, currentStreak: 7, lastStreakDate: today });

    await runCron();

    expect((await readLanguage(userId, 'zh')).totalMinutePoints).toBe(985);
    expect(await readLanguage(userId, 'es')).toMatchObject({ totalMinutePoints: 200, currentStreak: 7, lastPenaltyDate: null });
    expect(await readLedger(userId, 'es')).toEqual([]);
  });

  it('uses the USER\'s local 04:00 day, not UTC (UTC+14 learner)', async () => {
    const tz = 'Pacific/Kiritimati';
    const { userId, today } = await seedLapsed({ missedDays: 1, balance: 100, timezone: tz });
    await runCron();
    const row = await readLanguage(userId);
    expect(row.totalMinutePoints).toBe(97);
    expect(row.lastPenaltyDate).toBe(today); // the learner's local day
  });
});
