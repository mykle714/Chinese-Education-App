# Oracle run 2026-12-07T22:32:38Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T223241Z-20261207T223238Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Batch (25):** 台湾岛, 台湾画眉, 藏猫儿, 制版, 设限, 说唱, 调停者, 猫沙, 猫眼, 猫饭, 卖唱, 野生猫, 金角湾, 门限, 阿曼湾, 限价, 限度, 限期, 雄猫, 电唱机, 头版, 飞机餐, 餐刀, 餐会, 餐牌
- **Budget at the end:** `weekly_all` 22%; there is no five_hour window.
- **Convergence:** re-running the planner with `--words=<batch> --shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - 0 batch rows with nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `definitionClusters` or (multi-char) `breakdown`.
  - 0 validations rows on the batch.
  - 0 discoverable rows have `difficulty` outside 1–6.
  - The corpus-wide discoverable zh count is 43,229. It describes a moving subset.
- **Drift:** no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin … frequency-score | 25 each. Frequency distribution 1:2, 2:6, 3:14, 4:3, 5:0 |
| cluster-definitions | Multi-cluster words: 说唱 (rap / quyi storytelling), 猫眼 (peephole / chrysoberyl), 猫饭 (homemade cat food / rice with bonito), 雄猫 (male cat / F-14 Tomcat). CLUSTER REVIEW flagged 说唱 (the rap vs. storytelling split) and 限期 (noun and verb kept in one cluster) |
| long-definitions / longdef-citations | 25. 头版's long definition was rejected and regenerated, and opus won the adjudication |
| example-sentences | 75 sentences, Updated 25, Failed 0; all reviews accepted. 8 segment exceptions were stored: 得很, 完了, 人们, 片长, 在台, 家的, 好去, 都会 |
| classifier | 14 with a classifier: 台湾岛 座; 台湾画眉 只; 调停者 位,个; 猫沙 袋,盆; 猫眼 个,颗; 猫饭 碗,份; 野生猫 只; 门限 道; 雄猫 只; 电唱机 台; 飞机餐 份; 餐刀 把; 餐会 场,次; 餐牌 张,份. 11 without |
| breakdown-senses | 24 prompts (制版 had none). Review notes cover 台 in 台湾 (a proper name, so the nearest literal sense was picked) and 曼 in 阿曼湾 (phonetic, with no transliteration sense offered) |
| breakdown-elaboration | 12 notes (including 1 sound note, for 阿曼湾) and 13 null. 台湾画眉 was rejected for a factual error (the Taiwan hwamei lacks the white eye-ring) and repaired. 餐牌 was rejected as folk etymology and repaired to null. 猫饭 was over the 100-character cap and retried at 80 |
| superposition-groups | 0 prompts (40 characters current); apply stamped 25/25 |

## Review notes / flags for a human
- **阿曼湾 tone fix:** id 113486's reading is now 'ā màn wān'. 阿富汗 and 阿根廷 also carry a toneless 阿 (an import defect) and are worth a look.
- **版 breakdown gloss:** 制版 and 头版 again show 版 = "a register", which is the wrong sense. The notes used the right sense silently.
- No content-policy drops.
