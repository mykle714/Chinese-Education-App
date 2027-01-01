# Plan credits for backfills — deploy runbook

> **TEMPORARY — delete once verified on PPE.** Status: **NOT DEPLOYED.**
> Background: [PLAN_CREDITS_BACKFILL.md](./PLAN_CREDITS_BACKFILL.md).

## Why this is nonstandard

It needs a new `.env` value and a crontab change on PPE. No migration. Deploying the code
alone changes nothing: the crontab still calls `oracle-cron.sh`, and the feature is off.

## Before you start (owner)

1. In claude.ai → Settings → Billing, link the Console organization and claim the API credits.
2. Note the day of the month the plan renews.
3. Check that `ANTHROPIC_API_KEY` in PPE's repo-root `.env` is a key from that organization.
4. Check whether the app's own keys (`ANTHROPIC_API_KEY`, `DICT_AI_API_KEY`,
   `VOICE_AI_API_KEY`) are in it too. If so, pick a budget below 200 to leave room.

## Steps (in this order)

1. Deploy with `/deploy`. PPE has uncommitted edits to `oracle-cron.sh`,
   `oracle-backfill.md` and `oracle-excluded-words.json`; this change touches none of them.
2. Add to PPE's repo-root `.env`: `BACKFILL_CREDITS_RENEWAL_DAY=<day>`, and
   `BACKFILL_CREDITS_BUDGET_USD=<amount>` if it is not 200.
3. If anything was already spent this cycle, copy the figure from the Console's billing page:
   `cd server && scripts/backfill/run-ppe.sh scripts/backfill/credit-ledger.js --set-used=<dollars>`
4. Preview: `DRY_RUN=1 SHARD=0/2 ORACLE_LANGS=zh scripts/backfill/backfill-router.sh`.
   It lists the words a credits round would take, then does the oracle's own dry run.
5. `crontab -e`: in the two zh lines, change `oracle-cron.sh` to `backfill-router.sh`.
   Keep everything else on the lines.

## Verify

| # | Check | Expected |
|---|---|---|
| V1 | `tail server/logs/credits-round.shard-*.log` after both shards tick | one shard says `Credits round done`; the other ran the oracle |
| V2 | `cd server && npm run cron:health` | both `oracle-backfill.shard-*` jobs healthy |
| V3 | `credit-ledger.js` against the Console's usage page for the same key | within a few cents |
| V4 | a word from the round, opened in the app | complete card, sensible content |
| V5 | the ledger after the budget is used | a little under the budget, and oracle rounds continue |

V3 is the one that matters most: if the Console shows more than our count, something else is
spending from the organization. Lower the budget.

## Roll back

Put `oracle-cron.sh` back in the two crontab lines. To stop all counting too, remove
`BACKFILL_CREDITS_RENEWAL_DAY` from `.env`. Content written by a credits round stays; the dump
taken before it is `server/backups/round-*-credits.sql.gz`.
