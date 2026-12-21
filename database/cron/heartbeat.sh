#!/usr/bin/env bash
#
# heartbeat.sh — the bash runtime's ONE writer for the cron_heartbeats table
# (migration 225, docs/CRON_HEARTBEATS.md). SOURCE it; do not execute it.
#
#   . database/cron/heartbeat.sh
#   hb_start   <job>
#   hb_success <job>
#   hb_failure <job> <error text>
#
# Callers:
#   database/cron/run-sql-job.sh          the cow-maintenance SQL steps
#   server/scripts/backfill/oracle-cron.sh the oracle backfill workers
# The node runtime's twin is server/scripts/shared/cronHeartbeat.ts — keep the row
# lifecycle below identical in both.
#
# ROW LIFECYCLE (the reader, server/scripts/check-cron-health.ts, relies on it):
#   start    "lastStartedAt"   = now()
#   success  "lastSucceededAt" = now(), "lastError" = NULL
#   failure  "lastError"       = text   ("lastSucceededAt" untouched)
#
# NEVER FATAL. A heartbeat is monitoring, not the job: if the write fails (the
# container is down, migration 225 has not run yet, a typo in the password) the
# helper prints one WARNING to stderr and returns 0, so the job's own exit status is
# the only thing that decides whether the run failed. That is also what lets this
# code ship before the migration.
#
# HOW IT REACHES THE DB. `docker exec` into the Postgres container, exactly like the
# systemd units' own psql steps — no host psql or password needed. The values travel
# as psql variables and are interpolated with :'name', which psql quotes as a
# literal, so arbitrary error text (quotes, newlines) is safe.
#   COW_PG_CONTAINER  default cow-postgres
#   COW_PG_USER       default cow_user
#   COW_PG_DB         default cow_db

COW_PG_CONTAINER="${COW_PG_CONTAINER:-cow-postgres}"
COW_PG_USER="${COW_PG_USER:-cow_user}"
COW_PG_DB="${COW_PG_DB:-cow_db}"

# Error text is capped so one pathological failure (a whole stack trace, a psql dump)
# cannot bloat the row; the full text is always in the job's own log.
HB_MAX_ERROR_CHARS=2000

# _hb_write <job> <sql> [err] — run one heartbeat statement; warn, never fail.
_hb_write() {
  local job="$1" sql="$2" err="${3:-}" out
  if ! out="$(printf '%s\n' "$sql" | docker exec -i "$COW_PG_CONTAINER" \
        psql -X -q -v ON_ERROR_STOP=1 -U "$COW_PG_USER" -d "$COW_PG_DB" \
        -v job="$job" -v err="${err:0:$HB_MAX_ERROR_CHARS}" 2>&1)"; then
    echo "[$(date -uIs)] WARNING: cron heartbeat for '$job' not recorded: ${out//$'\n'/ }" >&2
  fi
  return 0
}

hb_start() {
  _hb_write "$1" "$(cat <<'SQL'
INSERT INTO cron_heartbeats (job, "lastStartedAt") VALUES (:'job', now())
ON CONFLICT (job) DO UPDATE SET "lastStartedAt" = now();
SQL
)"
}

hb_success() {
  _hb_write "$1" "$(cat <<'SQL'
INSERT INTO cron_heartbeats (job, "lastSucceededAt") VALUES (:'job', now())
ON CONFLICT (job) DO UPDATE SET "lastSucceededAt" = now(), "lastError" = NULL;
SQL
)"
}

hb_failure() {
  _hb_write "$1" "$(cat <<'SQL'
INSERT INTO cron_heartbeats (job, "lastError") VALUES (:'job', :'err')
ON CONFLICT (job) DO UPDATE SET "lastError" = EXCLUDED."lastError";
SQL
)" "${2:-unknown error}"
}
