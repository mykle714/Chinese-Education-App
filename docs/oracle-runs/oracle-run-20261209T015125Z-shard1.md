# Oracle run 20261209T015125Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T011718Z-shard1-r0117d9.sql.gz`. The shard-3/4 backup (`det-20261209T014710Z-shard3-r0147`) has since pruned it (KEEP=1 is shared across shards).
- **Batch (24):** 求欢, 消灭, 灭口, 灭掉, 灭火器, 灭绝人性, 灭虫宁, 灭顶, 犬, 班固, 现充, 琴, 琴通宁, 环球旅行, 生还, 男欢女爱, 破灭, 紫寿带, 丝囊, 联欢会, 胶囊旅馆, 苦集灭道, 万寿山, 补充
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 54%; five_hour returned null.
- **Content-policy drops:** none. 求欢 and 男欢女爱 are sexual-themed but not explicit, so they were kept.

## §5 verification
- 24/24 discoverable.
- 0 rows are missing exampleSentences, longDefinition or definitionClusters.

## Step notes
- **Long definitions:** I rejected my own drafts for 犬 and 琴通宁. The adjudicator picked the retry (`winner: opus`) for both.
- **Cluster review:** 苦集灭道 keeps the cluster "also called 四谛". That is a cross-reference note, not a gloss.
- **Example sentences:** the reviewer rejected 3 sentences, and all 3 rewrites were accepted.

  | Word | Rejected sentence | Reason | Rewrite |
  |---|---|---|---|
  | 消灭 #1 | 风俗慢慢消灭了 | unnatural | 物质不会凭空【消灭】… ("to perish") |
  | 消灭 #2 | used 发生消灭 | unnatural | 电子和正电子相遇以后会互相【消灭】，变成光。(annihilation, physics) |
  | 补充 #2 | — | awkward translation | 我对他的发言做了一点【补充】。(noun) |

  Seg-audit split 7 segments: 层楼, 来得, 真是, 加点, 个人, 歌唱, 不合.
- **Breakdown senses:** 12 `BREAKDOWN SENSE REVIEW` notes.
  - Characters with no fitting candidate sense:
    - 班 in 班固: no surname sense.
    - 现 in 现充: abbreviates 现实, "real life".
  - Transliteration syllables with no transliteration sense:
    - 琴/通/宁 in 琴通宁 ("gin and tonic").
    - 宁 in 灭虫宁 (bephenium).
- **Breakdown elaboration:** 5 notes were rejected. 4 were repaired to no note, and 1 was rewritten.
  - No note: 灭绝人性, 环球旅行 and 生还 restated their definition. 丝囊's draft wrongly called a spinneret a pouch.
  - Rewritten: 万寿山 now has an origin note (the Qianlong Emperor renamed the hill in 1751 for his mother's 60th birthday).
  - 琴通宁 is marked kind `sound`.
- **Classifier:** 10 words got a classifier:
  - 灭火器: 个/台
  - 犬: 只/条
  - 琴: 把/张
  - 紫寿带: 只
  - 联欢会: 场/个
  - 胶囊旅馆: 家
  - 万寿山: 座
  - 琴通宁: 杯
  - 灭虫宁: 片
  - 现充: 个
- **Superposition:** 0 prompts. The apply stamped all 22 multi-character rows.

## Flags for a human
- **cedict pinyin typo:** 万寿山 and 紫寿带 have the tone-marked `shoù` from cedict, though their numbered pinyin is `shou4`. The same typo was flagged in earlier shard-1 rounds.
- **监禁 stays excluded:** its components all lack clusters, so breakdown-senses never stamps it.
- **求欢 gloss:** "to proposition a woman" is slightly awkward.
