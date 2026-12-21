import { afterAll } from 'vitest';
import db from '../../../db.js';
import { assertTestDatabase } from './testDbConfig.js';

/**
 * Runs at the top of every integration test file (vitest `setupFiles`).
 *
 * 1. Belt-and-braces safety: the app pool must be aimed at cow_test. If
 *    vitest.integration.config.ts's env injection ever stopped working, server/.env
 *    (DB_NAME=cow_db) would win and the per-test reset would empty the dev
 *    database — so refuse before any test runs.
 * 2. Close the pool after the file, so the worker exits promptly instead of waiting
 *    on idle connections.
 */
assertTestDatabase((db.pool as any).options?.database);

afterAll(async () => {
  await db.pool.end().catch(() => {});
});
