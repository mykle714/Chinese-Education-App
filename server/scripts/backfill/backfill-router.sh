#!/usr/bin/env bash
#
# Backfill router — each cron tick, decide who works this shard: plan API credits or the
# oracle. Credits go first, because they expire unused; the oracle takes every tick they
# do not.
#
# LAYER: data-enrichment (backfill) invocation shim, in front of oracle-cron.sh.
#
# NO ROW IS EVER WORKED BY BOTH. A shard's rows belong to whoever holds its lock
# (/tmp/oracle-backfill.<slug>.lock). This script takes that SAME lock for a credits
# round, so oracle-cron.sh cannot start on the shard meanwhile, and the other way round.
#
# SIDE BY SIDE. A second lock lets only one shard at a time use credits. The others run
# the oracle, whose weekly allowance also expires unused.
#
# The credits round is a separate process (credits-round.js through run-ppe.sh) because
# oracle mode overwrites ANTHROPIC_API_KEY and oracle-cron.sh unsets it.
#
# With BACKFILL_CREDITS_RENEWAL_DAY unset in the repo-root .env, this is oracle-cron.sh.
#
# USAGE: the same environment as oracle-cron.sh (SHARD, ORACLE_ROLE, ORACLE_LANGS,
# DRY_RUN, …), which is passed through. In the crontab, replace only the script's name:
#   17,37,57 * * * * SHARD=0/2 ORACLE_LANGS=zh ORACLE_MAX_UTILIZATION=90 .../backfill-router.sh
#
# Referenced by: docs/PLAN_CREDITS_BACKFILL.md.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$HERE/../../.." && pwd)"
LOG_DIR="$REPO_ROOT/server/logs"
LOCK_DIR="${BACKFILL_LOCK_DIR:-/tmp}"   # overridden only by tests
mkdir -p "$LOG_DIR"

SHARD="${SHARD:-}"
SLUG="solo"
RESUME_FILE="$LOG_DIR/oracle-resume.md"
if [[ -n "$SHARD" ]]; then
  # A malformed SHARD is oracle-cron.sh's error to report.
  [[ "$SHARD" =~ ^[0-9]+/[0-9]+$ ]] || exec "$HERE/oracle-cron.sh"
  SLUG="shard-${SHARD//\//-}"
  RESUME_FILE="$LOG_DIR/oracle-resume.$SLUG.md"
fi
RUN_LOG="$LOG_DIR/credits-round.$SLUG.log"
log() { echo "[$(date -uIs)] $SLUG: $*" >> "$RUN_LOG"; }

# Hand the tick to the oracle, releasing any lock held here first so it can take it.
run_oracle() {
  exec 8>&- 9>&-
  exec "$HERE/oracle-cron.sh"
}

# Read one setting without leaking the rest of .env into the oracle's environment.
RENEWAL_DAY="$( [[ -f "$REPO_ROOT/.env" ]] && set -a && . "$REPO_ROOT/.env" >/dev/null 2>&1; printf '%s' "${BACKFILL_CREDITS_RENEWAL_DAY:-}" )" || RENEWAL_DAY=""
[[ -n "$RENEWAL_DAY" ]] || run_oracle

# Credits rounds are zh only (Spanish is paused, and its words need a person's approval).
[[ -z "${ORACLE_LANGS:-}" || ",${ORACLE_LANGS// /}," == *,zh,* ]] || run_oracle

# A parked oracle round still owns its half-finished batch.
[[ ! -e "$RESUME_FILE" ]] || run_oracle

exec 9>"$LOCK_DIR/oracle-backfill.$SLUG.lock"
if ! flock -n 9; then
  log "previous round still running (lock held) — skipping tick."
  exit 0
fi
exec 8>"$LOCK_DIR/backfill-credits.lock"
flock -n 8 || run_oracle      # another shard is on credits

# cron's PATH has neither node nor npx (same fix as oracle-cron.sh).
NVM_BIN="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1 || true)"
export PATH="$HOME/.local/bin${NVM_BIN:+:$NVM_BIN}:$PATH"

ARGS=()
[[ -z "$SHARD" ]] || ARGS+=("--shard=$SHARD")
[[ -z "${ORACLE_ROLE:-}" ]] || ARGS+=("--role=$ORACLE_ROLE")
if [[ -n "${DRY_RUN:-}" ]]; then
  "$HERE/run-ppe.sh" scripts/backfill/credits-round.js ${ARGS[@]+"${ARGS[@]}"} --dry-run || true
  run_oracle
fi

STARTED="$(date +%s)"
RC=0
env -u BACKFILL_ORACLE "$HERE/run-ppe.sh" scripts/backfill/credits-round.js ${ARGS[@]+"${ARGS[@]}"} >> "$RUN_LOG" 2>&1 || RC=$?

case "$RC" in
  0)
    log "credits round finished in $(( $(date +%s) - STARTED ))s"
    # This tick did the shard's work, so keep its heartbeat fresh (docs/CRON_HEARTBEATS.md).
    . "$REPO_ROOT/database/cron/heartbeat.sh"
    hb_start "oracle-backfill.$SLUG"
    hb_success "oracle-backfill.$SLUG"
    exit 0 ;;
  10) ;;                                             # nothing for credits to do
  75) log "stopped at the credit budget — handing over to the oracle" ;;
  *)  log "credits round FAILED (exit $RC) — handing over to the oracle"
      echo "⚠️  backfill-router ($SLUG): credits round failed (exit $RC), see $RUN_LOG" >&2 ;;
esac
run_oracle
