import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import type { TestProject } from 'vitest/node';
import {
  TEST_DB,
  PG_CONTAINER,
  SCHEMA_SOURCE_DB,
  PRESERVED_TABLES,
  assertTestDatabase,
  type IntegrationDbStatus,
} from './testDbConfig.js';

/**
 * Integration-suite globalSetup: builds `cow_test` from scratch ONCE per run, then
 * tells every test file (provide/inject) whether the database is usable.
 *
 * Build order (docs/INTEGRATION_TESTS.md § "Building cow_test"):
 *   1. probe  — can we reach Postgres over TCP AND run `docker exec` into the
 *               container? If either fails, the whole suite SKIPS with one line;
 *               an absent dev stack is not a test failure.
 *   2. drop + create cow_test (WITH (FORCE), so a crashed earlier run's dangling
 *               connections cannot wedge it).
 *   3. schema — `pg_dump --schema-only` of the dev database cow_db, plus its
 *               `schema_migrations` rows, loaded into cow_test. This is a
 *               stand-in for a replay of database/migrations/, which cannot work
 *               from database/init today — see the doc for the exact failure.
 *   4. migrate — the REAL database/deploy/migrate.sh, run against cow_test with
 *               the psql shim in ../bin on PATH. Every migration file not yet
 *               applied to cow_db (i.e. every not-yet-deployed migration in the
 *               working tree) runs here, inside migrate.sh's own transaction, so a
 *               broken pending migration fails the suite loudly before any test.
 *   5. list the resettable tables for the per-test reset (harness/db.ts → resetDb).
 *
 * Steps 2-5 THROW on failure (the run fails): once the server is reachable, a
 * schema that will not build is a real problem, not an environment gap.
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(HERE, '../../..');
const REPO_DIR = path.resolve(SERVER_DIR, '..');
const SHIM_DIR = path.resolve(HERE, '../bin');
const MIGRATE_SH = path.join(REPO_DIR, 'database/deploy/migrate.sh');

/** Run a command inside the Postgres container; stdin optional. Returns stdout. */
function dockerExec(args: string[], input?: string): string {
  return execFileSync('docker', ['exec', ...(input !== undefined ? ['-i'] : []), PG_CONTAINER, ...args], {
    input,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

/** psql inside the container against cow_test, stopping at the first error. */
function psqlTestDb(sql: string): void {
  assertTestDatabase(TEST_DB.database);
  dockerExec(['psql', '-U', TEST_DB.user, '-d', TEST_DB.database, '-v', 'ON_ERROR_STOP=1', '-q'], sql);
}

async function probe(): Promise<string | null> {
  const client = new pg.Client({ ...TEST_DB, database: 'postgres', connectionTimeoutMillis: 2000 });
  try {
    await client.connect();
    await client.query('SELECT 1');
  } catch (err: any) {
    return `Postgres not reachable at ${TEST_DB.host}:${TEST_DB.port} (${err.code || err.message})`;
  } finally {
    await client.end().catch(() => {});
  }
  try {
    dockerExec(['pg_isready', '-U', TEST_DB.user]);
  } catch (err: any) {
    return `cannot docker exec into container "${PG_CONTAINER}" (${String(err.stderr || err.message).trim().split('\n')[0]})`;
  }
  return null;
}

async function recreateDatabase(): Promise<void> {
  assertTestDatabase(TEST_DB.database);
  const admin = new pg.Client({ ...TEST_DB, database: 'postgres' });
  await admin.connect();
  try {
    // Identifier is the asserted literal above, so interpolation is safe here.
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB.database} WITH (FORCE)`);
    // Match the dev cluster's C collation (docker-compose.yml POSTGRES_INITDB_ARGS) so
    // ORDER BY on text behaves as it does on dev/PPE.
    await admin.query(`CREATE DATABASE ${TEST_DB.database} TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'`);
  } finally {
    await admin.end();
  }
}

function loadSchemaFromDev(): void {
  // READ-ONLY against cow_db: schema DDL, and the bookkeeping rows that say which
  // migrations that DDL already reflects (so migrate.sh only runs the newer ones).
  const schema = dockerExec(['pg_dump', '-U', TEST_DB.user, '--schema-only', '--no-owner', '--no-privileges', SCHEMA_SOURCE_DB]);
  const applied = dockerExec(['pg_dump', '-U', TEST_DB.user, '--data-only', '--no-owner', '-t', 'schema_migrations', SCHEMA_SOURCE_DB]);
  psqlTestDb(schema);
  psqlTestDb(applied);
}

function runPendingMigrations(): string {
  assertTestDatabase(TEST_DB.database);
  try {
    return execFileSync('bash', [MIGRATE_SH, 'localhost', '5432', TEST_DB.database, TEST_DB.user], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${SHIM_DIR}:${process.env.PATH}`, COW_PG_CONTAINER: PG_CONTAINER },
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (err: any) {
    // Surface migrate.sh's own output — it names the failing file and psql line.
    throw new Error(`migrate.sh failed against cow_test:\n${err.stdout || ''}\n${err.stderr || ''}`);
  }
}

async function listResettableTables(): Promise<string[]> {
  const client = new pg.Client(TEST_DB);
  await client.connect();
  try {
    const { rows } = await client.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
          AND table_name <> ALL($1::text[])
        ORDER BY table_name`,
      [PRESERVED_TABLES],
    );
    return rows.map((r) => r.table_name);
  } finally {
    await client.end();
  }
}

export default async function setup(project: TestProject): Promise<void> {
  const unavailable = await probe();
  if (unavailable) {
    // eslint-disable-next-line no-console
    console.warn(`[integration] SKIPPING all integration tests: ${unavailable}.`);
    const status: IntegrationDbStatus = { available: false, reason: unavailable, resettableTables: [] };
    project.provide('integrationDb', status);
    return;
  }

  const started = Date.now();
  await recreateDatabase();
  loadSchemaFromDev();
  const migrateOut = runPendingMigrations();
  const resettableTables = await listResettableTables();

  // Name what migrate.sh actually ran — the not-yet-deployed migrations this run tested.
  const appliedNow = migrateOut.split('\n').filter((l) => /^\s+APPLY/.test(l)).map((l) => l.trim());
  // eslint-disable-next-line no-console
  console.log(
    `[integration] cow_test built in ${((Date.now() - started) / 1000).toFixed(1)}s; ` +
      (appliedNow.length ? `pending migrations replayed: ${appliedNow.join(', ')}` : 'no pending migrations'),
  );

  project.provide('integrationDb', { available: true, resettableTables });
}
