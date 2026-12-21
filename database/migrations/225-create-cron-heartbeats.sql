-- Migration 225: cron_heartbeats — one row per scheduled job, so a stale or failing
-- cron is visible in the database instead of only in a log file nobody reads.
--
-- Design: docs/CRON_HEARTBEATS.md (owner approved the table + the /deploy check, 2026-12-20).
-- Writers (one shared helper per runtime — never a copy-pasted upsert):
--   bash  database/cron/heartbeat.sh → hb_start / hb_success / hb_failure
--         (used by database/cron/run-sql-job.sh for the cow-maintenance SQL steps,
--          and by server/scripts/backfill/oracle-cron.sh for the oracle backfill)
--   node  server/scripts/shared/cronHeartbeat.ts → runWithCronHeartbeat
--         (used by server/scripts/arena-cron.ts)
-- Reader: server/scripts/check-cron-health.ts (`npm run cron:health`), which flags a job
--         STALE when it has not succeeded within its expected interval × slack, and
--         FAILED when its latest run recorded an error.
--
-- ROW LIFECYCLE (the writers' contract — the reader relies on it):
--   start    "lastStartedAt"   = now()                (insert the row on first run)
--   success  "lastSucceededAt" = now(), "lastError" = NULL
--   failure  "lastError"       = the error text       ("lastSucceededAt" untouched)
-- So "lastError" IS NOT NULL means "the most recent completed run failed", and a run
-- that started but never finished (killed, hung) shows "lastStartedAt" > "lastSucceededAt"
-- with no error until it goes stale.
--
-- `job` is a free-text key chosen by the writer (e.g. 'inactivity-penalty', 'arena',
-- 'oracle-backfill.shard-0-2'); the expected intervals live in code next to the
-- schedules, not here, so adding a job needs no migration.
--
-- Writers tolerate this table being absent (they warn and carry on), so the code may
-- ship before or after this migration. Idempotent.

CREATE TABLE IF NOT EXISTS cron_heartbeats (
  job               text PRIMARY KEY,
  "lastStartedAt"   timestamptz,
  "lastSucceededAt" timestamptz,
  "lastError"       text
);

COMMENT ON TABLE cron_heartbeats IS
  'One row per scheduled job: last start / last success / last error. Written by database/cron/heartbeat.sh and server/scripts/shared/cronHeartbeat.ts; read by server/scripts/check-cron-health.ts.';
