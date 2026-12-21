/**
 * cronHeartbeat.ts — the node runtime's writer for cron_heartbeats (migration 225),
 * plus the registry of every scheduled job and how often it is expected to succeed.
 *
 * Docs that depend on this file: docs/CRON_HEARTBEATS.md (design + job table),
 * docs/STREAK_EXPIRATION_CRON.md, docs/ARENA_FEATURE.md § 10.
 *
 * TWO WRITERS, ONE CONTRACT. The bash twin is database/cron/heartbeat.sh (used by the
 * cow-maintenance SQL steps and the oracle backfill). Both follow the same row
 * lifecycle, which check-cron-health.ts relies on:
 *   start    "lastStartedAt"   = now()
 *   success  "lastSucceededAt" = now(), "lastError" = NULL
 *   failure  "lastError"       = text   ("lastSucceededAt" untouched)
 *
 * NEVER FATAL. A heartbeat write that fails (table missing because migration 225 has
 * not run, DB briefly unreachable) is logged and swallowed: monitoring must never be
 * the reason a job fails, and it lets the code ship before the migration.
 *
 * LAYER: script support (outside Controller/Service/DAL — the same footing as
 * arena-tick.ts's direct SQL). It opens its OWN one-connection pool from db-config
 * rather than going through dbManager, because dbManager console.errors every failed
 * query, and a "table does not exist yet" read is an expected state here, not an error.
 */
import pg from 'pg';
import { config } from '../../db-config.js';

/* ── Registry: every scheduled job and its expected interval ──────────────────
 * Each interval MIRRORS a schedule that lives outside TypeScript; the comment on each
 * entry names it, and that schedule file points back here. Change both together.
 */

/** cow-maintenance.timer + cow-arena.timer: `OnCalendar=*:01` / `*:06` (hourly). */
export const HOURLY_MINUTES = 60;

/**
 * The oracle backfill crontab on PPE (documented in the CRONTAB block at the top of
 * server/scripts/backfill/oracle-cron.sh). Its ticks have ranged from every 20 min to
 * hourly; HOURLY is the slowest documented form, so it is the safe expectation. A tick
 * that finds the previous round still holding the shard's lock writes nothing (the
 * running round owns the heartbeat), so a round longer than the stale threshold shows
 * STALE — deliberately: a multi-hour round is the "hung session" this is meant to catch.
 */
export const ORACLE_TICK_MINUTES = 60;

/**
 * A job is STALE when its last success is older than interval × this factor + grace.
 * ×2 tolerates exactly one missed/failed tick (which already shows as FAILED on its
 * own) before staleness is declared; the grace covers run duration and systemd's
 * `Persistent=true` catch-up after a reboot.
 */
export const STALE_SLACK_FACTOR = 2;
export const STALE_GRACE_MINUTES = 10;

export interface CronJobSpec {
  /** Exact job key, OR (when `prefix` is true) a prefix every instance shares. */
  job: string;
  prefix?: boolean;
  intervalMinutes: number;
  /** Where the real schedule lives — printed by the health check. */
  schedule: string;
}

export const CRON_JOBS: readonly CronJobSpec[] = [
  // database/cron/cow-maintenance.service.template, steps 1–3 (run-sql-job.sh <job>)
  { job: 'inactivity-penalty', intervalMinutes: HOURLY_MINUTES, schedule: 'cow-maintenance.timer *:01 → expire-stale-streaks.sql' },
  { job: 'study-challenge-expiry', intervalMinutes: HOURLY_MINUTES, schedule: 'cow-maintenance.timer *:01 → expire-study-challenges.sql' },
  { job: 'guest-cleanup', intervalMinutes: HOURLY_MINUTES, schedule: 'cow-maintenance.timer *:01 → delete-dead-guests.sql' },
  // database/cron/cow-arena.service.template → server/scripts/arena-cron.ts
  { job: 'arena', intervalMinutes: HOURLY_MINUTES, schedule: 'cow-arena.timer *:06 → arena-cron.ts' },
  // One row per worker: oracle-cron.sh writes `oracle-backfill.<slug>` (shard-0-2, …).
  { job: 'oracle-backfill.', prefix: true, intervalMinutes: ORACLE_TICK_MINUTES, schedule: 'PPE crontab → oracle-cron.sh (per shard)' },
];

