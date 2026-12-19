# Oracle run — 2026-12-02T09:17Z (shard-0-2, role REFRESH, zh only)

## Session budget
| Window | Session before → after | weekly_all before → after | Rounds |
|---|---|---|---|
| resets 2026-12-02T13:10Z | 9.9% → 10.2% | 59.8% → 59.8% | 1 |

Ended by: **§6c case 1, batch converged.** The planner over the batch's own words printed `0 prompt(s) total across 0 script(s)`. One round per cron tick.

## Backup
`server/backups/det-20261202T091715Z-shard0-refresh.sql.gz` (44M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Work
`--discoverable --limit=50` (unsharded) planned 50 rows, all `backfill-example-sentences` from the `sentenceSenseOrphan` drift probe (76 corpus-wide at the start). Repaired with `--reconcile --words=<batch>`.

- 1 orphaned (segment, label) pair, again **由** `"from; by; via; through"`.
- Pass A (pair mapper): 1 prompt, answered `{"label": null}` (the old label spans several current senses).
- Pass B (segment tagger): 52 prompts → 52 tags, 0 untaggable, 0 failures. All tagged `preposition`.
  - `from` for composition 由…组成 (联合王国由四个部分组成; 复数由实部和虚部组成): 9 sentences.
  - `by (agent)` for everything else: 43 sentences (由政府统建, 由军委会做出的, 由蚊子传播, 由谁来付 …).

Rows refreshed (50, all already discoverable, reason = cross-row drift): 统建 统战部 统管 统考 统配 统领 经管 经费 绿营 维德角 县级 总务 织造 联合王国 听断 脱脱 自主 自底向上 自治机关 自然人 自留山 船上交货 船方 苦果 处分 行令 行政权 行政部门 行会 卫理公会 复数 西沙区 角蛋白 角质素 解说 计分 词素 试飞员 警备 象皮病 资 质料 起居 军事部门 军委会 军机 轮值 运出运费 运单 运脚

No new words promoted (refresh backlog not dry). No content-policy drops. No CLUSTER REVIEW lines (the clusterer did not run).

## Verification
- Reviewed fields touched: 0. Discoverable rows without a level: 0. zh discoverable: 32817.
- `sentenceSenseOrphan` corpus-wide: **76 → 26**. One more round should clear it, after which the refresher falls through to `--new`.
- Usage rose 0.3 session points, consistent with a ~53-prompt tagging round. Every answer was authored into the shard's answers file.

## Uncertain
- 象皮病是由蚊子传播的 was tagged `by (agent)`. An earlier round tagged the similar 由动物传给人 as `from` (source); `via / through` (vector) is also defensible.
- 由…出资 / 由…付 (payer) tagged `by (agent)`.
