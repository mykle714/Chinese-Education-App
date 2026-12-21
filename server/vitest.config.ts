import { existsSync } from 'node:fs';
import path from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

/**
 * Server test configuration.
 *
 * Scope: PURE functions only. Nothing here touches PostgreSQL — the suite must run
 * with no database, no env file and no network, so it can gate a commit.
 * DAL/service tests that need real SQL live under __tests__/integration/ and run
 * from vitest.integration.config.ts (`npm run test:integration`) against a throwaway
 * `cow_test` database — see docs/INTEGRATION_TESTS.md. They are EXCLUDED below, since
 * `*.integration.test.ts` would otherwise match this suite's `*.test.ts` glob.
 *
 * The server's NodeNext module resolution means its TypeScript sources import each
 * other with a `.js` extension (`from '../contracts/wire.js'`) even though only the
 * `.ts` exists on disk, so Vite must be taught to follow that. This used to be a blunt
 * `resolve.alias` rewriting EVERY relative `.js` specifier to `.ts` — which made the
 * server's genuine plain-JS modules (the whole `scripts/backfill/` tree) untestable:
 * importing one rewrote it to a `.ts` that does not exist, and the failure surfaced as
 * "Cannot find module" pointing at a file plainly sitting on disk.
 *
 * The plugin below rewrites only when the `.ts` twin ACTUALLY EXISTS, so a real `.js`
 * module resolves to itself. See docs/ARCHITECTURE_REVIEW.md finding 7.
 * Exported so vitest.integration.config.ts resolves imports identically.
 */
export const resolveNodeNextJs = {
  name: 'resolve-nodenext-js-to-ts',
  enforce: 'pre' as const,
  resolveId(source: string, importer: string | undefined) {
    if (!importer) return null;
    if (!/^\.{1,2}\//.test(source) || !source.endsWith('.js')) return null;
    const ts = path.resolve(path.dirname(importer), source.slice(0, -3) + '.ts');
    return existsSync(ts) ? ts : null; // null → let Vite resolve the real .js
  },
};

export default defineConfig({
  plugins: [resolveNodeNextJs],
  test: {
    include: ['__tests__/**/*.test.ts'],
    exclude: [...configDefaults.exclude, '__tests__/integration/**'],
    environment: 'node',
  },
});
