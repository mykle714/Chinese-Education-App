# Oracle run 20261207T200209Z — shard 0/4 (REFRESH worker, zh only)

- **Scope:** `--discoverable` (unsharded) reported nothing pending, so the round fell through to §3b `--new --shard=0/4`.
- **Batch (24):** 平减, 床上戏, 床单, 床边, 张扬, 张静初, 心静, 爱奇艺, 手工艺, 手艺, 才艺技能, 扬, 扬子江, 扬科维奇, 扬言, 文艺复兴, 文静, 东床, 棕红, 棕背田鸡, 棕色, 棕头雀鹛, 棕黄, 树液
- **Dropped:** 床技 (explicit-sexual; its only sense is "sexual prowess"). Logged in `server/logs/oracle-concerns.md` and `oracle-excluded-words.json`.
- **Backup:** `server/backups/det-20261207T200209Z-shard0-4-refresh.sql.gz`
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 24 of 24 promoted, 0 not ready. zh discoverable is now 42979.
- **Usage:** weekly_all 19% at the end. All answers came from `oracle-answers.shard-0-4.jsonl`.

## Per script
| Script | Rows | Notes |
|---|---|---|
| frequency-score | 24 | |
| cluster-definitions | 24 | |
| long-definitions | 24 | 扬子江 and 东床 went over the length cap and were retried |
| longdef-citations | 24 | 0 prompts; apply stamped |
| example-sentences | 24 | 3 sentences per word, plus a coverage sentence for 张扬's director sense; 11 segmentation errors reported (see below) |
| classifier | 24 | 8 with a measure word |
| breakdown-senses | 23 | Name and transliteration words carry review notes |
| breakdown-elaboration | 23 | 平减 and 树液 were rejected as restating the definition, so they have no note. The 扬子江 origin note was rewritten to open with the quoted translation. |
| superposition-groups | 23 | 0 prompts, 23 of 23 complete |

## Segmentation errors reported
Each of these was resplit before tagging:
- 不觉
- 成了 (twice)
- 小的
- 学门
- 起手
- 得很
- 变活
- 家的
- 事先
- 本能 (成本 + 能不能)
- 只是 (一只 + 是)

## Verification
- Validated fields moved: 0
- `discoverable_without_level`: 0
- `rows_with_orphaned_sense`: 0

## Flags
- **爱奇艺:** the stored reading is the toneless "ai"; the expected reading is "ài".
- **张扬 and 扬:** each carries a merged proper-noun sense (the director Zhang Yang; the surname Yang).
- **Surname gap:**
  - 王 and 张 have no surname cluster.
  - In 东床's sentences, 王 was tagged "king / monarch", and 张 (in 老张) was tagged with no sense.
  - In the 张静初 breakdown, 张 is mapped to "to open up / spread", with a review note.
