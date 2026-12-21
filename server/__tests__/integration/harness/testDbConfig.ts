/**
 * Where the integration suite's throwaway database lives — ONE definition, read by
 * the vitest config (to point the app's own pool at it), by globalSetup (to build it)
 * and by the per-test helpers (to seed and reset it).
 *
 * The database is `cow_test` INSIDE the dev container `cow-postgres` — the same
 * Postgres server that hosts the dev database `cow_db`, reached on the host's
 * published port 5433 (docker-compose.yml). The credentials are the local-only
 * defaults from docker-compose.yml / server/db-config.ts; nothing here reads
 * server/.env (which points at cow_db) or any PPE config.
 *
 * SAFETY: `database` is a literal, not an env lookup. globalSetup DROPS it on every
 * run, so it must never be possible to aim the harness at cow_db by setting a
 * variable. `assertTestDatabase` re-checks the name at every destructive call site.
 *
 * Referenced by: docs/INTEGRATION_TESTS.md, server/vitest.integration.config.ts.
 */
export const TEST_DB = {
  host: process.env.COW_TEST_DB_HOST || 'localhost',
  port: Number(process.env.COW_TEST_DB_PORT || 5433),
  user: 'cow_user',
  password: 'cow_password_local',
  database: 'cow_test',
} as const;

/** The docker container whose psql/pg_dump the build shells out to. */
export const PG_CONTAINER = process.env.COW_PG_CONTAINER || 'cow-postgres';

/**
 * The dev database whose SCHEMA (never its data) seeds cow_test — see
 * docs/INTEGRATION_TESTS.md § "Why the schema comes from cow_db" for why the
 * database/init dump cannot be used. Read-only: only `pg_dump --schema-only` and a
 * dump of `schema_migrations` ever touch it.
 */
export const SCHEMA_SOURCE_DB = 'cow_db';

/** Tables that survive a per-test reset (bookkeeping, not fixtures). */
export const PRESERVED_TABLES = ['schema_migrations'] as const;

/** Throw unless `name` is the throwaway test database. Called before every DROP and every per-test reset. */
export function assertTestDatabase(name: string | undefined): void {
  if (name !== 'cow_test') {
    throw new Error(`Integration harness refused to touch database "${name}" — only cow_test is allowed.`);
  }
}

/** What globalSetup hands every test file through vitest's provide/inject. */
export interface IntegrationDbStatus {
  available: boolean;
  /** One-line reason when `available` is false. */
  reason?: string;
  /** Every public base table except PRESERVED_TABLES — the per-test reset list (harness/db.ts → resetDb). */
  resettableTables: string[];
}

declare module 'vitest' {
  export interface ProvidedContext {
    integrationDb: IntegrationDbStatus;
  }
}
