# Server integration tests (real PostgreSQL)

The server has two test suites:

| Suite | Command | Config | Touches a DB? |
|---|---|---|---|
| Pure | `npm test` (in `server/`), `npm run test:server` (root) | `server/vitest.config.ts` — `__tests__/**/*.test.ts`, **excluding** `__tests__/integration/**` | No. Fakes only; a commit gate. |
| Integration | `npm run test:integration` (in `server/` or at the root) | `server/vitest.integration.config.ts` — `__tests__/integration/**/*.integration.test.ts` | Yes: a throwaway `cow_test` database, rebuilt every run |

The pure suite stubs every DAL, so it cannot see SQL behaviour: a `WHERE` clause that
drops the wrong bucket, a constraint, a jsonb round-trip, a cron file. The integration
suite runs the real DALs, services and SQL files against a real schema.

## Where the database lives

`cow_test` is a database **inside the dev container `cow-postgres`** (postgres:15-alpine,
host port 5433), next to the dev database `cow_db`. It is dropped and recreated on every
run. The harness never writes to `cow_db` (it only reads its schema, see below) and never
connects to PPE.

Connection settings: `server/__tests__/integration/harness/testDbConfig.ts` → `TEST_DB`
(the local-only credentials from `docker-compose.yml`). The database name is a literal,
not an env variable, and `assertTestDatabase` re-checks it before every DROP and every
per-test reset, so the harness cannot be aimed at `cow_db` by configuration. Host and port
can be overridden with `COW_TEST_DB_HOST` / `COW_TEST_DB_PORT`, the container name with
`COW_PG_CONTAINER`.

`vitest.integration.config.ts` sets `DB_HOST/DB_PORT/DB_NAME/...` in `test.env`, so the
app's own pool (`server/db.ts` via `server/db-config.ts`) connects to `cow_test`. dotenv
never overrides a variable that is already set, so `server/.env` (`DB_NAME=cow_db`) cannot
win. `harness/setupFile.ts` asserts the pool's database name before any test runs anyway.

## Skip behaviour

`harness/globalSetup.ts` first probes (1) a TCP connection to Postgres and (2) `docker exec`
into the container. If either fails, it prints one line and every test is skipped, and the
run exits 0:

```
[integration] SKIPPING all integration tests: Postgres not reachable at localhost:5433 (ECONNREFUSED).
```

Once the server is reachable, a schema that fails to build (a broken pending migration,
say) is a real failure: globalSetup throws and prints `migrate.sh`'s output, which names
the failing file and the psql line.

## Building cow_test

Code: `server/__tests__/integration/harness/globalSetup.ts` → `setup`.

