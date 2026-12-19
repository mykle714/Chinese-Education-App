# Oracle run 20261207T215000Z (shard 1/4, NEW worker, zh only)

- **Scope:** §3b `--new --shard=1/4`, zh only. The §3 refresh scope was skipped because another worker owns it.
- **Batch (25):** 善财难舍, 四舍五入, 国家监委, 图坦卡蒙, 坦克车, 坦言, 坦陈, 墨, 墨家, 墨水, 墨湾, 墨玉县, 墨索里尼, 墨绿色, 墨西哥, 墨西哥湾, 墨角兰, 压缩机, 外宾, 大逆不道, 太监, 宫缩, 富可敌国, 寒舍, 巴基斯坦
- **Backup:** `server/backups/det-20261207T211716Z-shard1-r2117d7.sql.gz`. It has since been pruned by another shard's backup (shared KEEP=1).
- **Outcome:** all 25 rows promoted. The planner re-run over the batch showed **0 prompts across 0 scripts**, so the batch converged. No words were dropped (§3c).
- **Usage at end:** weekly_all 20%.

## Verification (§5)
- Batch: 25/25 rows are discoverable. exampleSentences, longDefinition and definitionClusters are all non-null, and difficulty is between 1 and 6.
- Validator rows since 2026-12-07T21:17Z: 0.
- Discoverable rows without a level: 0.

## Flags for human review
- **Clusters:** CLUSTER REVIEW was raised on 善财难舍, 坦陈 and 大逆不道.
- **Long definitions:** the reviewer rejected the 太监 long definition over its "behind the throne" idiom, and the adjudicator picked the opus draft.
- **Example sentences:**
  - The reviewer rejected 富可敌国 sentence 0 ("他们家在当地富可敌国") for unnatural phrasing, and it was regenerated.
  - In the 墨玉县 sentence, 新疆 was segmented as 新 + 疆. The audit cannot merge segments, so it was left as is.
  - The seg-audit flagged these straddling tokens: 个人, 都会, 就要, 成了, 真是, 得很.
- **Breakdown senses:** there is no matching candidate sense for:
  - the phonetic transliteration characters in 图坦卡蒙, 墨索里尼, 墨西哥, 墨角兰 and 巴基斯坦;
  - 墨 as the abbreviation for Mexico in 墨湾;
  - 宫 = womb in 宫缩, which got "palace";
  - 太 in 太监.

  The nearest sense was assigned, with reviewNotes.
- **Breakdown elaboration:** the reviewer rejected the 墨玉县 note as wrong_kind (it is a calque of Uyghur Karakax, "black jade", not a sound-borrowing). It was repaired as kind image.
- **Classifiers:** 8 words got one:

  | Word | Classifier |
  |---|---|
  | 坦克车 | 辆 |
  | 墨 | 块 / 锭 |
  | 墨水 | 瓶 |
  | 墨角兰 | 株 |
  | 压缩机 | 台 |
  | 外宾 | 位 |
  | 太监 | 个 / 名 |
  | 宫缩 | 次 |
