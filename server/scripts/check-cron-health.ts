/**
 * check-cron-health.ts — read-only health report over cron_heartbeats (migration 225).
 *
 * Docs: docs/CRON_HEARTBEATS.md (states, thresholds, how /deploy uses it).
 * Registry + thresholds: server/scripts/shared/cronHeartbeat.ts → CRON_JOBS,
 * staleAfterMinutes.
 *
 * Usage:
 *   npm run cron:health                                    (dev, from server/)
 *   docker exec cow-backend node dist/scripts/check-cron-health.js   (PPE)
 *
 * One line per job, with one of these states:
 *   OK        last run succeeded within the job's stale threshold
 *   RUNNING   a run has started since the last success and has not finished yet
 *             (healthy until it outlives the stale threshold)
 *   FAILED    the most recent completed run recorded an error ("lastError")
 *   STALE     no success within intervalMinutes × STALE_SLACK_FACTOR + grace
 *   MISSING   a registered job has no row at all (never ran since migration 225 —
 *             expected on dev, which installs no timers)
 *   UNTRACKED a row whose job is not in CRON_JOBS (e.g. a retired oracle shard);
 *             reported, not judged, unless it carries an error
 *
 * Exit code: 0 all healthy · 1 something FAILED/STALE/MISSING · 2 the table does not
 * exist (migration 225 not applied). Strictly read-only: one SELECT.
 */
import {
  CRON_JOBS,
  CronHeartbeatRow,
  CronJobSpec,
  closeCronHeartbeatPool,
  readCronHeartbeats,
  staleAfterMinutes,
} from './shared/cronHeartbeat.js';

type State = 'OK' | 'RUNNING' | 'FAILED' | 'STALE' | 'MISSING' | 'UNTRACKED';
const UNHEALTHY: ReadonlySet<State> = new Set(['FAILED', 'STALE', 'MISSING']);

interface Report {
  job: string;
  state: State;
  lastSuccessAge: string;
  staleAfter: string;
  detail: string;
}

/** "3h 12m" / "45m" / "2d 4h" — a compact age for a fixed-width table. */
function formatMinutes(min: number): string {
  if (min < 60) return `${Math.round(min)}m`;
  if (min < 48 * 60) return `${Math.floor(min / 60)}h ${Math.round(min % 60)}m`;
  return `${Math.floor(min / 1440)}d ${Math.floor((min % 1440) / 60)}h`;
}

function minutesSince(d: Date | null, now: Date): number | null {
  return d ? (now.getTime() - new Date(d).getTime()) / 60000 : null;
}

/** First line of the error, trimmed — the full text is in the row and the job's log. */
function errorSummary(err: string): string {
  const line = err.split('\n').find((l) => l.trim()) ?? err;
  return line.length > 140 ? `${line.slice(0, 137)}...` : line;
}

function judge(row: CronHeartbeatRow, spec: CronJobSpec | undefined, now: Date): Report {
  const successAge = minutesSince(row.lastSucceededAt, now);
  const lastSuccessAge = successAge === null ? 'never' : `${formatMinutes(successAge)} ago`;

  if (!spec) {
    return {
      job: row.job,
      state: row.lastError ? 'FAILED' : 'UNTRACKED',
      lastSuccessAge,
      staleAfter: '-',
      detail: row.lastError ? errorSummary(row.lastError) : 'not in CRON_JOBS — retired job? delete the row',
    };
  }

  const limit = staleAfterMinutes(spec.intervalMinutes);
  const staleAfter = formatMinutes(limit);
  // A start newer than the last success, with no error, is a run still in progress.
  const running =
    !row.lastError &&
    row.lastStartedAt !== null &&
    (row.lastSucceededAt === null || new Date(row.lastStartedAt) > new Date(row.lastSucceededAt));

  // FAILED outranks STALE: the error text is the more useful thing to print.
  if (row.lastError) {
    return { job: row.job, state: 'FAILED', lastSuccessAge, staleAfter, detail: errorSummary(row.lastError) };
  }
  const startAge = minutesSince(row.lastStartedAt, now);
  // A job that has never succeeded is judged from its latest start instead: without
  // this, every job's first run (right after a deploy, or a new oracle shard) reads
  // STALE "never finished" seconds after it starts. Once that start is older than
  // the limit with still no success, it is STALE as usual.
  const ageForStaleness = successAge ?? startAge;
  if (ageForStaleness === null || ageForStaleness > limit) {
    const detail = running
      ? `started ${formatMinutes(startAge ?? 0)} ago and never finished (hung or killed?)`
      : `no success within ${staleAfter} (${spec.schedule})`;
    return { job: row.job, state: 'STALE', lastSuccessAge, staleAfter, detail };
  }
  return {
    job: row.job,
    state: running ? 'RUNNING' : 'OK',
    lastSuccessAge,
    staleAfter,
    detail: running ? `in progress (started ${formatMinutes(startAge ?? 0)} ago)` : '',
  };
}

function specFor(job: string): CronJobSpec | undefined {
  return CRON_JOBS.find((s) => (s.prefix ? job.startsWith(s.job) : job === s.job));
}

async function main(): Promise<number> {
  const rows = await readCronHeartbeats();
  if (rows === null) {
    console.error('cron:health — table cron_heartbeats does not exist (migration 225 not applied). Nothing to check.');
    return 2;
  }

  const now = new Date();
  const reports: Report[] = rows.map((r) => judge(r, specFor(r.job), now));

  // Registered jobs with no row at all. A prefix spec (oracle shards) needs at least one.
  for (const spec of CRON_JOBS) {
    const present = rows.some((r) => (spec.prefix ? r.job.startsWith(spec.job) : r.job === spec.job));
    if (!present) {
      reports.push({
        job: spec.prefix ? `${spec.job}*` : spec.job,
        state: 'MISSING',
        lastSuccessAge: 'never',
        staleAfter: formatMinutes(staleAfterMinutes(spec.intervalMinutes)),
        detail: `no heartbeat row yet (${spec.schedule})`,
      });
    }
  }
  reports.sort((a, b) => a.job.localeCompare(b.job));

  const w = {
    job: Math.max(3, ...reports.map((r) => r.job.length)),
    state: 9,
    age: Math.max(12, ...reports.map((r) => r.lastSuccessAge.length)),
    stale: 11,
  };
  console.log(
    `${'JOB'.padEnd(w.job)}  ${'STATE'.padEnd(w.state)}  ${'LAST SUCCESS'.padEnd(w.age)}  ${'STALE AFTER'.padEnd(w.stale)}  DETAIL`,
  );
  for (const r of reports) {
    console.log(
      `${r.job.padEnd(w.job)}  ${r.state.padEnd(w.state)}  ${r.lastSuccessAge.padEnd(w.age)}  ${r.staleAfter.padEnd(w.stale)}  ${r.detail}`,
    );
  }

  const unhealthy = reports.filter((r) => UNHEALTHY.has(r.state));
  console.log(
    unhealthy.length === 0
      ? `\ncron:health — all ${reports.length} job(s) healthy.`
      : `\ncron:health — ${unhealthy.length} UNHEALTHY: ${unhealthy.map((r) => `${r.job} (${r.state})`).join(', ')}`,
  );
  return unhealthy.length === 0 ? 0 : 1;
}

main()
  .then(async (code) => {
    await closeCronHeartbeatPool();
    process.exit(code);
  })
  .catch(async (err) => {
    console.error('cron:health — could not read cron_heartbeats:', err?.message ?? err);
    await closeCronHeartbeatPool().catch(() => {});
    process.exit(1);
  });
