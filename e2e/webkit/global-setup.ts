/**
 * Fail the whole WebKit smoke run up front when the dev app is not reachable, with one
 * message that says what to start — instead of every test timing out on page.goto.
 * Docs: docs/WEBKIT_SMOKE_TESTS.md § "Running".
 */
import type { FullConfig } from '@playwright/test';

const PROBE_ATTEMPTS = 10;
const PROBE_DELAY_MS = 3_000;

export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:3000';
  // Two probes: the client (Vite) and the API behind its /api proxy. /api/health answers
  // without auth (server health route), so a 200 proves the whole chain is up.
  for (const path of ['/', '/api/health']) {
    const url = new URL(path, baseURL).toString();
    // Retried for ~30 s: the dev backend runs under nodemon, which restarts on every
    // server file save, so a single probe can land in a restart and see 500/refused.
    let status: number | string = 'not probed';
    for (let attempt = 0; attempt < PROBE_ATTEMPTS && status !== 200; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, PROBE_DELAY_MS));
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        status = res.status;
      } catch (err) {
        // undici puts the socket error (ECONNREFUSED, …) on `cause`.
        const e = err as { cause?: { code?: string }; message?: string };
        status = e.cause?.code ?? e.message ?? String(err);
      }
    }
    if (status !== 200) {
      throw new Error(
        `WebKit smoke tests: ${url} is not reachable (${status}).\n` +
          `These tests drive the already-running dev app and do not start it. Bring the stack up\n` +
          `(cow-frontend on :3000, cow-backend on :5000, cow-postgres — see docs/DOCKER_COMMANDS.md)\n` +
          `or point E2E_BASE_URL at a running instance.`,
      );
    }
  }
}