1. **Probe.** See above.
2. **Drop and create** `cow_test` (`DROP DATABASE … WITH (FORCE)`, `TEMPLATE template0`,
   `LC_COLLATE 'C'` to match the dev cluster's `POSTGRES_INITDB_ARGS`).
3. **Load the schema from `cow_db`**: `pg_dump --schema-only --no-owner --no-privileges cow_db`,
   then `pg_dump --data-only -t schema_migrations cow_db`. These two dumps only read from `cow_db`.
4. **Run the real `database/deploy/migrate.sh`** against `cow_test`. Since `schema_migrations`
   came across in step 3, this applies exactly the migration files that **`cow_db` has not
   applied yet**: in practice, the working tree's not-yet-deployed migrations. Each runs
   inside migrate.sh's own per-file transaction. A broken pending migration therefore fails
   the suite before any test runs. The run prints what it replayed:
   `[integration] cow_test built in 5.2s; pending migrations replayed: APPLY: 225-create-cron-heartbeats.sql`.
5. **List the resettable tables** (every public base table except `schema_migrations`) and
   hand them to the test files with vitest `provide`/`inject` (`IntegrationDbStatus`).

### The psql shim

The dev box has no host `psql`; the only one is inside the container. `migrate.sh` calls
`psql` by name, so globalSetup puts `server/__tests__/integration/bin/` first on `PATH`.
That directory holds a `psql` shim that forwards each call to
`docker exec cow-postgres psql`. It also handles two stdin cases:

- `-f <host file>`: the container cannot see host paths, so the file is sent on stdin.
- No `-f`: the call runs **without** `docker exec -i`. migrate.sh calls psql inside
  `while read …; done < <(list)` loops, and with `-i` docker would consume the loop's
  stdin, so the loop would stop after its first file without any error.

### Why the schema comes from cow_db, not from database/init + replay

The ideal build would load `database/init/01-init-schema.sql`, mark it with
`migrate.sh --baseline N`, and replay every newer migration. That is how migrate.sh's
header says to adopt an init-built database. **It does not work today, for any N,**
because `01-init-schema.sql` does not match the schema at any single migration version.
It mixes eras:

- `users` already has `"totalMinutePoints"`, the post-**48** name (48 renamed `"totalWorkPoints"`).
- It has no `nightmarketunlocks`, which **47** created. The table was dropped later by
  **185**, and the init file was edited to remove it.
- Its `dictionaryentries` (from `04-dictionary-schema.sql`) has no `gender` column, which
  is pre-**55**. It also has not been renamed to `_zh`, which is pre-**57**.
- It has no `validations`, which **104** created. The table is dropped by **226** (held
  back, not yet applied anywhere), and the init file was already edited to remove it.

Observed results (2026-12-20, after loading init 01/04/05 into an empty database):

| `--baseline` | First failure |
|---|---|
| 46 | `48-rename-work-points-to-minute-points.sql`: `column "totalWorkPoints" does not exist` |
| 54 | `113-add-placement-link-to-nightmarket-unlocks.sql`: `relation "nightmarketunlocks" does not exist` |
| 56 | `58-create-dictionaryentries-es.sql`: `column "gender" named in key does not exist` |
| none (replay all from 05) | `05-add-multi-language-support.sql`: `column "simplified" does not exist` |

An empty database cannot be replayed either: `05-…` is the lowest migration and it
`ALTER`s tables that no migration creates.

**Trade-offs of the cow_db snapshot:**

- Every not-yet-applied migration is still replayed and tested by the real runner, and
  pending migrations are the ones most worth testing.
- Migrations already applied to `cow_db` are **not** re-run. If someone hand-edited the
  dev schema outside a migration, that drift is copied into `cow_test` and goes unnoticed.
- The schema follows `cow_db`'s current state. After a dev applies a pending migration
  locally, later runs stop replaying it.
- A fresh dev volume would get the inconsistent init schema through
  `docker-compose.yml`'s `docker-entrypoint-initdb.d` mount, and migrate.sh cannot bring
  that schema forward. The fix is to regenerate `database/init/01-init-schema.sql` as a
  real `pg_dump --schema-only` at a recorded version and update the `--baseline` example
  in migrate.sh's header to that version. The harness could then build from init + replay.
  Tracked in [DEFERRED_WORK.md](./DEFERRED_WORK.md).

## Writing a test

1. Create `server/__tests__/integration/<topic>.integration.test.ts`. The `.integration.test.ts`
   suffix and the `integration/` folder are what the two configs' globs key on.
2. Wrap the tests in `describeDb(name, () => { … })` and call `resetBetweenTests()` at the top
   of that block (`harness/db.ts`). `describeDb` is what makes the file skip when the
   container is down.
3. Build fixtures with the builders in `harness/fixtures.ts`, and construct the real DAL or
   service the way `server/dal/setup.ts` wires it. They use the default `dbManager`, so
   their transactions are real `BEGIN`/`COMMIT`s on `cow_test`.
4. Use `sql(text, params)` for setup the builders don't cover, and to read rows back
   **directly**, bypassing the DAL. That way an assertion does not depend on the code under
   test.
5. Anything that depends on `now()` (crons, streak days) should seed dates relative to
   the **database's** clock: `dbStreakToday(timezone)` returns the 04:00-bounded local day
   as Postgres computes it.
6. If a test exposes a real production bug, do not change production code from the test
   PR. Mark the test `it.fails` (or `it.skip`) with a comment naming the bug.

### Isolation: `resetDb`

`harness/db.ts` → `resetDb` empties every table except `schema_migrations` before each test.
It does **not** use a wrapping transaction plus rollback: the code under test takes its own
pooled connections and commits on them. It does **not** use TRUNCATE either: across ~65
tables on the WSL2 Docker volume TRUNCATE took ~1.5 s per test. Instead it issues plain
`DELETE`s in one transaction under `SET LOCAL session_replication_role = replica`, which
suspends FK enforcement so the order does not matter (~0.1 s). That setting requires a
superuser, which `cow_user` is in the container. Sequences are not reset, so a test must
not depend on specific id values.

Files run one at a time (`fileParallelism: false`) because they share the database.

### Fixture builders (`harness/fixtures.ts`)

| Builder | Inserts |
|---|---|
| `createUser({ timezone?, username? })` | `users` (required columns only; timezone defaults to UTC) |
| `createDetZh({ word1, definitions?, pronunciation?, discoverable? })` | `dictionaryentries_zh` |
| `createVet({ userId, entryKey, language?, bucket?, typedMarkHistory? })` | `vocabentries_zh` / `vocabentries_es`; the language picks the table, as in `vetTableForLanguage` |
| `createUserLanguage({ userId, language?, totalMinutePoints, … })` | `user_languages` (wallet + streak, migration 130) |
| `readTypedMarkHistory(cardId, language?)` | reads a vet row's history straight from the table |

## Current coverage

| File | Code under test | Rules |
|---|---|---|
| `flashcardMarkCooldown.integration.test.ts` | `FlashcardMarkService.applyMark` + `VocabEntryDAL`, `CategoryPromotionDAL`, `MarkRequestDAL` | Cooldown is a hard "next markable at" ([FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](./FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md)): a suppressed mark leaves the row unchanged; recognition and production share the know clock; reading has its own clock; window edges; exactly one velocity row per band climb; `requestId` replay (migration 224); 404 on another user's card |
| `vetVisibility.integration.test.ts` | `VocabEntryDAL.bulkFindByKeys`, `findRelatedBySharedCharacters`, `findByUserAndKey`, `findMarkState`, `promoteRowToLibrary`; `SpeedReadingDAL.getLibraryDistractors` | `vetSortedClause` vs `vetPlayableClause` ([PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md)); a lent card accepts marks and keeps them when promoted; language scoping (identity = userId, entryKey, language); shared id sequence; bucket CHECK |
| `expireStaleStreaks.integration.test.ts` | `database/cron/expire-stale-streaks.sql` (the file itself) | [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md): 3/15/30/60/90/120 then the remainder; 1440 checkpoint floor and absorption; the streak breaks even when the penalty is absorbed; ledger stamping; once per local day; per (user, language); `lifetimeMinutesEarned` untouched; local 04:00 day; schedule in sync with `STREAK_CONFIG` |
| `arenaDal.integration.test.ts` | `ArenaDAL` | [ARENA_FEATURE.md](./ARENA_FEATURE.md) § 9: `uq_arena_member_live`; atomic create; resolution frees every seat and is idempotent; post-close minutes do not move the board; straggler takes a bot seat; division default |

A run takes about 25–30 s on the dev box: 5–15 s to build the schema (it varies with
machine load), ~5 s of tests, and the rest is vitest start-up and transforms.

## Code this doc depends on

- `server/vitest.integration.config.ts`; `server/vitest.config.ts` → `resolveNodeNextJs` (shared) and its `exclude`
- `server/__tests__/integration/harness/testDbConfig.ts` → `TEST_DB`, `assertTestDatabase`, `IntegrationDbStatus`
- `server/__tests__/integration/harness/globalSetup.ts` → `setup`
- `server/__tests__/integration/harness/db.ts` → `describeDb`, `resetDb`, `resetBetweenTests`, `sql`, `dbStreakToday`
- `server/__tests__/integration/harness/setupFile.ts`
- `server/__tests__/integration/harness/fixtures.ts`
- `server/__tests__/integration/bin/psql`
- `database/deploy/migrate.sh`; `database/init/01-init-schema.sql` (why it is not used)
- `server/package.json` and root `package.json` → `test:integration`
