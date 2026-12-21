# ⚠️ TEMPORARY — Data Validation (Approve/Flag) removal deploy runbook (migration 226)

> **Delete this file once verified on PPE** (and move its row in
> [DEPLOY_RUNBOOKS.md](./DEPLOY_RUNBOOKS.md) to the history).
>
> **Status: DEPLOYED 2026-12-21** (`8d0f044`). Steps 1–5 done: 224 + 225 by hand before the
> rebuild, step 3 passed (404, 0 `FROM validations` in `dist/`), the old oracle rounds were
> waited out, the 42-row table dumped to `server/backups/validations-pre-226-20261221.dump`
> on PPE, 226 applied + recorded. V1–V5 passed (V3 = 4). **Still open: V6** (the first oracle
> round on the new scripts succeeds). Not yet applied on dev.

Context: [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md) § "Data Validation". The code and
the old design doc are frozen on the `archive/data-validation` branch.

## What changes

| Piece | Change |
|---|---|
| Code | `/api/validation/*` is gone, along with the Approve/Flag buttons and the read-path approval flags (`humanApproved`, `definitionsApproved`, …). Every eip surface now always takes the AI-generated treatment. Nothing in the new code reads `validations`. |
| Backfills | `validatedClause` is gone. No AI writer, planner or promoter skips approved or flagged fields any more. `backup-det.sh` no longer dumps `validations`. |
| Migration **226** (`226-drop-data-validation.sql`) | `DROP TABLE IF EXISTS validations` + `ALTER TABLE users DROP COLUMN IF EXISTS "isValidator"`. **Held back.** |
| Lazy enrichment gate | Moved from `isValidator` to feature testers + admins (`LazyEnrichmentService` → `canUserTriggerEnrichment`). |
| `/data-ppe-to-dev` | No longer pulls `validations` (the LFS dump `database/validations-data.dump` was deleted). |

## Why this is nonstandard

