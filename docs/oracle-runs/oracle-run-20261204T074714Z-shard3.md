# Oracle run 20261204T074714Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T074714Z-shard3-4-new-20261204T074714Z.sql.gz`. **It is gone:** another shard's dump rotated it out (shared `DET_BACKUP_KEEP=1`), and this round kept no `/tmp` copy.
- **Batch (25):** 施政报告,施暴,施特劳斯,施用,春宫,暗背雨燕,板桥市,架桥,桥台,桥接器,桥东区,桥脑,桥面,波及,洋燕,清汤,汤加,汤包,汤原县,汤料,汤药,灰背燕尾,无人能及,燕国,燕尾服
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin … frequency-score | applied |
| cluster-definitions | converged (see CLUSTER REVIEW) |
| long-definitions, longdef-citations | 25/25, stamped |
| example-sentences | 25/25. Segmentation audits split these mis-glued segments: 在地, 人们 (×2), 在台, 多年, 上去, 头上, 就是, 可不是, 真是, 个人, 小鸟 (小鸟窝), 常用, 成了 (春宫) |
| classifier | 25 processed. 12 have a classifier: 施政报告 份/个, 春宫 幅/张, 暗背雨燕 只, 桥台 个/座, 桥接器 个/台, 洋燕 只, 清汤 碗/份, 汤包 个/笼, 汤料 包/袋, 汤药 碗/服/剂, 灰背燕尾 只, 燕尾服 件/套 |
| breakdown-senses | 24 updated, 0 failed |
| breakdown-elaboration | 14 notes and 11 null. 施政报告, 施暴 and 桥台 were rejected as `restates_definition` and repaired to null. 施特劳斯 and 汤加 are `sound`; 春宫 is `origin` |
| superposition-groups | 0 characters to author (all 44 were already current); apply stamped 25/25 |

## §5 checks
- 25/25 of the batch are discoverable, and every column is populated.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,138/114,701 zh discoverable. This is a moving subset.
- Usage: five_hour none, weekly_all 28% (27.3), resets 2026-12-07T01:00Z.

## Flags for human review
- **Content (春宫):** the clusterer kept the “erotic picture” sense, ranked last with frequency score 1. That sense has one example sentence, deliberately tame: 博物馆里有几张明朝的春宫画，只有成年人可以参观。 The headword is a historical term (the Crown Prince's palace) and the sense is non-explicit, so it was not dropped under §3c. Confirm that this is acceptable.
- **CLUSTER REVIEW:**
  - 汤料: split into “mix” and “ingredients”
  - 燕国: the north-Hebei sense kept as its own cluster
  - 春宫: the Crown Prince split from the palace sense
- **Short-gloss review:** 汤料 “soup ingredients”, 燕国 “Yan kingdoms”, 春宫 “the Crown Prince”, 板桥市, 灰背燕尾, 汤药
- **Wrong breakdown glosses on unclustered characters** (a recurring corpus defect):
  - 燕 = “Yan, a vassal state” on 暗背雨燕, 洋燕, 灰背燕尾 and 燕尾服; it should be swallow. The elaboration notes use swallow.
  - 施 = “(bound form) to put into effect” on 施特劳斯 (a transliteration)
  - 桥 has no sense tag
- **Forced breakdown-sense picks:**
  - 特 and 劳 in 施特劳斯, and 汤 and 加 in 汤加: phonetic, but no phonetic candidate exists
  - 汤 in 汤原县: a place name
  - 春 in 春宫: “spring (season)”, through spring = east
- **Unfixable segmentation:** single-character splits cannot be reported, so 张/家/口, 东/北部 and 河/北/北部 remain.
- No content-policy drops.
