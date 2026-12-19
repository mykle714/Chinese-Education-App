# Oracle run 20261209T023223Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-09 02:32Z → ~03:40Z | 55% → 55% (54.8) | not reported | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261209T023223Z-20261209T023223Z-shard-2-4.sql.gz`. Another shard's later backup may prune it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
固态硬盘#24010 L5 · 固然#24014 L5 · 固若金汤#24018 L6 · 固镇县#24022 L6 · 固体物理#24026 L6 · 圆面饼#24510 L5 · 寿光市#26762 L6 · 寿喜烧#26766 L5 · 寿带#26770 L6 · 寿礼#26778 L6 · 寿丰#26786 L6 · 寿阳#26790 L6 · 大提琴#27834 L4 · 子囊菌#31010 L6 · 小犬座#34394 L6 · 巨响#36378 L5 · 差旅#36434 L5 · 影响力#39518 L5 · 把酒言欢#45030 L6 · 卷饼#46978 L4 · 扬琴#47990 L6 · 换房旅游#48022 L6 · 摩旅#48562 L6 · 文旅部#50970 L6 · 断灭论#51722 L6

- Rejected by the promoter: none. No slur or explicit words were dropped.
- Corpus zh discoverable: **45,966** after this round. This is a moving subset, and the other shards promote in parallel.

## Per script
- Upstream steps (definitions, POS, word-forms, level, frequency, clusters, long definitions): done.
  - The 寿 family (寿光市, 寿喜烧, 寿带, 寿礼, 寿丰, 寿阳) stores its pinyin as "shoù", the known où malformation. It is flagged here and was not fixed.
  - 摩旅's gloss is a noun, but the word is also a verb ("to travel by motorcycle").
- **example-sentences:** done.
  - The reviewer rejected the original 固态硬盘 s0 sentence; the replacement was accepted.
  - Seg-audit split flags: 较好 (送什么寿礼比较好), 个人 (两个人), 都会 (寿光市都会举办), 不想 (你想不想).
- **classifier:** 25 updated: 10 got a classifier and 15 got none. 子囊菌 got ["种"].
- **breakdown-senses:** 25 updated.
  - 差 in 差旅 got the closest available label ("to fall short"). Its real reading here is chāi, "errand", and 差 has no such cluster.
  - The place-name breakdowns (固镇县, 寿光市, 寿丰, 寿阳) got best-guess senses.
- **breakdown-elaboration:**
  - 12 notes, all accepted by the reviewer:
    - **sound:** 寿喜烧
    - **origin:** 固若金汤, 扬琴, 摩旅
    - **image:** the rest
  - 13 words got no note.
  - 扬琴's draft was shortened to fit the 100-character cap.
- **superposition-groups:** 0 prompts (all 55 characters were already current); 25/25 rows complete.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows missing enrichment (POS, longdef, examples, frequency, breakdown, difficulty) | 0 |
| Validator overwrites | 0 |
| Discoverable rows with no level (corpus) | 0 |
| breakdownSenseOrphan (corpus) | 0 |
