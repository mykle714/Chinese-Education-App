# Oracle run — 2026-12-02T06:17Z (shard-0-2, role REFRESH, zh only)

## Session budget
| Window | Session before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| resets 2026-12-02T08:10Z | 34.7% → 36.3% | 57.9% → 58.0% | 1 |

Ended by: **§6c case 1 — batch converged** (planner over the batch's own words: `0 prompt(s) total across 0 script(s)`). One round per cron tick, as instructed.

## Backup
`server/backups/det-20261202T061711Z-shard0-refresh.sql.gz` (44M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Work
`--discoverable --limit=50` (unsharded) planned 50 rows, all `backfill-example-sentences` from the
`sentenceSenseOrphan` drift probe (226 corpus-wide at start). Repaired with `--reconcile --words=<batch>`.

- 1 orphaned (segment, label) pair, again **由** `"from; by; via; through"` (split into `by (agent)` / `from` /
  `because of / due to` / `via / through` / `to follow`).
- Pass A (pair mapper): 2 prompts, both answered `{"label": null}` (the old label names several current senses).
  A second pass-A prompt appeared because the sample set changed after one sentence (原子核由质子和中子组成)
  was tagged on the first apply from an existing answer.
- Pass B (segment tagger): 49 distinct prompts (50 sentences; 水分子 appears twice) → 50 tags, 0 untaggable,
  0 failures, plus the 1 earlier tag = 51 total. Convention kept from the 05:17Z round: `from` for composition
  (由…组成/构成/聚合而成, 16 sentences); `by (agent)` for everything else, including causes (由…引起/决定/传播).

Rows refreshed (50, all already discoverable, reason = cross-row drift): 分子 分发 分系统 功能群 加委 胜利者 包 包干 包办 北方工业 南沙群岛 原子 原子核 原子论 原生质 原虫 受托人 受托者 口实 吃住 合议 合体字 名角 单眼 单质 单体 向导 四大 回归热 因故 国新办 国办 在地 地区法院 地核 基因 基音 压场 外交事务 外务 外科医生 外办 多元论 多种 多足动物 多党制 大一统 大法官 大义 天时

No new words promoted (refresh backlog not dry). No content-policy drops. No CLUSTER REVIEW lines (no clusterer run).

## Verification
- Reviewed fields touched: 0; no batch word has an approve/flag validation.
- Discoverable rows without level: 0. zh discoverable: 32742.
- `sentenceSenseOrphan` corpus-wide: **226 → 176**.

## Process note
Apply mode captures the next chain link into the prompts file. Re-running *export* after an apply wipes it and
only re-captures pass A, which cost one extra apply pass this round. After pass A, re-run **apply**, not export.

## Uncertain
- 这种病可能由多种原因引起 and 疟疾是由一种原虫引起的 were tagged `by (agent)`. `because of / due to` is a defensible
  alternative for causes. The choice follows the previous round so the corpus stays consistent.
- 政府由几个政党一起组成 was tagged `from`, read as composition.
