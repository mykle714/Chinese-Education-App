# Oracle run — 2026-12-02T08:17Z (shard-0-2, role REFRESH, zh only)

## Session budget
| Window | Session before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| resets 2026-12-02T13:10Z | 1.6% → 2.3% | 59.1% → 59.2% | 1 |

Ended by: **§6c case 1, batch converged.** The planner over the batch's own words printed `0 prompt(s) total across 0 script(s)`. One round per cron tick.

## Backup
`server/backups/det-20261202T081711Z-shard0-refresh.sql.gz` (44M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Work
`--discoverable --limit=50` (unsharded) planned 50 rows. All were `backfill-example-sentences` rows from the `sentenceSenseOrphan` drift probe (126 corpus-wide at the start). They were repaired with `--reconcile --words=<batch>`.

- There was 1 orphaned (segment, label) pair, again **由** `"from; by; via; through"`.
- Pass A (pair mapper): 1 prompt, answered `{"label": null}`. The old label spans several current senses.
- Pass B (segment tagger): 51 prompts produced 51 tags, with 0 untaggable and 0 failures. Labels used:
  - `from` for composition (由…组成/构成) and source (土壤由母质变成; 由动物传给人): 16 sentences.
  - `via / through` for a connecting medium (神经索之间由横神经连接; 两座城市由一条高速公路相连): 2 sentences. Earlier rounds never used this label.
  - `by (agent)` for everything else: 33 sentences. This includes 由…引起 (caused by), which matches the earlier rounds' handling of 疟疾是由一种原虫引起的.
- Process slip: I deleted the shard prompts file after the first apply, before authoring. The apply had captured the 51 tagger prompts in it. A second apply recaptured them, and nothing was written in between.

Rows refreshed (50, all already discoverable, reason = cross-row drift): 横神经 欧洲议会 正角 母质 水冰 水利部 治保 波状热 海基会 海军上校 海军中校 满人 无机物 照理 营办 片麻岩 物质 特任 特派员 率领 球菌 理应 环节 环节动物 甲基 男家 当事国 发包 发现号 白羊朝 百胜 直积 相连 省级 神女 神治国 福利事业 科布多 立克次体 立法机关 等离子 等离子体 管家 管治 红衣主教 索国 组合 组成 统 统制

No new words were promoted, because the refresh backlog is not dry. No content-policy drops. No CLUSTER REVIEW lines (the clusterer did not run).

## Verification
- Reviewed fields touched: 0. Discoverable rows without a level: 0. zh discoverable: 32767.
- `sentenceSenseOrphan` corpus-wide: **126 → 76**. About two more rounds at this rate should clear it.
- Usage rose 0.7 session points, which fits a round of this size. Every answer was authored into the shard's answers file.

## Uncertain
- 由横神经连接 and 由一条高速公路相连 were tagged `via / through`, not `by (agent)`.
- 哈勃望远镜是由发现号送上太空的 was tagged `by (agent)` (the shuttle as agent). `via / through` would also be defensible.
- 由…引起 was tagged `by (agent)`. `because of / due to` would arguably be closer.
