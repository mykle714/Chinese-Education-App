# Oracle run — 2026-12-02T07:17Z (shard-0-2, role REFRESH, zh only)

## Session budget
| Window | Session before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| resets 2026-12-02T08:10Z | 41.3% → 41.9% | 58.5% → 58.5% | 1 |

Ended by: **§6c case 1, batch converged.** The planner over the batch's own words printed `0 prompt(s) total across 0 script(s)`. One round per cron tick.

## Backup
`server/backups/det-20261202T071711Z-shard0-refresh.sql.gz` (44M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Work
`--discoverable --limit=50` (unsharded) planned 50 rows. All were `backfill-example-sentences` rows from the `sentenceSenseOrphan` drift probe (176 corpus-wide at the start). They were repaired with `--reconcile --words=<batch>`.

- There was 1 orphaned (segment, label) pair, again **由** `"from; by; via; through"`.
- Pass A (pair mapper): 1 prompt, answered `{"label": null}`. The old label spans several current senses.
- Pass B (segment tagger): 52 prompts produced 52 tags, with 0 untaggable and 0 failures. This was the first apply after pass A and it went straight through. The earlier rounds' convention was kept:
  - `from` for composition (由…组成): 14 sentences.
  - `by (agent)` for everything else: 38 sentences.

Rows refreshed (50, all already discoverable, reason = cross-row drift): 太极 女方 委员会 委派 子模型 守备 守卫 定亲 家务活 密码子 对口相声 小人物 居中 层报 州 工委 市场经济 常务 几何图形 强子 从母 快报 爱卫会 战斗群 手定 托管 接引 接手 接管 提级 提调 摩尼 支系统 政事 政府 政治局 日本银行 普鲁士 历数 书局 会意 会意字 有机分子 有神论 查加斯病 查夜 根 格网 极角 模组

No new words were promoted, because the refresh backlog is not dry. No content-policy drops. No CLUSTER REVIEW lines (the clusterer did not run).

## Verification
- Reviewed fields touched: 0. No batch word has an approve/flag validation.
- Discoverable rows without a level: 0. zh discoverable: 32742.
- `sentenceSenseOrphan` corpus-wide: **176 → 126**.
- Usage rose 0.6 session points, which fits a round of this size. Every answer was authored into the shard's answers file.

## Uncertain
- 婚礼的费用由男方和女方各承担一半 and 查加斯病是由一种小虫传播的 were tagged `by (agent)`, following the convention.
- 这块土地以前由联合国托管 was tagged `by (agent)`, for the trustee as agent.
