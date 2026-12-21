#!/usr/bin/env bash
#
# run-sql-job.sh <job> <sql-file> — run one cron SQL file against the app database
# and record the run in cron_heartbeats (docs/CRON_HEARTBEATS.md).
#
# Called by every ExecStart step of database/cron/cow-maintenance.service.template:
#   inactivity-penalty      expire-stale-streaks.sql
#   study-challenge-expiry  expire-study-challenges.sql
#   guest-cleanup           delete-dead-guests.sql
# The job names are the keys check-cron-health.ts expects
# (server/scripts/shared/cronHeartbeat.ts → CRON_JOBS); rename both together.
#
# WHAT CHANGED FROM THE OLD BARE `psql < file` STEP, AND WHY:
#   * ON_ERROR_STOP=1 is passed on the command line. Without it psql exits 0 after a
#     failed statement (it just prints the ERROR and carries on), so a broken
#     expire-stale-streaks.sql was reported as a SUCCESS to systemd — and would have
#     been recorded as a success here too. delete-dead-guests.sql already set it in-file;
#     the other two did not.
#   * psql's output (stdout + stderr, interleaved as before) is still printed to this
#     script's stdout, which the unit appends to the same log file as before. It is
#     buffered in a temp file first so the error lines can be lifted into "lastError".
#
# EXIT STATUS = psql's exit status, so systemd still sees a failed step as failed.
# The heartbeat writes themselves never change it (heartbeat.sh is never fatal).
set -uo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <job> <sql-file>" >&2
  exit 64
fi
JOB="$1"
SQL_FILE="$2"

# shellcheck source=database/cron/heartbeat.sh
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/heartbeat.sh"

echo "[$(date -uIs)] $JOB: start"
hb_start "$JOB"

OUT="$(mktemp)"
trap 'rm -f "$OUT"' EXIT

if [ ! -r "$SQL_FILE" ]; then
  echo "[$(date -uIs)] $JOB: FAILED — cannot read $SQL_FILE"
  hb_failure "$JOB" "cannot read $SQL_FILE"
  exit 66
fi

docker exec -i "$COW_PG_CONTAINER" \
  psql -X -v ON_ERROR_STOP=1 -U "$COW_PG_USER" -d "$COW_PG_DB" \
  < "$SQL_FILE" > "$OUT" 2>&1
RC=$?
cat "$OUT"

if [ "$RC" -eq 0 ]; then
  hb_success "$JOB"
else
  # The ERROR/FATAL lines (plus psql's DETAIL/CONTEXT follow-ups) are what a human
  # needs; fall back to the tail when the failure was not a psql error at all
  # (e.g. docker could not find the container).
  ERR="$(grep -E '^(psql:.*)?(ERROR|FATAL|DETAIL|CONTEXT|HINT)' "$OUT" | tail -n 8)"
  [ -n "$ERR" ] || ERR="$(tail -n 5 "$OUT")"
  hb_failure "$JOB" "exit $RC: $ERR"
  echo "[$(date -uIs)] $JOB: FAILED (exit $RC)"
fi
exit "$RC"
