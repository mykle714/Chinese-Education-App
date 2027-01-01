# Plan credits for backfills

The Claude plan includes API credits each month ($200 on Ultra, $100 on Max). They expire
at the next billing cycle. This is how backfills use them before the oracle, and how they
stop at $200.

**Parent:** [README_BACKFILL_SCRIPT.md](../README_BACKFILL_SCRIPT.md) § "Shared backfill infrastructure".

## How a tick is decided

```
cron ─► backfill-router.sh ──┬─► credits-round.js   real API key, paid from credits
        (one shard per tick) └─► oracle-cron.sh     plan login, unchanged
```

Layer by layer:

| Layer | File (`server/scripts/backfill/`) | Job |
|---|---|---|
| Cron shim | `backfill-router.sh` | Picks credits or oracle for this shard, this tick |
| Round | `credits-round.js` | Picks rows, backs up, runs the steps, promotes |
| Step scripts | `run-log.js` → `initRunLog`, `shared/lib/runner.js` → `runBatched` | Send every paid call through the gate |
| Gate | `shared/lib/creditGate.js` → `CreditGate` | Counts each call; ends the run at the budget |
| Count | `shared/lib/creditLedger.js` → `CreditLedger` | One file per billing cycle |
| Prices | `shared/lib/pricing.js` | Real cost and worst-case cost of a call |
| Operator | `credit-ledger.js` | Show or correct the count |

Credits get the tick unless one of these is true; then the oracle runs, in the same tick:

- the feature is off, or `ORACLE_LANGS` leaves out `zh`
- a parked oracle round (`oracle-resume.<slug>.md`) still owns rows on this shard
- another shard is on credits
- under $2 is left, or it is within 48 hours of the renewal day
- there are no rows that credits can take
- a credits round failed in the last 6 hours

**No row goes to both.** Rows belong to a shard, and a shard belongs to whoever holds
`/tmp/oracle-backfill.<slug>.lock`. Both launchers take that same lock. A second lock
(`/tmp/backfill-credits.lock`) keeps credits to one shard at a time, so the other shards
keep using the plan's weekly allowance, which also expires.

**Separate processes.** Oracle mode overwrites `ANTHROPIC_API_KEY` on purpose
(`run-log.js` → `ORACLE_MODE`), so one process can never do both.

## The hard stop

Anthropic documents no way to read the remaining credit, and once credits run out, calls
carry on against purchased credits. So we count, and stop ourselves.

1. Before a call, the gate reserves its **worst case**: one token per byte of input, and
   every token `max_tokens` allows.
2. If that does not fit under the budget, the call is not made and the process exits 75.
   Rows already finished are saved; the rest stay pending for the oracle.
3. After the reply, the reservation is replaced by the real cost from `usage`.

Consequences:

- It stops slightly **under** $200, never over. Parallel processes share the file and
  cannot both take the last dollars.
- It exits instead of throwing, because step scripts record a thrown error as a bad row.
- A batch is split to fit. A process that dies mid-call keeps its worst case on the count.
- A model missing from `PRICING_PER_MTOK` stops the run: add its price first.

**What the count cannot see.** Only scripts that call `initRunLog` with an Anthropic client
on the host are counted. These are not:

- the live app (`server/services/anthropicClient.ts`) and lazy enrichment, which run inside
  the backend container
- `test-ai-enrichment*.js` and `scripts/analysis/imposterObjects/lib.mjs`
- a call the SDK silently re-sent after a dropped connection (counted once)

If the app's keys belong to the same Console organization, its use comes out of the same
credits. Lower `BACKFILL_CREDITS_BUDGET_USD` to leave room, or correct the count with
`credit-ledger.js --set-used`.

## What a credits round does

1. **Refresh:** up to 100 shipped rows with out-of-date steps.
2. **If there are none, new words:** 25 at a time, in the planner's order. One call screens
   them, every pending step runs, and `promote-discoverable.js` decides what goes live.

Steps, validators, backups and the promotion bar are the oracle round's own.

Left to the oracle, because each needs judgement this script does not have:

- shipped rows needing a step with a `driftProbe` (`chinese/backfill-breakdown-senses`,
  `chinese/backfill-example-sentences`), which must be reconciled, not regenerated
- new words the screen holds: possible slurs, explicit content, or a doubtful reading
- words still incomplete after three passes

Held words are listed in `server/logs/credit-skip.<cycle>.json` for that cycle.

Four steps can use the half-price Batches API (`BATCHABLE_STEPS`). It is used for 50 rows
or more, and never in the last 24 hours of a cycle, since a batch can take that long. The
shard stays locked while a batch runs.

## Settings

In the repo-root `.env`, which `run-ppe.sh` loads. Nothing changes until the first is set.

| Variable | Default | Meaning |
|---|---|---|
| `BACKFILL_CREDITS_RENEWAL_DAY` | unset = off | Day of the month the plan renews (1–31; UTC). A short month uses its last day |
| `BACKFILL_CREDITS_BUDGET_USD` | `200` | Where to stop |
| `BACKFILL_CREDITS_ALLOW_OVERRUN` | unset | `1` = keep counting but do not stop, for one deliberate paid run |
| `BACKFILL_CREDITS_DIR` | `server/logs` | Where the count is kept |

`ANTHROPIC_API_KEY` must belong to the Console organization linked to the plan
(claude.ai → Settings → Billing), and the credits must be claimed there.

Once the first is set, **every** backfill run through `run-ppe.sh` counts and stops, including ones
started by hand.

Nothing is spent for 48 hours from the start of the renewal day, because Anthropic adds the
new credits "shortly after" the plan payment without giving a time.

## Running it

```bash
cd server
scripts/backfill/run-ppe.sh scripts/backfill/credit-ledger.js                    # how much is used
scripts/backfill/run-ppe.sh scripts/backfill/credit-ledger.js --set-used=37.50   # match the Console
DRY_RUN=1 SHARD=0/2 ORACLE_LANGS=zh scripts/backfill/backfill-router.sh          # what would it pick
```

- Round log: `server/logs/credits-round.<slug>.log`
- Count and spending log: `server/logs/credit-ledger.<cycle start>.jsonl`. Never delete the
  current one: the count would restart at $0.
- After a failure: fix it, then delete `server/logs/credit-pause` to retry at once.

Tests: `server/__tests__/planCredits.test.ts`, `server/__tests__/backfillRouter.test.ts`.
