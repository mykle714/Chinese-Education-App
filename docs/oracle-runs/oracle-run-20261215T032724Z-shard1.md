# Oracle run 20261215T032724Z (shard 1/2, zh) — ended by guardrail: backup failed

- **Session budget**: weekly_all 15.1% (resets 2026-12-21T01:00Z); five_hour window not open. 0 rounds completed.
- **Guardrail**: §6 stop condition 2 — `server/scripts/backfill/backup-det.sh s12` failed with `No such container: cow-postgres`. The `cow-ppe` compose project (cow-backend, cow-postgres) was stopped and destroyed at 2026-12-15T03:27:05Z, the same second the round started (probably a deploy). Nothing was restarted by this round.
- **Backup**: none. The failed 20-byte output file was deleted.
- **Words / scripts / promotions**: none. The planner was never run and nothing was written to the database.
- **Content-policy drops**: 0.
- **Follow-up**: confirm `cow-postgres` is back up (`docker ps | grep cow`). The next cron tick retries on its own.
