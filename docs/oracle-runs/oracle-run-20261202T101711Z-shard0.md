# Oracle run — 2026-12-02T10:17Z (shard-0-2, role REFRESH, zh only)

## Session budget
| Window | Session before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| resets 2026-12-02T13:10Z | 16.9% → 18.2% | 60.4% → 60.5% | 1 |

Ended by: **§6c case 1, batch converged.** The planner over the batch's own words printed `0 prompt(s) total across 0 script(s)`. One round per cron tick.

## Backup
`server/backups/det-20261202T101713Z-20261202T101711Z-shard0-refresh.sql.gz` (44M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Work
`--discoverable --limit=50` (unsharded) planned 26 rows. All were `backfill-example-sentences` rows from the `sentenceSenseOrphan` drift probe (26 corpus-wide at the start, which is the last of the 由 campaign). Repaired with `--reconcile --words=<batch>`.

- 1 orphaned (segment, label) pair: **由** `"from; by; via; through"`.
- Pass A (pair mapper): 1 prompt, answered `{"label": null}`. The old label spans several current senses.
- Pass B (segment tagger): 26 prompts gave 26 tags, with 0 deleted and 0 failures. All were tagged `preposition`.
  - `from` for composition 由…组成 (4): 酸根, 金门县, 类木行星, 首字母.
  - `by (agent)` for the other 22 (由选举团选出来, 由销售部门负责, 由双球菌引起, 由蚊子传播, 由党委来决定 …).

Rows refreshed (26, all already discoverable, reason = cross-row drift): 选士 选举人团 选举团 部委 部门 酸根 金门县 铁道部 开球 开头 隐性基因 双球菌 双职工 雷神公司 电力机车 领航 领头 类木行星 养母 首 首字母 首都领地 高工 高院 黄热病 党委

No new words were promoted, because this round was spent on the refresh backlog. There were no content-policy drops and no CLUSTER REVIEW lines (the clusterer did not run).

## Verification
- Reviewed fields touched: 0. Discoverable rows without a level: 0. zh discoverable: 32842.
- `sentenceSenseOrphan` corpus-wide: **26 → 0**. `breakdownSenseOrphan`: 0.
- A post-round `--discoverable` plan prints **"Nothing pending"**. Starting next tick, the refresher falls through to `--new --shard=0/2`.
- Usage rose 1.3 session points for a ~27-prompt round. Every answer was authored into the shard's answers file.

## Uncertain
- 由双球菌引起 / 由隐性基因决定 (cause) were tagged `by (agent)`, not `because of / due to`. 因为 / due to would fit a clause-level cause. Here 由 introduces the agent of a passive-like 是…的 frame, so I chose `by (agent)`.
- 由蚊子传播 (vector) was tagged `by (agent)`, consistent with the previous round. `via / through` is defensible.
