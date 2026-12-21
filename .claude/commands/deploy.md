# Deploy to PPE

Deploy the current branch to the PPE server at 174.127.171.187.

## ⚠️ FIRST: Which machine are you on?

Before doing anything else, read [machineEnvironment.md](../../machineEnvironment.md)
(gitignored, present on every machine) to determine dev vs PPE. Your entire role
depends on the answer:

- **If this is the PPE machine** — you have direct Docker + repo access to PPE, so
  **run the deploy commands yourself** (`git pull`, `docker-compose ... build`,
  `down`, `up -d`, migrations, verification). Do not hand them off as a copy-paste
  block; execute them. The only exceptions are commands that need an interactive
  `sudo` password — you cannot supply the password non-interactively, so ask the
  user to run just those. (The maintenance-schedule install is **no longer** one of
  them: it is a systemd *user* timer and needs no privilege. See Step 3.) Asking for a
  deployment **is** the go-ahead: the user knows the `down`/`up` step briefly
  takes the live site down and wants it done now, so do not stop to confirm it.

- **If this is the DEV machine** — prepare the code first: run the **Step 1 deploy gate**
  (build, server type-check, unit + integration tests, the PPE image builds), then commit and push to `origin main`. Then **run the deploy yourself over SSH**
  — see [`/ssh-ppe`](./ssh-ppe.md). PPE is a separate machine, but it is reachable from
  the dev box at `michael@174.127.171.187` with `~/.ssh/id_ed25519_cow_ppe`, so there is
  no need to hand the user a copy-paste block.

  The same go-ahead applies here: asking for a deployment covers the brief outage from
  `down`/`up`, so run it without confirming. A nonstandard deploy
  (a runbook-held migration, a failed check) still follows its runbook and stops where
  the runbook says to. Everything else in this skill
  still applies verbatim — never `down -v`, derive pending migrations from
  `schema_migrations` + `migrate.sh --dry-run` rather than a runbook banner, and record
  each hand-applied migration in `schema_migrations`.

## ⚠️ SECOND: Check the open runbooks

Before deploying, read the **Open runbooks** table in
[docs/DEPLOY_RUNBOOKS.md](../../docs/DEPLOY_RUNBOOKS.md). Any runbook marked **not
deployed** whose change is in the commits being shipped must be followed step by step:
its pre-deploy steps, any held-back migrations, its **post-deploy steps** (a targeted
backfill, a cron install) and its verification. Then update its status in both the
runbook banner and that table. A plain `/deploy` that succeeds can still leave a
runbook's post-deploy step undone with nothing visibly broken — e.g. a pipeline change
whose existing PPE rows only change on a targeted re-run — so this check is not
optional just because the deploy itself went cleanly.

## Environment

- **Server**: 174.127.171.187 (hostname `beech-2025`) — a **separate machine from dev**, reachable over SSH (see [`/ssh-ppe`](./ssh-ppe.md)). Both machines use the same `cow-*` container names, so tell them apart by `hostname`
(`beech-2025` = PPE) or `machineEnvironment.md`, never by container name. An older version of this doc claimed they were the same machine with containers side by side — that was wrong, as was the address `174.127.171.180` (nothing answers there).
- **App directory**: `~/vocabulary-app`
- **Domain**: `mren.me` — Cloudflare Flexible SSL (Cloudflare terminates HTTPS; server only needs to serve HTTP on port 80)
- **Access**: When you are invoked *on the PPE machine* you have direct Docker + repo access — run the deploy yourself (see "Which machine are you on?" above). When invoked on dev, build/test/commit/push locally, then run the rest over SSH (see [`/ssh-ppe`](./ssh-ppe.md)). Fall back to handing the user a copy-paste block only for PPE commands you genuinely cannot run (e.g. interactive `sudo`).
- **Deployment type**: "Future Updates" only (no initial setup needed)

## Port Layout

