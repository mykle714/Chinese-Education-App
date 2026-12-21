import { defineConfig } from 'vitest/config';
import { resolveNodeNextJs } from './vitest.config.js';
import { TEST_DB } from './__tests__/integration/harness/testDbConfig.js';

/**
 * Integration test configuration — real SQL against a throwaway PostgreSQL database.
 *
 * Run with `npm run test:integration` (here or at the repo root). The pure suite
 * (vitest.config.ts, `npm test`) EXCLUDES these files and stays database-free.
 *
 *   • globalSetup builds `cow_test` once per run inside the dev container
 *     cow-postgres (dev schema + pending migrations via the real migrate.sh) and
 *     SKIPS the whole suite with one line when the container is unreachable.
 *   • `env` points the app's own pool (server/db-config.ts) at cow_test. dotenv
 *     never overrides a variable that is already set, so server/.env's
 *     DB_NAME=cow_db cannot win; harness/setupFile.ts re-checks anyway.
 *   • Files run one at a time: they share one database and empty it before every test (harness/db.ts → resetDb).
 *
 * Full guide: docs/INTEGRATION_TESTS.md.
 */
export default defineConfig({
  plugins: [resolveNodeNextJs],
  test: {
    include: ['__tests__/integration/**/*.integration.test.ts'],
    environment: 'node',
    globalSetup: ['__tests__/integration/harness/globalSetup.ts'],
    setupFiles: ['__tests__/integration/harness/setupFile.ts'],
    fileParallelism: false,
    // The schema build runs in globalSetup (not a hook), but the first query of a
    // file can still pay pool warm-up; generous rather than flaky.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      DB_HOST: TEST_DB.host,
      DB_PORT: String(TEST_DB.port),
      DB_NAME: TEST_DB.database,
      DB_USER: TEST_DB.user,
      DB_PASSWORD: TEST_DB.password,
      DB_SSL: 'false',
    },
  },
});
