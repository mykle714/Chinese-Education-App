# Oracle run 20261208T013218Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T013218Z-20261208T0132Z-shard2-new.sql.gz` (since pruned by the shared KEEP=1 rotation)
- **Batch (25):** 所向无敌, 收缩, 敌, 敌地, 敌对, 敌意, 敌手, 敌机, 敌特, 敌台, 数字钟, 数据压缩, 斯坦因, 斯坦贝克, 斯宾塞, 新斯科舍, 暗中监视, 暴露狂, 木鞋, 正脚鞋, 残敌, 水井, 水墨, 油墨, 汉坦病毒
- **Content policy (§3c):** no drops. 暴露狂 ("exhibitionist") is clinical/everyday vocabulary, not explicit content, so it was kept.
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
All manifest steps ran export → oracle answer → apply in planner order, ending with cluster-definitions, long-definitions, longdef-citations (0 prompts; apply stamped), example-sentences, classifier, breakdown-senses, breakdown-elaboration and superposition-groups (0 prompts; apply stamped 24/24).

## Review items
- **CLUSTER REVIEW:**
  - 敌对 keeps "enemy (factions)" together with hostile.
  - 敌特's "(class) enemy" is a cryptic cedict gloss.
  - Both need a human look. No SENSE RENAMED or SENSE SPLIT lines were printed.
- **Long-def adjudication (收缩):** the first draft confused systole with systolic pressure. The corrector fixed it and the adjudicator picked the corrected draft.
- **Example sentences:**
  - 3 sentences were rejected and repaired: 敌 #0 (now 【敌】强我弱，我们只能先撤退。), 敌对 #1 (now 两个村子之间一直有很深的【敌对】情绪。) and 水墨 #1 (now 他画山水只用【水墨】，从来不用别的颜色。). All 3 were accepted on review.
  - The seg-audit flagged 还有, 要是, 家长 (这两个国家长期…), 完了, 有人 (没有人), 得很 (看得很远) and 既是.
  - Tags without a sense: 有了 in "after getting X" fits neither "I've got it!" nor "pregnant". 不过 in 敌不过 is a potential complement, not "but".
  - Mid-round, another worker re-clustered 钟. Its labels changed from "a clock" to "clock", so the 数字钟 tagger was re-exported once and re-answered.
- **Classifiers:**
  - 敌地 块/片, 敌意 种/股, 敌手 个/位, 敌机 架, 敌特 个/名, 敌台 座, 数字钟 个/台, 暴露狂 个/名, 木鞋 双/只, 正脚鞋 双/只, 残敌 股, 水井 口/眼, 油墨 种, 汉坦病毒 种.
  - The other 11 got [].
- **Breakdown-senses:**
  - The phonetic characters in 斯坦因, 斯坦贝克, 斯宾塞, 新斯科舍 (科/舍) and 汉坦病毒 (汉/坦) got the nearest candidate label plus a reviewNote. Only 斯 has a transliteration sense.
  - Other notes: 收 ("to stop / restrain" ≈ draw in), 敌手's 敌 = "to rival / match", 特 = abbreviation of 特务, 台 = platform (not broadcasting station), 字 in 数字, 据 in 数据, 正 in 正脚鞋, 毒 in 病毒.
- **Breakdown-elaboration:**
  - ⚠ The validator flagged 敌手's "“Rival hand”" draft (wrong_literal_translation/invented_imagery: 手 is the agent suffix). The retry answered `{"kind":null}`, and a BREAKDOWN ELABORATION REVIEW line was printed.
  - The "sound" notes are 斯坦因, 斯坦贝克 and 斯宾塞.
  - The "origin" notes are 敌特 (short for enemy special agents), 新斯科舍 (calque of Nova Scotia) and 汉坦病毒 (Korea's Hantaan River).

## Verification
- `discoverable_without_level` = 0
- Batch: 25 discoverable. The one required-column NULL is `breakdown` on the single character 敌, where that step does not apply.
- Reviewed-field guard (validations vs example-sentences since 01:32Z): 0
- Corpus-wide breakdown orphans = 0
- Classifier non-null 25, freq drift 0

## Usage
weekly_all 24.7%, resetting 2026-12-14T01:00Z. The five_hour window had no reading.
