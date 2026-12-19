# Oracle run 20261202T091618Z — shard 1/2, NEW (zh)

- **Scope:** §3b `--new`, `--shard=1/2`, zh only (refresh scope owned by another worker).
- **Backup:** `server/backups/det-20261202T084713Z-shard1-new.sql.gz`
- **Usage at end:** 10% session / 60% weekly
- **Result:** 25/25 promoted; planner re-run over the batch → 0 prompts across 0 scripts.

## Batch
表演, 装置物, 军演, 轻重倒置, 转置, 医学专家, 重演, 杂技演员, 难以置信, 电影演员, 首演, 高级专员, 下楼, 不遗余力, 主楼, 五角大楼, 京二胡, 京剧, 京口区, 京哈, 京城, 京巴狗, 京广, 京戏, 京族

## Review flags
- ⚠ CLUSTER REVIEW: 表演 (2 notes), 重演, 首演, 京二胡; the run's CLUSTER REVIEW lines also question 京族 (Jing minority vs Vietnamese Kinh in one cluster) and 轻重倒置 (adjectival gloss).
- Long-def: 京城 and 下楼 drafts rejected; the opus retry won both.
- Short glosses created for 8 words.
- Drops (§3c): none.

## Example sentences
- 25 updated, 0 flagged.
- Segmenter dictionary gaps: 广州 → 广/州, 广西 → 广/西, 镇江 → 镇/江.
- Segmentation-audit splits stored: 里拉, 从小 (in 从小地方), 家养, 人们, 中国人, 在台, 真是, 完了, 坏了, 好走, 那是, 你等, 美的, 线上, 我去, 得很.

## Classifiers
25 updated, 14 carry a classifier.

## Breakdown senses
25 updated. ⚠ BREAKDOWN SENSE REVIEW notes: 五角大楼 (角), 京二胡 (胡 = huqin family, no "fiddle" label), 京口区 (口 = pass/port), 京巴狗 (巴 from 哈巴狗), 京广 (广 = Guangdong abbrev.), 军演 (演 = 演习), 重演 (演 "to play out"), 难以置信 (以 as linker).
- ⚠ **京哈: 哈 stored as "ha! (laughter)"** — the answer omitted 哈 (Harbin abbreviation; no place-name label exists), and the script fell back to its first cluster. Wrong sense on a shipped row; 哈 needs a "Harbin (abbrev.)" cluster or the tag should be cleared in a future breakdown-senses pass.

## Breakdown elaboration
11 notes written (14 null). 10 accepted by the validator; 难以置信's "origin" draft was rejected (wrong_kind) and the image repair was accepted.

## Superposition
遗 grouped as 辶 / 中+一 top / 贝 bottom.

## §5 verification
Reviewed-field changes since run start: 0. discoverable_without_level: 0. rows_with_orphaned_sense: 0 (no rise). Corpus-wide sentenceSenseOrphan drift stays at 76 (refresh worker's scope; flat).