| Port | Service | Notes |
|------|---------|-------|
| 80 | `cow-frontend` (Docker) | PPE nginx — serves static build + proxies `/api` to backend |
| 443 | `cow-frontend` (Docker) | Mapped but nginx inside only listens on 80; Cloudflare handles SSL |
| 5002 | `cow-backend` (Docker) | PPE backend, bound to `127.0.0.1` only |
| 5432 | `cow-postgres` (Docker) | PPE DB, bound to `127.0.0.1` only |
| 3000 | `cow-frontend` (Docker) | Dev Vite server — do NOT expose at `mren.me` |
| 5001 | `cow-backend` (Docker) | Dev backend |
| 5433 | `cow-postgres` (Docker) | Dev DB |
| 8080 | `cow-adminer` (Docker) | DB admin UI |

**Critical**: A host nginx process (`systemctl`) was previously misconfigured to proxy `mren.me` to the dev Vite server on port 3000. The Vite dev build hardcodes `API_BASE_URL = "http://localhost:5000"`, which resolves to the **user's own machine** — causing "Load failed" on login. The PPE Docker frontend serves a production build where `API_BASE_URL = ""` (relative URLs), which routes correctly through nginx. **If the host nginx is running, it must be stopped before starting PPE containers** (port conflict on 80).

## Required Files

- **`.env`** must exist at `~/vocabulary-app/.env` with at minimum:
  - `POSTGRES_PASSWORD`
  - `JWT_SECRET`
  - `CLIENT_URL`

## Data Safety

- **PPE postgres volume**: `cow_postgres_data` — holds all real user data
- **NEVER run** `docker-compose -f docker-compose.ppe.yml down -v` — the `-v` flag destroys the volume
- Dev containers run on a separate machine and do not conflict with PPE; leave them running

## Database Migrations & Tracking

Migrations are **tracked** in a `schema_migrations` table (defined in `database/init/01-init-schema.sql`):

| Column | Meaning |
|--------|---------|
| `version` | migration number, e.g. `54` (primary key) |
| `name` | filename, e.g. `54-add-user-last-penalty-date.sql` |
| `applied_at` | timestamp, defaults to `NOW()` |

