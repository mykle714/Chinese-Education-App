# Oracle run 2026-12-07T23:32:00Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T233226Z-20261207T233200Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 餐点, 龙湾, 龙猫, 一见钟情, 三井, 不可逆转, 主宾, 井井有条, 井田制, 井盖, 住舍, 便鞋, 保监会, 倒行逆施, 传输线, 传输速率, 前敌, 动宾式, 反坦克, 可逆性, 图坦卡门, 坦, 坦博拉, 坦承, 坦率
- **Budget at the end:** `weekly_all` 23% (22% at the start); there is no five_hour window.
- **Convergence:** re-running the planner with `--words=<batch> --shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - 0 batch rows with nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `definitionClusters` or (multi-char) `breakdown`.
  - 0 validations rows on the batch.
  - 0 discoverable rows have `difficulty` outside 1–6.
  - The corpus-wide discoverable zh count is 43,329. It describes a moving subset.
- **Drift:** no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin … frequency-score | 25 each |
| cluster-definitions | 25 updated, 0 failed. CLUSTER REVIEW flagged 主宾 ("host and guests" split from "guest of honor"), 便鞋 (two clusters that could merge), 倒行逆施 (a soft split), 坦承 ("calmly" looks like a stray gloss, probably from 坦然) and 龙猫 (Totoro is a proper-name sense) |
| long-definitions / longdef-citations | 25. Citations had 0 prompts; apply was run |
| example-sentences | 75 sentences, Updated 25, Failed 0. 坦 and 坦承 had sentences rejected and regenerated (see below). Segment exceptions were all answered [] |
| classifier | 7 with a classifier: 主宾 位; 井盖 个; 住舍 间,座; 便鞋 双,只; 传输线 条,根; 餐点 份,顿; 龙猫 只. 18 without |
| breakdown-senses | 24. Review notes cover the phonetic characters in 反坦克, 图坦卡门 and 坦博拉; 钟 in 一见钟情 (to concentrate, not offered); 承 in 坦承 (to acknowledge, not offered); 点 in 餐点 (snack, not offered); 动 in 动宾式 (stands for 动词) |
| breakdown-elaboration | 15 notes (3 sound: 反坦克, 图坦卡门, 坦博拉) and 9 null. 井井有条 was rejected as folk etymology (the well-frame origin) and repaired. 动宾式 was rejected (宾 read as "guest") and repaired to null. 龙猫 was rejected for an unsupported ordering claim (chinchilla before Totoro) and repaired |
| superposition-groups | 0 prompts (51 characters current); apply stamped 24/24 |

## Review notes / flags for a human
- **SHORT GLOSS REVIEW:** 倒行逆施 [to go against the tide] → "to buck the tide".
- **坦 sentences:** the open-hearted sense could not carry natural sentences with bare 坦. Both rejected sentences were replaced with flat/level ones, so all three of 坦's sentences show flat/level.
- **坦承 "calmly":** the "calmly" sentence was rejected (坦承以对 means frankly) and replaced with an admit-sense sentence. 坦承 now has no "calmly" sentence, which supports removing that cluster.
- **Breakdown sense gaps:** 钟 has no "to concentrate" sense, 承 has no "to acknowledge" sense, and 点 has no "light dish / snack" sense. 一见钟情, 坦承 and 餐点 therefore show the wrong breakdown gloss; the notes used the right sense silently.
- **Segmentation:** 印度尼西亚 is segmented as 印度 / 尼 / 西亚 in 坦博拉's sentence (the segmenter has no 印度尼西亚 entry). 山顶上 is segmented as 山 / 顶上.
- No content-policy drops.
