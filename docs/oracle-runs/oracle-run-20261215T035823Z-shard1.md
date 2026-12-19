# Oracle run — 2026-12-15T03:47Z → 03:58Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** convergence — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| single (five_hour not open / null) | 15.2% → 15.2% | 1 | none |

Flat reading: this was a small icon-judge round (~200 short prompts), and every answer came from `server/logs/oracle-answers.shard-1-2.jsonl`, which I authored. Earlier icon rounds also moved weekly_all by only 0–0.3 points. Not treated as an anomaly.

The previous tick (03:27Z) aborted at §2 because the cow stack was down for a deploy. This round started after the stack had been back up for about 18 minutes.

## Backup
`server/backups/det-20261215T034708Z-s12.sql.gz` (61M). Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
Because KEEP=1 is shared, it pruned shard 0's `det-20261215T033710Z-shard02-0337.sql.gz`. That is expected.

## Words
100 zh rows that were already discoverable (假定 … 备战, id % 2 = 1). They were refreshed for `backfill-icons` v5, a step that was pending (no v5 stamp). No `--new` work was done and nothing was promoted.

## Per script
`backfill-icons` (v5): the judge chain went 98 → 72 → 22 → 7 → 1 → 0 prompts, with Errors 0 on every apply. **93 rows were linked to an icon. 7 were stamped `iconId` NULL:** 假性, 偏偏, 停职, 做派, 假小子, 偏微分, 做工作. Two batch rows had no prompt in the initial capture, so the first link held 98 prompts. 偏关县's China-flag accept was captured twice because icons8 returned a different flag variant, which produced a new promptId.

## Sample judgments
- Accepted 偏关县 → China flag (the county is in Shanxi).
- Rejected candidates where icons8 matched a single character rather than the word: Duty Free for 停职, Remote TV for 偏远, LINE logo for 停火线, Short Film for 做空.

## Uncertain (worth a human look)
- 偏题 was accepted at score 2 (an ask-question bubble).

## Incident: empty `--words=` export
The run script was made by copying the previous round's script with `sed s/r0147/$R/`, where R=`r0347.shard-1-2`. That doubled the shard suffix in the batch path, so the path did not exist and `--words=` came out empty. The first export ran over the whole pending icon scope and captured more than 1,366 prompts for unrelated words before I killed it.
- **Export mode only:** no DB writes and no Anthropic calls.
- It did make live icons8 search requests.

I rewrote the script with a hard-coded batch path and a guard that refuses to run when the word list is empty. The prompts file was reset before the real export.

## Guardrails
§5 results: reviewed fields moved = 0; discoverable_without_level = 0; rows_with_orphaned_sense = 0. There were no content-policy drops.
