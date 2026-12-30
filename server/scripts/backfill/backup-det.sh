#!/usr/bin/env bash
#
# Snapshot the dictionary-entry tables from the PPE database.
#
# LAYER: data-enrichment (backfill) safety net.
#
# WHY: enrichment now writes directly to PPE (the old dev → PPE data-deploy review
# gate is retired), so a bad run reaches learners immediately with no staging copy
# to fall back on. Every oracle-backfill run takes one of these FIRST.
#
# Dumps dictionaryentries_zh and dictionaryentries_es to
# server/backups/det-<UTC timestamp>.sql.gz.
#
# RESTORE (destructive — read before running):
#   gunzip -c server/backups/det-<ts>.sql.gz \
#     | docker exec -i cow-postgres psql -U cow_user -d cow_db
#
# USAGE: scripts/backfill/backup-det.sh [label]
# Referenced by: .claude/commands/oracle-backfill.md
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
LABEL="${1:-}"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="$REPO_ROOT/server/backups"
OUT="$OUT_DIR/det-${TS}${LABEL:+-$LABEL}.sql.gz"

mkdir -p "$OUT_DIR"

echo "📦 Dumping det tables from cow-postgres ..."
# --clean --if-exists so the dump is directly replayable over an existing DB.
docker exec cow-postgres pg_dump \
  -U cow_user -d cow_db \
  --clean --if-exists \
  -t dictionaryentries_zh \
  -t dictionaryentries_es \
  | gzip > "$OUT"

# pipefail makes a pg_dump failure fatal, but an empty/truncated file is still
# possible if the container died mid-stream — check the artifact is plausible.
SIZE=$(stat -c%s "$OUT")
if [[ "$SIZE" -lt 100000 ]]; then
  echo "❌ Backup looks truncated (${SIZE} bytes): $OUT" >&2
  exit 1
fi

echo "✅ Backup written: $OUT ($(numfmt --to=iec "$SIZE"))"

# ── retention ────────────────────────────────────────────────────────────────
# Unattended rounds (oracle-cron.sh) take a dump every run, so without pruning the
# directory grows ~17 MB/round forever. Keep only the newest DET_BACKUP_KEEP (default 1).
#
# Rotation covers EVERY det-*.sql.gz, labeled ones included: the skill passes a label on
# every routine round ("-oracle-run", "-prepass-round3", ...), so exempting labeled dumps
# would exempt essentially all of them and prune nothing. If you need a dump to survive,
# move it out of this directory (a copy named round-* here lasts only until 10 newer exist).
#
# ⚠️ KEEP=1 means the surviving dump is the state before the MOST RECENT round only. A bad
# round not caught before the next one starts has its pre-image deleted, and the corruption
# is baked into the only remaining copy. With parallel workers this is sharper still: two
# workers backing up in the same hour leave only the second one's dump.
KEEP="${DET_BACKUP_KEEP:-1}"
mapfile -t ROTATING < <(ls -1t "$OUT_DIR"/det-*.sql.gz 2>/dev/null || true)
if (( ${#ROTATING[@]} > KEEP )); then
  for old in "${ROTATING[@]:$KEEP}"; do
    rm -f -- "$old"
    echo "🧹 Pruned old backup: $(basename "$old")"
  done
fi

# Oracle rounds copy their dump to round-<UTC timestamp>.shard-<n>-<of>.sql.gz so it outlives
# the KEEP=1 rotation above. Those copies are ~80 MB each and a few dozen are made per day, so
# they get their own limit: the newest ROUND_BACKUP_KEEP (default 10), counted across both
# shards. Sorted by NAME, not mtime: the timestamp in it survives a copy or a touch. A round
# makes its copy after this script returns, so one extra can exist until the next backup.
# current-round.* and any other file here are never pruned.
ROUND_KEEP="${ROUND_BACKUP_KEEP:-10}"
mapfile -t ROUND_COPIES < <(ls -1 "$OUT_DIR"/round-*.sql.gz 2>/dev/null | sort -r || true)
if (( ${#ROUND_COPIES[@]} > ROUND_KEEP )); then
  for old in "${ROUND_COPIES[@]:$ROUND_KEEP}"; do
    rm -f -- "$old"
    echo "🧹 Pruned old round copy: $(basename "$old")"
  done
fi

echo "$OUT"
