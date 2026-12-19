# Oracle run 2026-12-02T15:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 25 zh words (the 演/置 cluster): 指向装置, 推心置腹, 换置, 放置, 沙盘推演, 演出, 演出者, 演化, 演员, 演戏, 演武, 演算, 演说者, 演进, 特技演员, 登台表演, 置中对齐, 置之不理, 置信, 置信区间, 置换, 置换群, 置于, 置业, 置身.
- **Backup:** `server/backups/det-20261202T151710Z-shard0-refresh.sql.gz` ⚠ was pruned by shard-1's 15:47 `backup-det.sh` (KEEP=1), so no pre-image of this round survives. This is the fourth round in a row it has happened.
- **Pipeline:** numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations (0 prompts, applied) → example-sentences → classifier → breakdown-senses → breakdown-elaboration → superposition-groups (0 prompts, applied).
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 25/25 promoted, 0 not ready. zh discoverable is now 33091, a moving subset.

## Verification (§5)
- Batch: 25/25 discoverable. 0 rows are missing POS, longDefinition, exampleSentences, frequencyScore, breakdown or difficulty.
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched: 0.
- Orphaned breakdown senses corpus-wide: 0, up from 0 at the start.

## Flags for human review
- **CLUSTER REVIEW:** 沙盘推演 (id=62878), 置信 (id=86696), 置换 (id=86704), 置身 (id=86720).
- **SHORT GLOSS REVIEW:** 沙盘推演, [sand-table war-gaming] → "to war-game".
- **Long-def:** the reviewer rejected 推心置腹 once; the chooser then picked the opus draft.
- **Example sentences:** the reviewer rejected 换置's "旧零件已经换置成新的了". It was replaced by "我们把桌子和椅子的位置换置了一下。" (Flagged 1 / Repaired 1). The segmentation audits split these glued segments: 有的 (inside 所有的), 十五 (inside 九十五), 都会, 盆花, 大麻 (inside 大麻烦). For 成了, the tagger had to take "to be done" because no candidate sense meant "turned into"; 成 may need a "to become" cluster.
- **BREAKDOWN SENSE REVIEW:**
  - 指向装置 向: "towards / to face" was picked over "direction".
  - 沙盘推演 盘: "plate / dish / tray" is used for the sand table.
  - 置中对齐 对: "to match / suit" is used for "align".
  - 置信区间 区: "area / district" is used for "interval". 区 has no "range / interval" sense.
- **BREAKDOWN ELABORATION REVIEW:**
  - 沙盘推演: the first draft read 推 as "push". The validator rejected it, and the repair reads 推 as "infer": “Sand tray infer-play”. The 推 gloss itself is still "to push" (the breakdown-senses candidates have no "infer / deduce" sense for 推).
  - 推心置腹: got an origin note, Emperor Guangwu's "推赤心置人腹中".
  - The other 23 have no note.
- **Classifiers:** 9 words got one (演出 场/次, the performer nouns 位/个/名, 指向装置/置信区间/置换群 个, 沙盘推演 次/场).
