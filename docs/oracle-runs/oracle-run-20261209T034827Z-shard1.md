# Oracle run 20261209T034827Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T031710Z-shard1-r0317d9.sql.gz`, since pruned by a later shard's backup (KEEP=1 is shared across shards).
- **Batch (24):** 闪离, 闪露, 降伏, 阴囊, 鸡犬升天, 革囊, 音响组合, 响动, 响尾蛇, 响应, 响起, 响头, 饼图, 饼状图, 马头琴, 一贫如洗, 三归依, 不谢, 代谢, 依, 依序, 依撒格, 依法, 依着
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 56%; five_hour returned null.
- **Content-policy drops:** none. 阴囊 (scrotum) is anatomical and was enriched normally.

## §5 verification
- 24/24 discoverable.
- 1 row has a null field: `breakdown` on the single character 依. This is expected, because `dictionary-breakdown` applies only to multi-character words.
- 0 validations moved since the round started.
- 0 discoverable rows without a difficulty in 1–6.
- The corpus-wide orphaned breakdown-sense count is 0.

## Step notes
- **Clusters:**
  - 代谢: metabolism / replacement (old by new).
  - 依: according to / to depend on / to comply with.
  - 闪离: quick divorce / quitting a new job fast.
  - 革囊: leather purse / the human body (fig.).
  - 响头: loud kowtow / to bump one's head.
  - ⚠ CLUSTER REVIEW on 依法, 鸡犬升天 and 响动. There were no SENSE RENAMED or SENSE SPLIT lines.
- **Long definitions:** 鸡犬升天 was trimmed to fit the cap. The validator rejected 阴囊 once for register commentary, and the retry was accepted.
- **Example sentences:** 24/24.
  - Seg-audit flagged 4 segments: 夜里 (in 半夜里), 得很 (in 做得很漂亮), 上去 (in 马上去), 下一个 (in 解下一个).
- **Classifier:** 8 words got a classifier:
  - 革囊 只
  - 音响组合 套
  - 响动 阵
  - 响尾蛇 条
  - 响头 个
  - 饼图 张/个
  - 饼状图 张/个
  - 马头琴 把
- **Breakdown senses:** 23/23. Review notes went on 三归依 (归: the closest available sense), 依撒格 (its characters are a phonetic transliteration of "Isaac", so no sense fits) and 响应 (响).
- **Breakdown elaboration:** 16 notes were written and 7 words got no note.
  - The validator rejected 音响组合 ("Sound set" skipped characters), and the repair is no note.
  - 鸡犬升天 got an `origin` note and 依撒格 a `sound` note.
- **Superposition:** 1 prompt, the new character 贫. It was split into two tiles, 分 and 贝.

## Flags for a human
- **依撒格:** cedict's definition misspells "Isaac" as "Issac".
- **闪 is still unclustered:** 闪离 and 闪露 show "to dodge" for 闪, as flagged in the previous round.
