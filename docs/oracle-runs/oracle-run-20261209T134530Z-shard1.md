# Oracle run 2026-12-09T13:17Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope; another worker owns it).
- **Backup:** `server/backups/det-20261209T131713Z-shard1-r1317d9.sql.gz` (since pruned by shard 2's 13:32Z backup; KEEP=1 is shared)
- **Batch (24):** 厚待, 厚生相, 厚脸皮, 可采性, 吉隆, 回扣, 回采, 增厚, 外八字腿, 学童, 家童, 密闭门, 封闭, 对付, 布隆迪, 应采儿, 打折扣, 扣上, 扣动, 扣式电池, 扣击, 扣环, 扣除, 承付
- **Result:** converged (planner re-run: 0 prompts across 0 scripts). `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:**
  - All 24 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier and difficulty set.
  - `discoverable_without_level` = 0.
  - 0 approved/flagged fields were overwritten.
  - Orphaned breakdown senses = 0. No drift was created.
- **Budget at end:** weekly_all 69% (68.4); five_hour null.
- **Content policy (§3c):** nothing dropped.

## Flags for human review
- **CLUSTER REVIEW:**
  - 厚脸皮: "cheek" is a separate noun cluster.
  - 回扣: kickback vs. middleman's commission.
  - 回采: the cedict sense "to pull back" is kept as its own cluster.
  - 封闭: seal off / closed (isolated) / close down a venue.
- **Data quirks:**
  - The tone mark is misplaced in the `pronunciation` of every 厚/扣 headword: "hoù", "koù" (should be hòu, kòu).
  - The segmenter splits 日喀则 → 日/喀/则, 陈小春 → 陈/小春 and 西藏 → 西/藏, because the det lacks those headwords. The tagger was forced to pick ill-fitting senses for them.
- **Example sentences:**
  - 打折扣's first sentence split the word into 【打】…【折扣】. It was replaced with 因为天气不好，这次旅行的体验大【打折扣】。
  - 回采's "to pull back" sentence was unnatural and the validator rejected it. The retry was 这个工作面的煤已经【回采】完了。 (sense: to extract ore).
  - The seg-audit split these glued segments: 除了 (in 开除了), 少有 (in 很少有), 完了 (in 回采完了), 人们 (in 工人们).
- **Breakdown-senses review notes:**
  - Phonetic or name characters, where only a placeholder label fits: 吉 in 吉隆, 布 in 布隆迪, 采/儿 in 应采儿.
  - Nearest label picked: 回 in 回采, 采 in 可采性, 付 in 对付, 池 in 扣式电池 (printed `⚠ BREAKDOWN SENSE REVIEW`).
  - 扣 has no sense clusters, so it carries no sense tag in any 扣 compound.
- **Breakdown elaboration:**
  - 12 notes written, all accepted by the validator: 厚生相, 厚脸皮, 吉隆 [sound], 回扣, 外八字腿, 家童, 布隆迪 [sound], 打折扣, 扣动, 扣式电池, 扣击, 扣环.
  - The other 12 words have no note.

## Classifiers
厚生相 位/名 · 回扣 笔 · 外八字腿 双 · 学童 名/个 · 家童 个/名 · 密闭门 扇/道 · 扣式电池 颗/节/粒 · 扣环 个/枚; the other 16 have none.

## Other steps
- Also ran: numbered-pinyin, dictionary-breakdown, definitions array, POS, word-forms, hsk-level, frequency-score, clusters, long-defs, citations (0 prompts, applied), example sentences, classifier (24), breakdown-senses (22), breakdown-elaboration (24 → 12 validator), and superposition-groups (1 prompt for 闭).
