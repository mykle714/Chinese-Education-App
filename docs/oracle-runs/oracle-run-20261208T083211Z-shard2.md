# Oracle run 20261208T083211Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T083213Z-20261208T083211Z-shard2-4.sql.gz`
- **Batch (25):** 禁酒令, 秀, 秀山, 秀峰区, 秀才, 秀林乡, 秀洲, 秀色可餐, 程序性, 程序设计, 节候, 红潮, 络, 经络, 网络客, 网络应用, 网络技术, 网络水军, 网络管理, 网络色情, 网络语言, 网际网络, 习以为常, 习大大, 习见
- **A1.5 reading fix:** 络 (id 84914) was corrected from lào to luò, the most common reading.
- **Scripts run, in planner order:** frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts; apply run to stamp), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply run to stamp).
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `difficulty`) are non-null on all 25 rows.
- The validations guard check returned no hits.
- `discoverable_without_level` = 0.
- Breakdown sense orphans (corpus-wide) = 0.
- Discoverable zh total is now 44,223. This counts a moving subset, because the backfill is still running.

## Flags for review
- **Clusters:**
  - Multi-cluster words: 秀 (4), 秀才 (2), 红潮 (3), 络 (4), 经络 (2).
  - The clusterer printed 6 CLUSTER REVIEW lines and 2 SHORT GLOSS REVIEW lines. The individual lines were not captured, because the output was tailed. Re-run the clusterer with `--dry-run` on the batch to see them.
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Long-defs adjudicator:** opus won for 红潮 (menstruation) and 网际网络. In both cases it wanted register commentary.
- **Malformed pinyin:** 节候 is stored as `jié hoù`. This is the same ou-placement bug seen in earlier rounds. Reported, not fixed.
- **Content policy (§3c):** 网络色情 "online pornography" is a clinical term and was authored normally. Nothing was dropped.
- **Example sentences:**
  - Rewritten after review:
    - 络 sentences 0 and 1.
    - 习以为常 sentence 1.
    - 秀 (the 秀气 sentence).
    - The repaired 习以为常, 络, 红潮 and 秀 set.
  - Final 络 sentences cover three senses:
    - TCM channels: 经和络.
    - Net-like object: the loofah fibre (丝瓜…络).
    - To hold with a net: 网兜络住西瓜.
  - Segmentation:
    - The seg audit reported 种花 (in 这种花).
    - Missed: 一家 in 我表哥在秀洲开了一家小饭馆 should have been reported (一 + the classifier 家). It was answered [] and tagged `num:1`.
    - 网兜 was segmented as 网 / 兜. The audit can only judge multi-character segments, so this could not be reported.
- **Classifiers:** 8 nouns got a measure word:
  - 禁酒令 道/项
  - 秀 场
  - 秀才 个/位
  - 红潮 阵
  - 经络 条
  - 网络客 位/个
  - 网络应用 款/个
  - 网络技术 项/种
- **Breakdown senses with no exact candidate:**
  - 习 in 习大大: the surname Xi has no candidate, so it was tagged "habit / custom".
  - 应 in 网络应用: tagged "to deal with / comply".
  - 以 in 习以为常: tagged "by means of / using".
  - 洲 in 秀洲: a place name, tagged "river island".
- **Breakdown elaboration:**
  - 9 notes were written and accepted: 秀峰区, 秀才, 秀色可餐, 红潮, 经络, 网络水军, 网际网络, 习以为常, 习大大.
  - The other 14 words got no note.

## Usage
- weekly_all was 36% at the start and 37% at round end (resets 2026-12-14T01:00Z).
