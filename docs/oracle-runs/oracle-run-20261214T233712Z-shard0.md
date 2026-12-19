# Oracle run 20261214T233712Z — shard 0/2 (zh, refresh)

Autonomous cron round, `--shard=0/2`, `ORACLE_LANGS=zh`, weekly cap 90%.

## Session budget

| Window | weekly_all before | weekly_all after | five_hour | Rounds |
|---|---|---|---|---|
| 2026-12-14 ~23:37Z → ~23:55Z | 12.6% | 12.6% | null | 1 |

**What ended the run:** §6c case 1, convergence. `oracle-plan.js --words=<batch> --shard=0/2` printed
`0 prompt(s) total across 0 script(s)`. Weekly usage did not move (12.6% → 12.6%). This is one
small, icon-judge-only round, well under the resolution of the reading. All 204 prompts were
captured to `oracle-prompts.shard-0-2.jsonl` and answered from `oracle-answers.shard-0-2.jsonl`.
No answer came from outside the session.

## Backup

`server/backups/det-20261214T233712Z-shard0-refresh.sql.gz` (61M)
Restore: `gunzip -c server/backups/det-20261214T233712Z-shard0-refresh.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Batch (refresh, `--discoverable --limit=100 --shard=0/2`)

100 discoverable zh rows; the only pending step was `backfill-icons` v5 (required since 2026-12-13, no stamp).
乘用车 … 二婚头 (乘/九/乳/干/乱/了/事/二 prefixes); the exact list is in `/tmp/sp0/batch.txt` for the duration of this boot.

## Per script

| Script | Links | Prompts authored | Validator failures | Rows linked | iconId NULL |
|---|---|---|---|---|---|
| backfill-icons v5 | 5 (90 → 74 → 27 → 9 → 4) | 204 | 0 | 97 (16/47/17/4/3 per link + 10 needing no prompt) | 3 |

**NULL (below the score floor after ≥3 judged candidates):** 乳香 (frankincense), 乱真 (pass off as genuine), 二奶 (mistress).
These count as a completed step.

## Judgment samples

- **Rejected on content grounds:** Erotic-category "Breast" icons offered for 乳化, 乳山市, 乳草, 乳部 and 乳头. 乳部 ended on *Bra* (3/5); 乳头 ended on *Baby Bottle* (the feeding-teat sense).
- **Weak accepts (3/5), worth a human glance:** a generic map pin for the districts 九原区/九台区/乳山市/二七区; 九九重阳 → Flower; 九流 → philosopher; 事略 → Book; 乱花钱 → Shopping Cart; 乱子 → Warning; 九牛一毛 → Ox.
- **icons8 nondeterminism:** 九牛一毛 and 乱子 re-captured judge prompts after an earlier accept, because search returned a different candidate set on re-run. Both converged within 5 links.

## Guardrails

- `discoverable_without_level` = 0.
- 100 rows had backfill-icons `ranAt` after the run start with `id % 2 = 0`. That matches the batch, so nothing outside it was stamped.
- Validator-approved/flagged rows with an example-sentences `ranAt` after the start: 0. No validatable field is written by this step.
- No promotions (refresh round), no A1.5 decisions, no `⚠ CLUSTER REVIEW` lines, no §3c content-policy drops, no cross-row drift touched (no clusterer run).

## Uncertainties

- I wrote and judged every answer myself, which is inherent to oracle mode. The weak accepts above are the lowest-confidence links.