/** Minutes after which a job with this interval counts as STALE. */
export function staleAfterMinutes(intervalMinutes: number): number {
  return intervalMinutes * STALE_SLACK_FACTOR + STALE_GRACE_MINUTES;
}

/* ── Database access ─────────────────────────────────────────────────────────── */

let pool: pg.Pool | null = null;
function getPool(): pg.Pool {
  if (!pool) pool = new pg.Pool({ ...config, max: 1 });
  return pool;
}

/** Close this module's pool (scripts that exit explicitly need not bother). */
export async function closeCronHeartbeatPool(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}

/** Postgres SQLSTATE for "relation does not exist" — migration 225 not applied yet. */
export const UNDEFINED_TABLE = '42P01';

/** Same cap as heartbeat.sh's HB_MAX_ERROR_CHARS; the full text is in the job's log. */
const MAX_ERROR_CHARS = 2000;

async function write(job: string, sql: string, params: unknown[]): Promise<void> {
  try {
    await getPool().query(sql, params);
  } catch (err: any) {
    console.warn(
      `[${new Date().toISOString()}] WARNING: cron heartbeat for '${job}' not recorded: ${err?.message ?? err}`,
    );
  }
}

export function recordCronStart(job: string): Promise<void> {
  return write(
    job,
    `INSERT INTO cron_heartbeats (job, "lastStartedAt") VALUES ($1, now())
     ON CONFLICT (job) DO UPDATE SET "lastStartedAt" = now()`,
    [job],
  );
}

export function recordCronSuccess(job: string): Promise<void> {
  return write(
    job,
    `INSERT INTO cron_heartbeats (job, "lastSucceededAt") VALUES ($1, now())
     ON CONFLICT (job) DO UPDATE SET "lastSucceededAt" = now(), "lastError" = NULL`,
    [job],
  );
}

export function recordCronFailure(job: string, error: string): Promise<void> {
  return write(
    job,
    `INSERT INTO cron_heartbeats (job, "lastError") VALUES ($1, $2)
     ON CONFLICT (job) DO UPDATE SET "lastError" = EXCLUDED."lastError"`,
    [job, (error || 'unknown error').slice(0, MAX_ERROR_CHARS)],
  );
}

/**
 * Run one scheduled pass with its heartbeat recorded around it.
 *
 * `fn` returns `null` for a clean run, or an error string for a SOFT failure — a pass
 * that completed but detected something wrong (arena-cron's stranded members). A
 * thrown error is recorded and then RE-THROWN, so the caller's own exit-code handling
 * is unchanged; the heartbeat is recorded before the throw propagates.
 */
export async function runWithCronHeartbeat<T>(
  job: string,
  fn: () => Promise<{ result: T; softError: string | null }>,
): Promise<T> {
  await recordCronStart(job);
  let outcome: { result: T; softError: string | null };
  try {
    outcome = await fn();
  } catch (err: any) {
    await recordCronFailure(job, err?.stack || err?.message || String(err));
    throw err;
  }
  if (outcome.softError) {
    await recordCronFailure(job, outcome.softError);
  } else {
    await recordCronSuccess(job);
  }
  return outcome.result;
}

export interface CronHeartbeatRow {
  job: string;
  lastStartedAt: Date | null;
  lastSucceededAt: Date | null;
  lastError: string | null;
}

/**
 * Every heartbeat row, or `null` when the table does not exist yet (migration 225
 * not applied). Any other error is thrown.
 */
export async function readCronHeartbeats(): Promise<CronHeartbeatRow[] | null> {
  try {
    const { rows } = await getPool().query<CronHeartbeatRow>(
      `SELECT job, "lastStartedAt", "lastSucceededAt", "lastError"
         FROM cron_heartbeats
        ORDER BY job`,
    );
    return rows;
  } catch (err: any) {
    if (err?.code === UNDEFINED_TABLE) return null;
    throw err;
  }
}
