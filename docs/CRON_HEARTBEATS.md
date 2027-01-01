# Cron heartbeats (`cron_heartbeats`)

Every scheduled job on PPE records each run in one table, so a job that has stopped
running or keeps failing is visible from the database and from one command, instead of
only in a log file nobody reads.

**Status:** deployed to PPE 2026-12-21 (migration **225**, `8d0f044`); every job, both oracle
shards included, verified writing clean heartbeats.

## 1. The table

**Depends on:** `database/migrations/225-create-cron-heartbeats.sql`.

| Column | Type | Meaning |
|---|---|---|
| `job` | `text` PK | The job key, chosen by the writer (see § 3) |
| `"lastStartedAt"` | `timestamptz` | When the latest run started |
| `"lastSucceededAt"` | `timestamptz` | When a run last finished cleanly |
| `"lastError"` | `text` | The error from the latest *completed* run, or `NULL` if it succeeded |

**Row lifecycle.** Both writers follow it, and the checker relies on it:

| Event | Writes |
|---|---|
| start | `"lastStartedAt" = now()` (inserts the row on a job's first run) |
| success | `"lastSucceededAt" = now()`, `"lastError" = NULL` |
| failure | `"lastError" = <text, capped at 2000 chars>`; `"lastSucceededAt"` untouched |

So `"lastError" IS NOT NULL` means *the most recent completed run failed*, and a run that
started but never finished (killed, hung) shows `"lastStartedAt" > "lastSucceededAt"` with no
error. There is no failure timestamp; `"lastStartedAt"` of a failed run is a close proxy.

## 2. The writers (one per runtime)

**Never fatal.** A heartbeat write that fails (migration not applied, DB unreachable)
prints a warning and is swallowed. The job's own exit status alone decides whether a run
failed. This is also why the code can ship before the migration.

### bash — `database/cron/heartbeat.sh`

Sourced, not executed. Functions `hb_start <job>`, `hb_success <job>`,
`hb_failure <job> <text>`. It reaches the DB through `docker exec cow-postgres psql`, like
the systemd units always have, and passes values as psql variables (`:'job'`, `:'err'`), so
any error text is quoted safely. Override with `COW_PG_CONTAINER` / `COW_PG_USER` /
`COW_PG_DB`.

- **`database/cron/run-sql-job.sh <job> <sql-file>`** wraps one SQL cron step: start →
  `psql -v ON_ERROR_STOP=1 < file` → success, or failure with psql's
  `ERROR/DETAIL/CONTEXT/HINT` lines. Its exit status is psql's exit status.
- **`server/scripts/backfill/oracle-cron.sh`** sources it right after taking the shard
  lock, and records the outcome from an `EXIT` trap (see § 3).

### node — `server/scripts/shared/cronHeartbeat.ts`

`runWithCronHeartbeat(job, fn)`: records the start, runs `fn`, then records success, or a
failure with the thrown error's stack (and re-throws), or a *soft* failure when `fn` returns
`softError` (a pass that completed but found a fault). Uses its own one-connection `pg` pool
from `server/db-config.ts`, not `dbManager`, because `dbManager` logs every failed query and a
missing table is an expected state here. Also exports `recordCronStart` /
`recordCronSuccess` / `recordCronFailure` and the reader `readCronHeartbeats`.

## 3. The jobs

**Depends on:** `server/scripts/shared/cronHeartbeat.ts` → `CRON_JOBS`, `HOURLY_MINUTES`,
`ORACLE_TICK_MINUTES`. Each schedule file points back at its constant.

| Job key | What runs it | Schedule (source of truth) | Expected interval | Counts as success |
|---|---|---|---|---|
| `inactivity-penalty` | `run-sql-job.sh` → `database/cron/expire-stale-streaks.sql` | `cow-maintenance.timer` `*:01` | 60 min | psql exit 0 |
| `study-challenge-expiry` | `run-sql-job.sh` → `database/cron/expire-study-challenges.sql` | same unit, step 2 | 60 min | psql exit 0 |
| `guest-cleanup` | `run-sql-job.sh` → `database/cron/delete-dead-guests.sql` | same unit, step 3 | 60 min | psql exit 0 |
| `arena` | `server/scripts/arena-cron.ts` → `runWithCronHeartbeat` | `cow-arena.timer` `*:06` | 60 min | no throw **and** `stranded = 0` |
| `oracle-backfill.<slug>` (e.g. `oracle-backfill.shard-0-2`) | `server/scripts/backfill/oracle-cron.sh`, or `backfill-router.sh` on a tick that plan credits work ([PLAN_CREDITS_BACKFILL.md](./PLAN_CREDITS_BACKFILL.md)) | PPE user crontab (documented in `oracle-cron.sh`'s CRONTAB block) | 60 min (the slowest crontab form so far) | the tick exits 0: a finished round **or** a deliberate budget park/skip |

Notes:
- **cow-maintenance steps abort the unit on failure.** A failed step exits non-zero, so
  systemd skips the later steps that tick; they go STALE rather than FAILED. See
  [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md) § "Heartbeat".
- **oracle: only lock-holding ticks write.** A tick that finds the shard's previous round
  still running exits before touching the row, so a round longer than the stale threshold
  shows STALE (the hung-session signal). A budget park counts as success, so
  `"lastSucceededAt"` means *the worker is alive and doing what it should*, not *a round
  shipped words*. The gate-failure escalation (≥ `ORACLE_GATE_FAIL_ESCALATE` failed usage
  reads) exits 0 but records a failure through `HB_ERROR`. `DRY_RUN` writes nothing.
- **Manual triggers write nothing.** `server/scripts/arena-tick.ts` and
  `POST /api/arena/admin/tick` (dev and admin use, with `--at` time travel) are not the
  scheduled job and must not make it look healthy.
- **Retiring a job or an oracle shard:** delete its row
  (`DELETE FROM cron_heartbeats WHERE job = '…'`). The checker lists unknown rows as
  UNTRACKED; an old shard key still matches the `oracle-backfill.` prefix and goes STALE.

**Adding a job:** wrap its entry point with the runtime's helper, add a `CRON_JOBS` entry
with its interval constant, comment the schedule file to point at that constant, and add a
row to the table above.

## 4. The checker — `npm run cron:health`

**Depends on:** `server/scripts/check-cron-health.ts`, `server/package.json` →
`cron:health`.

- Dev, from `server/`: `npm run cron:health`. The dev `.env` points at port 5432; the
  `cow-postgres` container publishes **5433** on this box, so use
  `DB_PORT=5433 npm run cron:health`, or run it inside the backend container.
- PPE: `docker exec cow-backend node dist/scripts/check-cron-health.js`. The production
  image has only `dist/` and no `tsx`, so `npm run cron:health` does **not** work inside
  the PPE container.

One read-only `SELECT`. One line per job:

| State | Meaning | Unhealthy? |
|---|---|---|
| OK | last success within the stale threshold | no |
| RUNNING | started since the last success, not finished, still within the threshold. A job that has never succeeded is measured from its latest start, so a first run reads RUNNING, not STALE | no |
| FAILED | `"lastError"` is set | **yes** |
| STALE | no success within `interval × STALE_SLACK_FACTOR (2) + STALE_GRACE_MINUTES (10)` = 2 h 10 m for hourly jobs | **yes** |
| MISSING | a registered job has no row (never ran since migration 225). Every job on dev, which installs no timers | **yes** |
| UNTRACKED | a row whose key is not in `CRON_JOBS` | no (FAILED if it carries an error) |

Exit code: `0` healthy, `1` anything unhealthy (or the read failed), `2` the table does not
exist (migration 225 not applied).

`/deploy` runs it after the containers are up and reports a non-zero result to the user. It
is a report, not a deploy gate.
