import { beforeEach, describe, inject } from 'vitest';
import db from '../../../db.js';
import { assertTestDatabase } from './testDbConfig.js';

/**
 * Per-test helpers for the integration suite (docs/INTEGRATION_TESTS.md § "Writing a test").
 *
 * The app's OWN pool (server/db.ts, which every DAL reaches through
 * DatabaseManager) is used for fixture SQL too, so tests and production code share
 * one connection pool aimed at cow_test — vitest.integration.config.ts sets the
 * DB_* env before server/db-config.ts reads it, and harness/setupFile.ts refuses to
 * run if the pool points anywhere else.
 */

const status = inject('integrationDb');

/**
 * `describe` that SKIPS (does not fail) when globalSetup could not reach the dev
 * Postgres container. Every integration file wraps its tests in this, and calls
 * `resetBetweenTests()` inside it.
 */
export function describeDb(name: string, body: () => void): void {
  // A plain function rather than re-exporting `describe.skipIf(...)`: the server
  // tsconfig emits declarations, and vitest's chainable suite type cannot be named.
  describe.skipIf(!status.available)(name, body);
}

/** Run one statement on cow_test and return its rows. */
export async function sql<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await db.pool.query(text, params as any[]);
  return result.rows as T[];
}

/**
 * Empty every table except schema_migrations.
 *
 * Not a wrapping transaction-and-rollback: the code under test opens its OWN pooled
 * connections and transactions (DatabaseManager.executeInTransaction), so a rollback
 * on the test's connection would neither see nor undo their commits.
 *
 * Not TRUNCATE either, though that is the textbook choice: TRUNCATE swaps in a new
 * file for every table and index, and over ~65 tables on the WSL2 Docker volume that
 * cost ~1.5 s PER TEST (measured 2026-12-20) — most of the suite's runtime. Plain
 * DELETEs on a handful of fixture rows take ~0.1 s. They are issued with
 * `session_replication_role = replica`, which suspends FK enforcement (and user
 * triggers) for this one transaction, so the order of the DELETEs does not matter.
 * That needs a superuser; cow_user is the container's POSTGRES_USER, which is one.
 * Sequences are NOT reset — no test may depend on a specific id value.
 */
export async function resetDb(): Promise<void> {
  assertTestDatabase((db.pool as any).options?.database);
  if (status.resettableTables.length === 0) return;
  const deletes = status.resettableTables.map((t) => `DELETE FROM "${t}";`).join('\n');
  // One simple-protocol round trip; SET LOCAL ends with the COMMIT.
  await db.pool.query(`BEGIN;\nSET LOCAL session_replication_role = replica;\n${deletes}\nCOMMIT;`);
}

/** Register `resetDb` before every test of the enclosing describe. */
export function resetBetweenTests(): void {
  beforeEach(async () => {
    await resetDb();
  });
}

/**
 * The local day the server's cron jobs consider "today" for a timezone: the
 * 04:00-bounded streak day (server/shared/streakDay.ts → STREAK_DAY_OFFSET_HOURS),
 * computed BY THE DATABASE so it agrees with SQL that uses now() itself. Returned as
 * 'YYYY-MM-DD'.
 */
export async function dbStreakToday(timezone = 'UTC'): Promise<string> {
  const [row] = await sql<{ d: string }>(
    `SELECT to_char(((now() AT TIME ZONE $1) - INTERVAL '4 hours')::date, 'YYYY-MM-DD') AS d`,
    [timezone],
  );
  return row.d;
}
