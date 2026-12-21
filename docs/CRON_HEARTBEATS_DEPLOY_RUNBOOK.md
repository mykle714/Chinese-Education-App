# ⚠️ TEMPORARY — Cron heartbeats deploy runbook

> **Delete this file once verified on PPE** (and move its row in
> [DEPLOY_RUNBOOKS.md](./DEPLOY_RUNBOOKS.md) to the history).
>
> **Status: DEPLOYED 2026-12-21** (`8d0f044`; 225 applied by hand before the rebuild,
> `install-timers.sh` re-run). V1, V2, V5 passed; V3/V4 passed for `arena`, `guest-cleanup`,
> `inactivity-penalty`, `study-challenge-expiry`. **Still open:** the `oracle-backfill.shard-…`
> rows (MISSING until each shard starts a round on the new `oracle-cron.sh`).

Design: [CRON_HEARTBEATS.md](./CRON_HEARTBEATS.md). Ships migration **225**
(`cron_heartbeats`), the bash helper `database/cron/heartbeat.sh` + wrapper
`database/cron/run-sql-job.sh`, a rewritten `cow-maintenance.service.template`, the
heartbeat in `server/scripts/arena-cron.ts` and `server/scripts/backfill/oracle-cron.sh`, and
the checker `server/scripts/check-cron-health.ts`.

## Why this is nonstandard

A unit-template change is **not rolled out by `git pull`**: PPE keeps running the old
rendered `~/.config/systemd/user/cow-maintenance.service` until
`database/cron/install-timers.sh` is re-run. `/deploy` already runs it every deploy; this
runbook exists so nobody skips it, and to give the verification.

The PPE **crontab does not change.** The oracle lines call `oracle-cron.sh` by path, so the
pull alone updates it.

## Step order

All steps are additive. No step depends on another for safety, because every writer
tolerates a missing table (it logs `WARNING: cron heartbeat for '…' not recorded` and the
job runs normally). The order below just avoids those warnings.

1. **Pre-check: the PPE checkout is not ahead of origin on oracle-cron.sh.** Oracle cron
   fixes are sometimes committed on PPE.
   ```bash
   cd ~/vocabulary-app && git fetch && git log --oneline origin/main..HEAD -- server/scripts/backfill/oracle-cron.sh
   ```
   Expected: no output. Otherwise rebase those commits onto origin/main and push before
   pulling.
2. **Normal `/deploy`**: pull, rebuild the containers (the new `dist/scripts/arena-cron.js`
   and `dist/scripts/check-cron-health.js` ship in the backend image).
3. **Apply migration 225** (`/deploy`'s cp + `-f` + `INSERT INTO schema_migrations` triple).
   Safe to auto-run: one `CREATE TABLE IF NOT EXISTS`, before or after the code.
4. **`bash database/cron/install-timers.sh`** (no sudo). **Required.** It re-renders
   `cow-maintenance.service` with the three `run-sql-job.sh` steps.
5. **Verify** (below). The first rows appear at the next `HH:01` (maintenance) and `HH:06`
   (arena) ticks, and at each oracle shard's next tick. To skip the wait:
   `systemctl --user start cow-maintenance.service cow-arena.service`.

## Verification

**V1: the table exists and the migration is recorded.**
```bash
docker exec cow-postgres psql -U cow_user -d cow_db -Atc \
  "SELECT to_regclass('cron_heartbeats') IS NOT NULL, EXISTS (SELECT 1 FROM schema_migrations WHERE version = 225);"
```
Expected: `t|t`

**V2: the rendered unit uses the wrapper.**
```bash
grep -c '^ExecStart=.*run-sql-job.sh' ~/.config/systemd/user/cow-maintenance.service
```
Expected: `3` (anchor on `ExecStart=`: the unit's comment block also names `run-sql-job.sh`,
so an unanchored grep counts 4)

**V3: after one maintenance + arena tick, every job has a clean row.**
```bash
docker exec cow-postgres psql -U cow_user -d cow_db -c \
  "SELECT job, \"lastStartedAt\", \"lastSucceededAt\", \"lastError\" FROM cron_heartbeats ORDER BY job;"
```
Expected: rows `arena`, `guest-cleanup`, `inactivity-penalty`, `study-challenge-expiry`,
each with `lastSucceededAt` ≥ `lastStartedAt` and `lastError` NULL; plus one
`oracle-backfill.shard-…` row per crontab worker once each has ticked (a worker whose tick
found its lock held writes nothing until its round ends).

**V4: the checker.**
```bash
docker exec cow-backend node dist/scripts/check-cron-health.js; echo "exit=$?"
```
Expected: every job `OK` (or `RUNNING` for an oracle shard mid-round), last line
`cron:health — all N job(s) healthy.`, `exit=0`. `MISSING` right after the deploy only
means that job has not ticked yet; re-run after the next tick.

**V5: the logs still read as before**, plus one start line per step:
```bash
tail -n 5 ~/vocabulary-app/logs/streak-expire.log
```
Expected: `[<time>] inactivity-penalty: start` then `BEGIN / DO / COMMIT`, and no
`WARNING: cron heartbeat` line.

## When a check fails

- **V1 `f|…`**: migration 225 did not run. Apply it. Nothing else is affected meanwhile.
- **V2 `0`**: `install-timers.sh` was not re-run, or failed. Re-run it and read its output.
  Until then the old unit runs the SQL with no heartbeat (harmless, just unmonitored).
- **V3 a row with `lastError` set**: that is the job really failing. Read its log
  (`logs/streak-expire.log`, `study-challenges.log`, `guest-cleanup.log`, `arena-cron.log`,
  `server/logs/oracle-cron.<slug>.log`). Note the behaviour change below: a SQL step that
  fails now also skips the steps after it.
- **`WARNING: cron heartbeat … not recorded` in a log**: the helper could not write
  (table missing, or `docker exec cow-postgres` failing for the unit's user). The job itself
  ran.
- **V4 crashes with `Cannot find module`**: the backend image was not rebuilt. Rebuild it.

## Rollback

The heartbeat is observability only; nothing reads it at runtime. To back out:
1. `git revert` the change, pull on PPE, rebuild, and re-run `install-timers.sh`. The
   maintenance unit goes back to bare `psql < file` steps.
2. Optionally `DROP TABLE cron_heartbeats;` and
   `DELETE FROM schema_migrations WHERE version = 225;`. Leaving the table is harmless.

## User-visible / operator-visible behaviour change

- No learner-visible change.
- **SQL failures in cow-maintenance now fail.** The steps used to run with no
  `ON_ERROR_STOP` (only `delete-dead-guests.sql` set it in-file), and psql exits **0** after a
  failed statement. So a broken `expire-stale-streaks.sql` or `expire-study-challenges.sql`
  was reported to systemd as a success, and the later steps ran anyway. Now the step exits
  non-zero, `systemctl --user status cow-maintenance` shows it failed, and systemd skips
  the later steps that tick (as the unit template's comments always described).
- Each step's log gains a `[<time>] <job>: start` line, and a `FAILED (exit N)` line on
  failure.
