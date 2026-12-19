# Oracle run 20261210T021713Z — shard 1/4, zh, NEW

- **Scope:** zh `--new --shard=1/4`. The --discoverable scope belongs to another worker.
- **Backup:** `server/backups/det-20261210T021713Z-shard1-4-new.sql.gz`
- **Batch (22):** 巨魔, 布朗克士, 布朗尼, 席梦思, 佛雷泽尔, 后劲, 得梅因, 德梅因, 恩泽, 恶魔城, 我勒个去, 我等, 手劲, 打更, 抽出, 抽查, 抽水, 抽奖, 抽血, 抽象代数, 抽风, 拉链
- **Dropped (§3c):** 我操 (vulgar expletive).
  - It was logged to `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.
  - That JSON file was re-serialized with indent=2, so its diff is larger than the one-entry change.
- **Usage:** weekly_all was 82% at the start and 83% at the end (cap 85%). It resets 2026-12-14T01:00Z.

## Steps run (each was exported, answered and applied)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (22), longdef-citations (0 prompts; apply was run), example-sentences (22), breakdown-senses (20), breakdown-elaboration (14 notes, 8 NULL), superposition-groups (0 prompts; apply was run, 22/22 complete), classifier (22; unblocked by POS and named by the re-plan).

- **HSK levels:** 抽奖 → 4; 抽出, 抽查, 抽水, 抽血, 巨魔, 手劲, 布朗尼 and 拉链 → 5; the other 13 → 6.
- **Classifiers:** 巨魔 → 只/个; 布朗尼 → 块; 席梦思 → 张; 拉链 → 条. The other 18 got none.
- **Convergence:** the final planner run over the batch printed "0 prompt(s) total across 0 script(s)".

## Promotion
`promote-discoverable.js --apply`: Considered 22, Promoted 22, Not ready 0.

## §5 verification
- Batch: 22 rows discoverable, 0 core enrichment columns NULL.
- 0 validations rows since 2026-12-10T02:17Z.
- Discoverable rows without a difficulty: 0.
- Corpus-wide orphaned breakdown senses (§5 SQL): 0.

## Review flags
- **Pinyin:**
  - 后劲 is stored as "hoù jìn". The tone mark sits on the wrong vowel, and it still shows in prompts.
  - 我勒个去 has `ge` with no tone digit, where cedict has ge5.
  - 恶魔城 was missing tone 4; the clusterer reading fixed it.
- **Register:** 我等 is archaic and 我勒个去 is internet slang. Long-def review rejected both for register, and 德梅因 for regional commentary. All three were rewritten.
- **Cluster splits:** 后劲 into staying power / delayed effect; 抽水 into to pump water / to shrink in the wash (short gloss "to shrink in washing"); 抽风 into spasm / to ventilate.
- **Breakdown senses:** the transliterations 布朗克士, 布朗尼, 佛雷泽尔, 得梅因, 德梅因 and the slang 我勒个去 have no transliteration candidate on most characters. Each got a nearest-literal sense with a review note.
- **Example-sentence reviewer rejections (all rewritten):**

  | Word | Sentence index | Reason |
  |---|---|---|
  | 巨魔 | 2 | 吗 question |
  | 抽出 | 1 | "take out time" |
  | 抽水 | 1 | redundant English |
  | 抽风 | 1 | 装了机器抽风 |
  | 拉链 | 2 | "zip up zipper" |
- **Segmentation flags:** 不觉 (不觉得), 摩的 (按摩的), 一个人 (每一个人), 上去 (马上去).
