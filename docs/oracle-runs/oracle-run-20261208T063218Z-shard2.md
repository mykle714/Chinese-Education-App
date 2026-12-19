# Oracle run 20261208T063218Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T063218Z-20261208T063218Z-shard2-4.sql.gz`
- **Batch (25):** 严刑, 严密, 严岛神社, 严整, 严查, 严词, 严重, 严重性, 威严, 字母顺序, 学习时报, 寒潮, 小钢珠, 山明水秀, 工地秀, 工序, 序, 序数, 序章, 复习, 征候, 新秀, 时装秀, 时间序列, 暗潮
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields are non-null on all 25 rows. The one exception is 序's `breakdown`, which is single-character and so not applicable.
- `discoverable_without_level` = 0.
- Validations guard check returned no hits.
- Breakdown sense orphans (corpus-wide) = 0.

## Flags for review
- **CLUSTER REVIEW:**
  - 严刑: verbal gloss merged in.
  - 严密: "tight" and "rigorous" share a cluster.
  - 严岛神社: the source spells it "Itsukujima".
  - 严词: a noun phrase carrying verb/adj glosses.
  - 序: "preface" vs "introductory / initial".
- **SHORT GLOSS:** 严密 → "rigorous".
- **Skipped coverage re-roll:** 序 "introductory / initial" was answered `{}`.
- **Malformed pinyin:** 征候 is stored as "zhēng hoù". This is the same ou-placement bug as the other 候 words. Reported, not fixed.
- **Breakdown senses with no exact candidate:**
  - 征候 候: tagged "season / climate"; the true sense is "state / condition".
  - 严岛神社 严: phonetic part of the name Itsukushima.
- **Segmentation:**
  - The segmenter splits 桂林 into 桂 林.
  - Seg-audit splits: 他用, 个人, 一道, 真是, 后排, 得很.

## Usage
weekly_all 34% at round end.
