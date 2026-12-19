# Oracle run 20261209T004718Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261209T004718Z-shard3-r0047.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4`. zh only; this worker role skips the §3 refresh.
- **Batch (25):** 肉饼, 胡琴, 血饼, 行旅, 西固区, 解囊, 宾主尽欢, 回响, 还, 还原剂, 还嘴, 还手, 还礼, 那还用说, 钢片琴, 钢琴师, 铁饼, 闪亮, 闪光弹, 闪出, 闪回, 闪存盘, 闪击战, 闪现, 闪米特
- **Dropped:** none (§3c).

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | Applied. 还 is level 1 and 那还用说 is level 4. 回响, 肉饼, 还嘴, 还手, 还礼, 钢琴师, 闪亮, 闪出, 闪回, 闪存盘 and 闪现 are level 5. The rest are level 6 |
| cluster-definitions | Applied to all 25 words |
| long-definitions / citations | Applied to all 25. One 还 long-definition answer contained pinyin, so the retry answer was used |
| example-sentences | All 25 words written. 还 took two applies because its 4th and 5th sentences came as a further link. Segmentation audits flagged the wrong glue in 成了, 得很 (twice), 一个人 (twice), 中的, 家的 and 空中 |
| classifier | Classifiers stored for 10 words: 肉饼 块/个, 胡琴 把, 血饼 块, 钢片琴 台/架, 钢琴师 位/名/个, 铁饼 个/块, 闪光弹 颗/枚, 闪存盘 个, 闪击战 场, 闪回 个. The other 15 store `[]` |
| breakdown-senses | 22 updated |
| breakdown-elaboration | 15 notes and 9 nulls. 13 notes were accepted on first review. 胡琴 ("Barbarian instrument" → "Foreign instrument") and 闪击战 ("Lightning-strike" → "Flash strike"; 闪 ≠ 闪电) were rejected, and both rewrites were accepted. 闪米特 is kind `sound` |
| superposition | 0 prompts (43 characters already current), stamped by an apply run |

## Review lines
- **⚠ CLUSTER REVIEW:**
  - 行旅: the source glosses "vagabond" and "rolling stone" are pejorative.
  - 解囊: the "lit." gloss was kept in the same cluster.
  - 闪亮: "a flare" is a thin sense.
- **Approximate breakdown labels:**
  - 闪米特: 米 and 特 are transliteration syllables.
  - 西固区: 西 is part of a place name.
  - 那还用说: 还 is rhetorical.
  - 钢琴师: 师 means "-ist".
- **Short-definition cap:** the 还礼 short gloss was over the 20-character cap and was replaced with "to gift in return".
- **Tagger compromise:** in a sentence where 一/个人 was the correct reading, 个人 was forced onto the sense "individual / personal".
- **Pre-existing pinyin defect:** the 肉饼 pinyin is "roù bǐng" (the "ou" tone mark lands on the u). This is the corpus-wide defect already noted in earlier rounds.
- There were no SENSE RENAMED or SENSE SPLIT lines.

## Convergence & promotion
- The planner re-run over the batch (`--shard=3/4`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0, freq drift 0.
- validations hits 0, discoverable_without_level 0, breakdown sense orphans 0 (corpus-wide).
- Corpus discoverable zh count after the round: 45795. This is a moving subset.
- Usage at end: weekly_all 53%. five_hour was not reported.