The code running on PPE *before* this deploy reads `validations` on every eip load
(`DictionaryDAL`'s approval enrichers) and in every backfill's main SELECT, including the
hourly oracle cron. Dropping the table while any of that runs would 500 card reads and
crash the cron. So the drop waits until the new code is live **and** verified, and it is
preceded by a one-off dump of the table, because the archive kept no data.

### Holding 226 back from `migrate.sh`

`database/deploy/migrate.sh` is **set-based**: it applies *every* file in
`database/migrations/` whose version is not recorded in `schema_migrations`. It has no
"skip" option. `226-drop-data-validation.sql` is on `main`, so any `migrate.sh` run on PPE
after the `git pull` will apply it. To hold it back:

- **Do not run `migrate.sh` (or `migrate.sh` without `--dry-run`) in step 2.** Apply the
  other pending migrations (224, 225 at the time of writing) by hand with the `/deploy`
  skill's per-file `docker cp` + `psql -f` + `INSERT INTO schema_migrations` triple,
  leaving 226 out of the block.
- `migrate.sh --dry-run` is safe and should list exactly `226` as pending after step 2.
- If `migrate.sh` is run by mistake after the new containers are up, no harm is done
  beyond skipping the step 4 backup: the new code does not read the table. Before the
  rebuild it would break the old code, so never run it then.

## Step order

1. **Pre-deploy check (PPE).** Note the current state for later comparison:

   ```sql
   SELECT count(*) AS validations_rows FROM validations;            -- record the number
   SELECT count(*) AS validators FROM users WHERE "isValidator";    -- record the number
   -- Accounts that lose lazy-enrichment rights (validator but neither tester nor admin).
   -- Show this list to the user BEFORE step 5; if they want any of them to keep
   -- triggering enrichment, set "isFeatureTester" = TRUE on those rows first.
   SELECT id, username FROM users
    WHERE "isValidator" AND NOT "isFeatureTester" AND NOT "isAdmin";
   SELECT version FROM schema_migrations WHERE version >= 224 ORDER BY version;
   ```

2. **Standard `/deploy` with 226 held back.** `git pull`, rebuild both containers, run
   `install-timers.sh`, then apply every pending migration **except 226** by hand (see
   above). Other open runbooks (e.g. CRON_HEARTBEATS for 225) still apply as written.

3. **Verify the new code is live** (before touching the table):

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' http://localhost/api/validation/entryStatus   # expect 404 (the old code answered 401)
   curl -s http://localhost/api/health                                                     # expect OK
   docker exec cow-backend sh -c 'grep -rl "FROM validations" dist/ | wc -l'              # expect 0
   grep -c validatedClause ~/vocabulary-app/server/scripts/backfill/run-log.js            # expect 0
   ```

   Also open any word's eip on PPE: the Definition tab shows one grouped "AI" block and
   every example sentence carries the orange ring + "AI" tag; no Approve/Flag icons for a
   validator account.

   If an oracle cron round is in flight (`pgrep -af oracle-cron` on the host), wait for it
   to finish, so no process still running the old scripts touches the table.

4. **Dump the table** (the only copy of its rows that will exist):

   ```bash
   cd ~/vocabulary-app && mkdir -p server/backups
   docker exec cow-postgres pg_dump -U cow_user -d cow_db -t validations -F c -f /tmp/validations-pre-226.dump
   docker cp cow-postgres:/tmp/validations-pre-226.dump server/backups/validations-pre-226-$(date +%Y%m%d).dump
   ls -lh server/backups/validations-pre-226-*.dump    # must exist and be non-empty
   ```

   **Do not proceed if this fails.**

5. **Apply 226 and record it:**

   ```bash
   docker cp database/migrations/226-drop-data-validation.sql cow-postgres:/tmp/226-drop-data-validation.sql
   docker exec cow-postgres psql -U cow_user -d cow_db -v ON_ERROR_STOP=1 -1 -f /tmp/226-drop-data-validation.sql
   docker exec cow-postgres psql -U cow_user -d cow_db \
     -c "INSERT INTO schema_migrations (version, name) VALUES (226, '226-drop-data-validation.sql');"
   ```

## Verification (after step 5)

```sql
-- V1. Table gone — expect 0 rows
SELECT table_name FROM information_schema.tables
 WHERE table_schema = 'public' AND table_name = 'validations';

-- V2. Column gone — expect 0 rows
SELECT column_name FROM information_schema.columns
 WHERE table_name = 'users' AND column_name = 'isValidator';

-- V3. Someone can still trigger lazy enrichment — expect ≥ 1
SELECT count(*) FROM users WHERE "isFeatureTester" OR "isAdmin";

-- V4. Migration recorded — expect one row
SELECT version, name FROM schema_migrations WHERE version = 226;
```

```bash
# V5. Nothing pending — expect "No new migrations to apply" (or the equivalent empty list)
bash database/deploy/migrate.sh --dry-run

# V6. Eip still loads (any authenticated card read) and the next oracle cron tick succeeds:
docker exec cow-backend node dist/scripts/check-cron-health.js   # oracle job not FAILED after the next tick
```

## When a check fails

- **Step 3 shows `/api/validation/entryStatus` ≠ 404, or `dist/` still has `FROM validations`:**
  the rebuild did not pick up the new code. Do NOT run step 5. Re-run the rebuild.
- **V1 shows the table:** the migration did not run. Re-run step 5 (it is idempotent:
  `IF EXISTS`).
- **V2 shows a row:** the ALTER did not run. Re-run step 5 (idempotent).
- **500s on card reads after step 5:** old code is still serving. Check
  `docker-compose -f docker-compose.ppe.yml ps` and the image age; roll forward, not back.
- **The oracle cron fails with `relation "validations" does not exist`:** a script still
  carries the guard. `grep -rn "validations" server/scripts/backfill --include=*.js` on PPE
  (ignore run reports) and report it.

## Rollback

- **Code** (before step 5): redeploy the previous commit. Nothing else to undo.
- **Table** (after step 5): restore it with the step-4 dump:

  ```bash
  docker cp server/backups/validations-pre-226-<date>.dump cow-postgres:/tmp/v.dump
  docker exec cow-postgres pg_restore -U cow_user -d cow_db /tmp/v.dump
  docker exec cow-postgres psql -U cow_user -d cow_db -c 'ALTER TABLE users ADD COLUMN IF NOT EXISTS "isValidator" BOOLEAN NOT NULL DEFAULT FALSE;'
  # (the per-user isValidator values are lost; re-grant from the step-1 list if needed)
  docker exec cow-postgres psql -U cow_user -d cow_db -c "DELETE FROM schema_migrations WHERE version = 226;"
  ```

  Restoring the table brings back no behaviour on its own: the old code must also be
  redeployed (or revived from `archive/data-validation`).
- **Note:** `server/scripts/backfill/backup-det.sh` restores with `--clean`. A det backup
  taken *before* this deploy still contains `validations`, so restoring one would recreate
  the table. Harmless (nothing reads it), but drop it again afterwards.

## User-visible changes

- Validator accounts no longer see Approve/Flag icons anywhere.
- Fields a validator had approved lose their "human-reviewed" look: every example
  sentence, long definition and meta chip now shows the AI-generated treatment.
- The definition tab's facts are always one grouped AI block (previously split into
  per-field boxes when any field was approved).
- Backfills (including the hourly oracle cron) may now rewrite fields that were approved
  or flagged. The first planner rounds after deploy will pick up those steps.
- Lazy enrichment is now triggered by feature testers and admins instead of validators,
  from the moment the new code is live (step 2), not from step 5.