**To check which migrations PPE has applied** (the authoritative source — do this before deploying to learn what's pending):

```bash
docker exec cow-postgres psql -U cow_user -d cow_db \
  -c "SELECT version, name, applied_at FROM schema_migrations ORDER BY version;"
```

The highest `version` is where PPE stands. Pending = any migration file in `database/migrations/` numbered higher.

### Inferring pending migrations from the last deployed commit (preferred, no DB query)

PPE is a **separate machine** (see Environment above), and its checkout lives at
`~/vocabulary-app` on that box — so every command in this section runs **over SSH on
PPE**, not against the dev repo. The commit PPE is currently serving is that
checkout's `HEAD` **before** the `git pull`. Diffing that commit against what you're
about to deploy tells you exactly which migration files this deploy introduces —
without needing to read the PPE DB.

#### ⚠️ First check that PPE has not DIVERGED from `origin/main`

The inference below is only valid when PPE's `HEAD` is an **ancestor** of
`origin/main`. It is not always: work sometimes gets committed **directly on PPE**
(the hourly oracle cron runs there, so its failures get fixed there), and such commits
are easy to leave unpushed. On 2026-08-31 PPE was found 1 ahead / 3 behind. A diverged
PPE breaks this step **silently** — `HEAD..origin/main` returns an empty file list, so
a deploy with pending migrations reports "no migrations" and the block omits them.

Run this FIRST, on PPE:

```bash
cd ~/vocabulary-app
git fetch origin main
# "<behind>\t<ahead>" — left = commits on origin/main that PPE lacks,
# right = commits on PPE that origin/main lacks.
git rev-list --left-right --count origin/main...HEAD
```

- **right column `0`** — PPE is a clean ancestor. Proceed to the inference below.
- **right column non-zero** — PPE has local commits. **Do not `git pull` and do not
  `reset --hard`**: the first creates a merge, the second destroys real work. Inspect
  them (`git log --oneline origin/main..HEAD`, `git show <sha>`), then converge with:

  ```bash
  git pull --rebase origin main
  git push origin main
  ```

  Only then compute the pending set, and use the **post-rebase** `HEAD` of the commit
  PPE was serving (capture `PPE_SHA` *before* the rebase) — or just fall back to the
  authoritative `schema_migrations` query, which is unaffected by any of this.

Also worth checking in the same pass: `git status --short` on PPE. Untracked files
there (e.g. `docs/oracle-runs/*`) are normal cron output and need no action, but a
**modified tracked file** means someone hand-edited PPE and the pull will conflict.

#### Computing the pending set

Run this **before** the deploy block:

```bash
# Commit PPE is currently on (read its checkout's HEAD before pulling):
PPE_SHA=$(git -C ~/vocabulary-app rev-parse HEAD)

# Migration files ADDED between PPE's commit and what you're deploying (origin/main),
# in apply order. --diff-filter=A = only newly-added files (edits to existing
# migrations are never re-applied; migrations are immutable once shipped).
git -C ~/vocabulary-app fetch origin main
git -C ~/vocabulary-app log --name-only --diff-filter=A --pretty=format: \
  "${PPE_SHA}..origin/main" -- database/migrations/ \
  | grep -E '^database/migrations/[0-9]+.*\.sql$' | sort -Vu
```

Each line is a migration to run, already in `sort -V` order. Use this list to fill in
the inline migration commands in the deploy block (Step 3). Cross-check against the
`schema_migrations` query above if anything looks off — the DB table is authoritative,
the git diff is the fast path, and an **empty** diff should be trusted only once the
divergence check above has come back clean.

**The canonical runner is `database/deploy/migrate.sh`.** It reads `MAX(version)`, applies every file numbered higher (in `sort -V` order), and **records each one into `schema_migrations`**. It is idempotent — already-applied files are skipped, so re-running is safe.

⚠️ **If you apply a migration by hand** (`psql -f`) instead of via `migrate.sh`, you MUST also insert a tracking row, or `migrate.sh` will try to re-run it next time:

```bash
docker exec cow-postgres psql -U cow_user -d cow_db \
  -c "INSERT INTO schema_migrations (version, name) VALUES (54, '54-add-user-last-penalty-date.sql');"
```

## Steps

### 1. Build, test & fix (run locally): the deploy gate

Run `npm install` first if any new packages were added (check `package.json` for recently
added deps that may not be in `node_modules`). Then run the **whole gate**. Every command
must pass before you commit, push or touch PPE:

```bash
npm run build                                   # eslint + client tsc (tsc -b) + vite build
(cd server && npx tsc --noEmit -p .)            # server type-check — "strict": true since 2026-12-20
npm run test:all                                # client + server unit/property suites (vitest)
npm run test:integration                        # real-Postgres suite in cow_test (docs/INTEGRATION_TESTS.md)
# The PPE images themselves (same contexts + targets as docker-compose.ppe.yml):
docker build --target production -t cow-gate-backend server/ && docker rmi cow-gate-backend
docker build --target production -t cow-gate-frontend .      && docker rmi cow-gate-frontend
```

**Why the image builds are in the gate.** Each image compiles in its own build
context, which is not the dev checkout: the backend context is `server/` alone, filtered
by `server/.dockerignore`, and it has no parent `node_modules` to fall back on. A server
type-check can pass on dev while the image's `npm run build` fails. On 2026-12-21 the
server property tests (which import `fast-check`, a ROOT devDependency) leaked into the
backend context through an unanchored `*.test.ts` pattern. The image build failed on PPE
*after* `down`, which took the site offline until the old images were brought back.

`test:integration` needs the dev `cow-postgres` container. If it is down, the suite
**skips with a message**. That is not a pass: start the container and re-run it.

If anything fails:
- Read the error output carefully and fix the cause (TypeScript errors, ESLint
  *errors*, and failing tests). ESLint *warnings* are acceptable.
- **Never** make the gate pass by deleting a test, adding `.skip`, or loosening an
  assertion without the user's OK. A property test (`*.property.test.ts`) that fails has
  usually found a real bug: its counterexample is the reproduction.
- A test marked `it.fails` is a **known, reported bug** and does not block the deploy.
  If it starts *passing*, the bug was fixed: change it to a plain `it`.
- Re-run until the whole gate passes. Do not proceed to commit/push until it does.

The WebKit smoke tests (`npm run test:webkit`, docs/WEBKIT_SMOKE_TESTS.md) are **not**
part of the gate. Run them only when the user asks, or when the change touches touch
handling, scrolling or layout and the user agrees.

### 2. Commit & push (run locally)

Stage and commit all relevant changes, then push to `origin main`.

Determine which migrations are pending using the **"Inferring pending migrations from
the last deployed commit"** method above — **its divergence check first**, then the
diff of `ppeSHA..origin/main` over `database/migrations/`. This is what drives the inline migration commands in Step 3 —
note the exact filenames + version numbers so they can be dropped into the command
block verbatim. The `schema_migrations` query is the authoritative fallback if the
git diff is ambiguous.

### 3. Tell the user to run on the server

Check if host nginx is running first (`systemctl is-active nginx`). If it is, the user must stop it before starting PPE containers.

Always present ALL server commands as a single copy-pasteable block — never split across multiple steps or prose sections. Include the nginx stop if needed.

**Expand the inferred pending migrations inline.** Take the file list produced by the
"Inferring pending migrations from the last deployed commit" step and emit **one
`docker cp` + `psql -f` + `INSERT` triple per pending file**, in `sort -V` order, with
the real filenames and version numbers substituted in (no `<migration-file>`
placeholders left in the block the user pastes). If the inference found no added
migration files, omit the migration section entirely. Example below shows the shape
with two pending migrations (87 and 88) already substituted:

```bash
cd ~/vocabulary-app
sudo systemctl stop nginx   # only needed if host nginx is running — frees port 80 for PPE container
git pull origin main
# Build BEFORE down: a failed build then leaves the old containers serving, and the
# outage shrinks to the container restart (2026-12-21: building after down took the
# site offline when the backend image failed to compile).
docker-compose -f docker-compose.ppe.yml build
docker-compose -f docker-compose.ppe.yml down
docker-compose -f docker-compose.ppe.yml up -d

# Schedules (PPE only) — idempotent; installs/refreshes BOTH hourly systemd USER
# timers from the git-tracked unit templates in database/cron/:
#   cow-maintenance  HH:01  inactivity penalty + challenge expiry (docs/STREAK_EXPIRATION_CRON.md)
#   cow-arena        HH:06  resolve then form arenas             (docs/ARENA_FEATURE.md § 10)
# NO SUDO — it writes to ~/.config/systemd/user, which the deploy user owns.
# Never run it with sudo (it refuses: root's units would not run this user's jobs).
# Safe to run every deploy.
bash database/cron/install-timers.sh

# Migration(s) — one cp + -f + INSERT triple per pending file (inferred from ppeSHA..origin/main),
# in sort -V order. Copy file into container, run with -f, then RECORD it in schema_migrations.
# (never use < redirect, it breaks in pasted blocks; always insert the tracking row so migrate.sh stays correct)
docker cp database/migrations/87-add-default-icon-results-to-dictionaryentries.sql cow-postgres:/tmp/87-add-default-icon-results-to-dictionaryentries.sql
docker exec cow-postgres psql -U cow_user -d cow_db -v ON_ERROR_STOP=1 -f /tmp/87-add-default-icon-results-to-dictionaryentries.sql
docker exec cow-postgres psql -U cow_user -d cow_db \
  -c "INSERT INTO schema_migrations (version, name) VALUES (87, '87-add-default-icon-results-to-dictionaryentries.sql');"

docker cp database/migrations/88-add-snap-config-to-vocabentries.sql cow-postgres:/tmp/88-add-snap-config-to-vocabentries.sql
docker exec cow-postgres psql -U cow_user -d cow_db -v ON_ERROR_STOP=1 -f /tmp/88-add-snap-config-to-vocabentries.sql
docker exec cow-postgres psql -U cow_user -d cow_db \
  -c "INSERT INTO schema_migrations (version, name) VALUES (88, '88-add-snap-config-to-vocabentries.sql');"

# Verify
docker-compose -f docker-compose.ppe.yml ps
curl http://localhost/api/health
# Cron health: every scheduled job's last success/failure from cron_heartbeats
# (docs/CRON_HEARTBEATS.md). Exit 1 = unhealthy, 2 = table not migrated yet. Non-zero exit = a job is
# STALE or FAILED: report it to the user. It is not a reason to roll back this deploy.
docker exec cow-backend node dist/scripts/check-cron-health.js   # prod image has only dist/; `npm run cron:health` is dev-only
```

If there are no pending migrations, omit that section but keep everything else in one block.
