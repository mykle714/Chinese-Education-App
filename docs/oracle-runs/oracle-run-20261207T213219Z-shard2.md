# Oracle run 2026-12-07T21:32:19Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T213219Z-20261207T213219Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 有限元, 有限群, 木版, 极限, 歌唱, 正版, 比斯开湾, 演唱, 湾环, 无限制, 照片底版, 版本, 版画, 版面费, 用餐, 界限, 画地自限, 真版, 破解版, 绝唱, 美餐, 翻唱, 圣餐台, 自助餐, 台湾
- **Budget at the end:** `weekly_all` 20% (resets 2026-12-14T01:00Z); there is no five_hour window.
- **Convergence:** re-running the planner with `--words=<batch> --shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - 0 nulls in `longDefinition`, `exampleSentences`, `definitionClusters` and `frequencyScore`.
  - 0 validator-approved/flagged fields overwritten since run start.
  - 0 discoverable rows have `difficulty` outside 1–6.
  - Corpus-wide breakdown orphans = 0.
  - The corpus-wide discoverable zh count is 43,129. It describes a moving subset.
- **Drift:** no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | 25 each. A1.5 pronunciation check: no reading changes. Process-definitions reordered 无限制, 版画, 画地自限 and 真版. Frequency distribution 1:8, 2:4, 3:9, 4:4, 5:0 |
| cluster-definitions | 25, one cluster per word. No SENSE RENAMED or SPLIT lines. CLUSTER REVIEW flagged 极限 (adjective use), 正版 (the "see also 盗版" gloss), 版画 (print vs printmaking) and 美餐 (noun and verb senses merged) |
| long-definitions / longdef-citations | 25; all reviews accepted. 版画 and 自助餐 were over the 200-character cap and were shortened. Citations had 0 prompts; apply ran |
| example-sentences | 75 sentences, all accepted by the reviewer. The seg audit split 地上→草地+上, 要有→要+有, 上去→晚上+去, 有病→有+病毒 and 吃的→好吃+的 |
| classifier | 10 with a classifier: 木版 块; 湾环 条; 照片底版 张; 版画 幅,张; 版面费 笔; 界限 条,道; 美餐 顿; 翻唱 首; 圣餐台 张; 自助餐 顿 |
| breakdown-senses | 25. Review notes cover phonetic or proper-name characters (比/开 in 比斯开湾, 台 in 台湾) and the nearest-sense picks for 环 (湾环), 底 (照片底版), 解 (破解版), 绝 (绝唱) and 翻 (翻唱) |
| breakdown-elaboration | 16 notes (including 1 sound note, for 比斯开湾) and 9 null. 演唱 and 真版 were rejected for restating the definition and repaired to null |
| superposition-groups | 0 prompts (39 characters current); apply stamped 25/25 |

## Review notes / flags for a human
- ⚠ SHORT GLOSS REVIEW: 有限元 "finite element", 破解版 "cracked version", 演唱 "to sing", 画地自限 "to limit oneself", 翻唱 "to cover a song".
- **版 breakdown gloss:** every 版 word (木版, 正版, 版本, 版画, 版面费, 真版, 破解版, 照片底版) shows 版 = "a register" in its breakdown, which is the wrong sense for all of them; the printing-block/edition sense is meant. The elaboration notes used the right sense silently, but the gloss itself is worth a look on the 版 row.
- **Tagger:** 成了 in "那场演出成了他的绝唱" and 一家 in "换一家杂志" had no fitting candidate sense and are tagged without one.
- **Seg audit:** 一个人 in "一个人吃自助餐要多少钱" ("per person") was left as one segment, whose sense is "alone".
- 台湾 got no elaboration note, because the origin of the name is disputed.
- No content-policy drops.
