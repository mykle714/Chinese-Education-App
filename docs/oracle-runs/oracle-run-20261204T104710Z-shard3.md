# Oracle run 20261204T104710Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T104710Z-shard3-new.sql.gz`. Another shard's dump has since rotated it out of `server/backups` (shared `DET_BACKUP_KEEP=1`). **A copy survives at `/tmp/s34/det-20261204T104710Z-shard3-new.sql.gz`.**
- **Batch (25):** 交易额,出口额,助人为乐,助动车,助战,助产士,助听器,助词,员额,多助,定额,推助,有助,横额,求助,无助感,自助,补助,配额,金额雀鹛,门额,面额,额,额济纳旗,额头
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin … frequency-score | applied |
| cluster-definitions | 25 updated. ⚠ CLUSTER REVIEW on 额 (id 118011): bound-form sense ordering. SHORT GLOSS REVIEW: 额 “set amount” / “inscribed board”, 门额 “lintel area”, 面额 “denomination”, 额济纳旗 “Ejin Banner”, 金额雀鹛 “fulvetta” |
| long-definitions, longdef-citations | 25 updated. One chooser call, which picked opus for 额. Headword-in-idiom citations removed for 多助 and 自助 |
| example-sentences | 25/25. 3 rejected, 3 repaired: 额 #1 (金字大额 → 庙门上方挂着一块额…), 多助 #0 and #1 (rewritten around 得道多助，失道寡助). Segmentation audits stored 6 split exceptions: 在内 (在内蒙古), 成了 (完成了), 迎新 (欢迎新同学), 完了 (用完了), 奶奶的, 个人 (几个人) |
| classifier | 25 processed: 12 with a classifier, 13 without |
| breakdown-senses | 23 updated. REVIEW notes on 额/济/纳 in 额济纳旗: these are phonetic for Mongolian “Ejin”, so the chosen labels are placeholders |
| breakdown-elaboration | 12 notes and 12 null. 额济纳旗 is `sound`. 交易额, 员额, 有助 and 配额 were rejected as restates_definition and repaired to null |
| superposition-groups | 1 character authored (额 → 宀 / 夂 / 口 / 页-top / 贝). 25/25 complete |

## §5 checks
- 25/25 of the batch are discoverable. Every applicable column is populated; 额's `breakdown` is NULL as expected for a single character.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,438/114,701 zh discoverable. This is a moving subset.
- Usage: weekly_all 31%.

## Flags for human review
- **额济纳旗 reading (id 118023):** cedict capitalises the first syllable as `E2`, so the row was stored toneless (“e jì nà qí”). This round corrected `pronunciation` to `é jì nà qí`, after which `tone` stayed empty until `backfill-tones.js --words=额济纳旗` recomputed it (`2442`). **The same defect probably affects other rows:** 55 discoverable rows have `pronunciation ~ '^[aeiou] '`, a toneless leading vowel. That probably points to a capitalised-vowel bug in the pinyin conversion.
- **Segmenter (recurring):** glues 在内 out of 在内蒙古, 成了 out of 完成了, 迎新 out of 欢迎新同学, 完了 out of 用完了, 个人 out of 几个人, and 奶奶的. It splits 胡杨林 into single characters and 双十一 into 双/十一. The audits repaired all of these in this batch.
- No content-policy drops.
