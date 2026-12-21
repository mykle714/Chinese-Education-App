/**
 * arena-cron.ts — the hourly PPE driver for the Arena (docs/ARENA_FEATURE.md § 10).
 *
 * WHY A SEPARATE FILE FROM arena-tick.ts. `arena-tick.ts` is the DEV trigger and
 * carries test scaffolding — most importantly `--seed-opt-ins`, which opts every
 * user in the database into next week. That flag must not exist on any code path
 * a scheduler can reach. This file is the production entry point and takes no
 * arguments at all: there is no way to ask it to do anything except the real
 * hourly pass at the real current time.
 *
 * WHAT IT DOES. One call to ArenaService.tick(), which resolves closed arenas
 * BEFORE forming new ones. That order is not a preference — resolution releases
 * members' live seats and formation consumes them, so forming first makes an
 * outage self-escalating (last week's unresolved arenas hold every seat, the new
 * formation is rejected by uq_arena_member_live, and nobody races). tick() exists
 * so the ordering cannot be got wrong at a call site; do not inline the two calls
 * here.
 *
 * IDEMPOTENT. Formation checks arenaExistsForBucket, resolution guards on
 * `resolvedAt IS NULL`. A retry, a double-fire, or a systemd catch-up run after a
 * reboot is harmless — which is what makes `Persistent=true` safe on the timer.
 *
 * EXIT CODE IS THE MONITORING SIGNAL. Exiting non-zero is how a failure becomes
 * visible in `systemctl --user status cow-arena` instead of being buried in the
 * log file, so every failure path must exit 1.
 *
 * HEARTBEAT. The pass runs inside runWithCronHeartbeat('arena', …), which records
 * start / success / error text in cron_heartbeats (migration 225,
 * docs/CRON_HEARTBEATS.md) for `npm run cron:health`. Stranded members are recorded
 * as a failure (a soft error — the pass completed but found a bug), a throw as a
 * failure with its stack; either way the exit code below is unchanged.
 *
 * Run on PPE by the cow-arena systemd user timer:
 *   docker exec cow-backend node dist/scripts/arena-cron.js
 */
import { arenaService } from '../dal/setup.js';
import { runWithCronHeartbeat } from './shared/cronHeartbeat.js';

async function main() {
  const startedAt = new Date();
  // Every line is prefixed with an ISO timestamp: this appends to a long-lived
  // log file, so a bare message cannot be tied back to the hour it came from.
  console.log(`[${startedAt.toISOString()}] arena-cron: start`);

  const { resolved, formed, stranded } = await runWithCronHeartbeat('arena', async () => {
    const result = await arenaService.tick(startedAt);
    return {
      result,
      softError:
        result.stranded > 0 ? `${result.stranded} opted-in member(s) have no live arena (stranded)` : null,
    };
  });

  const elapsedMs = Date.now() - startedAt.getTime();
  console.log(
    `[${new Date().toISOString()}] arena-cron: done — resolved ${resolved}, formed ${formed}, ` +
      `stranded ${stranded} (${elapsedMs}ms)`,
  );

  // `stranded` is the count of opted-in members whose week has opened and who are
  // in no arena — always a bug (see ArenaService.countStranded). It is logged
  // here AND exits non-zero so it reaches `systemctl --user status cow-arena`
  // rather than only this file: the failure it detects is otherwise silent, and
  // a silent failure in this job costs a user their whole week.
  if (stranded > 0) {
    console.error(
      `[${new Date().toISOString()}] arena-cron: ${stranded} opted-in member(s) have no live arena`,
    );
    process.exitCode = 1;
  }
}

main()
  // `process.exitCode` rather than a hard 0: main() sets it to 1 when the pass
  // detected stranded members, and an unconditional exit(0) here would erase
  // exactly the signal the systemd unit is watching for.
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((err) => {
    // The pg pool holds the event loop open, so an explicit exit is required in
    // both directions — without it a successful run would hang the systemd unit
    // until its timeout and be recorded as a failure.
    console.error(`[${new Date().toISOString()}] arena-cron: FAILED`, err);
    process.exit(1);
  });
