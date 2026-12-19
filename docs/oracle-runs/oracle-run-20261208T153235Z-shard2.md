# Oracle run 20261208T153235Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T153235Z-20261208T153235Z-shard-2-4.sql.gz`. A later shard's backup has since pruned it (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4` returned **0 prompts across 0 scripts**.
- **Batch:** 巨变, 巨野县, 巨龙, 己方, 席勒, 席子, 座席, 引线穿针, 急救箱, 手提箱, 舍己为人, 据为己有, 收件箱, 暗箱, 木箱鼓, 朱, 朱容基, 朱粉, 朱迪亚, 架构师, 构图, 构想, 构树, 构造, 机构
- **Verification (§5):**
  - No validator-approved or flagged field was overwritten (0 rows).
  - Discoverable rows without a level = 0.
  - Orphaned breakdown senses corpus-wide = 0.
  - Every batch row has partsOfSpeech, longDefinition, exampleSentences, frequencyScore and difficulty. The one row without a breakdown is 朱, a single character, which that step does not apply to.
- **Usage at end:** weekly_all 44% (resets 2026-12-14). The five-hour window is not open.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; applied anyway).

## Items for human review
- **⚠ Malformed pinyin (reported, not fixed):** 机构, 构图, 构想, 构树, 构造 and 架构师 store 构 as `goù`; it should be `gòu`. 向壁虚构 had the same defect last run, so this is corpus-wide for 构.
- **§3c drops:** 巨龙's slang senses were dropped. The word itself was kept and enriched with its dragon/titanosaur senses. The drop is logged in `server/logs/oracle-concerns.md`.
- **朱容基:** cedict calls it a common erroneous form of 朱镕基 (Zhu Rongji). It was flagged in cluster review. Consider whether it should ship at all.
- **Long definitions:**
  - The self-review rejected and redrafted the drafts for 朱, 朱粉 and 机构.
  - ⚠ The adjudicator prompts were answered `{"accept":true}` instead of `{"winner":…}`. The script fell back to the opus redraft, which was the intended choice anyway.
- **Example sentences:**
  - The 座席 sentence was rewritten to use the banquet-seat sense.
  - A 朱 sentence was added for the cinnabar sense.
  - The 巨龙 sentence's English uses "titanosaur fossil", which is a legitimate sense.
- **Seg-audit splits stored:** 年来, 护着, 上都, 完了, 要有, 不用.
- **⚠ BREAKDOWN SENSE REVIEW:**
  - Transliterations carry best-guess senses: 席勒 (席, 勒), 朱迪亚 (朱, 亚) and 朱容基 (a personal name). 野 in 巨野县 is a place name.
  - 师 in 架构师 is the "specialist" suffix. Its closest label was "teacher / master".

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 巨龙 | 条 |
  | 席子 | 张 / 领 |
  | 座席, 急救箱, 收件箱, 暗箱 | 个 |
  | 手提箱 | 个 / 只 |
  | 木箱鼓 | 个 / 台 |
  | 架构师 | 位 / 名 |
  | 构树 | 棵 |
  | 机构 | 个 / 家 / 所 |

  The other 14 words take no classifier.
- **Elaborations:** 10 were written, and the validator accepted all 10. 14 words got no note. Examples:
  - 引线穿针: “Lead thread, pierce needle”: guiding the thread through, like linking two people.
  - 暗箱: “Dark box”: a darkened box that lets light in to cast an image inside.
  - 席勒, 朱迪亚: sound notes.
