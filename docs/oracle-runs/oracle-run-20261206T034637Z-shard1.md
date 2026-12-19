# Oracle run 20261206T034637Z — shard 1/4 (zh, --new worker)

- **Backup:** `server/backups/det-20261206T031720Z-shard1-r0317.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (the --discoverable scope belongs to the other worker)
- **Batch (25):** 自拍照, 舌下片, 舌头, 借此, 蓝舌病, 见亮, 视亮度, 贵府, 轻口薄舌, 开创, 雄性激素, 零件, 零吃, 零用, 零声母, 零号病人, 零部件, 零杂, 零食, 零点能, 顶杆, 首创者, 首府, 黄腰柳莺, 黑森林
- **Result:** the final planner re-run over the batch returned 0 prompts across 0 scripts. All **25 promoted** (0 not ready).
- **§3c drops:** none.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (×3 links + seg-audit + tagger), breakdown-senses, breakdown-elaboration (16 notes, 9 null; 1 rejected and repaired to null), superposition-groups (0 prompts, applied), classifier (16 with classifier, 9 empty). The planner surfaced classifier only after breakdown-elaboration.

## Verification (§5)
| Check | Result |
|---|---|
| Newly discoverable rows with a null required column | 0 |
| Reviewed fields moved | 0 |
| Discoverable rows without a level | 0 |
| breakdownSenseOrphan (corpus) | 0 |
| sentenceSenseOrphan (corpus) | 87 → 87 (flat; the reconcile scope belongs to the --discoverable worker) |
| Usage at end | weekly_all 73% (72.3% at start) |

## Notes for review
- **CLUSTER REVIEW:** the generator answers needed a sense pick on the multi-sense words 舌头 (tongue vs. captured enemy soldier), 借此 and 零用. Check the cluster split on these.
- **Segmenter defects** in example sentences, with no fitting sense to tag (fix belongs in the segmenter, not here):
  - 拉萨 split as 拉/萨 (拉 tagged "to pull / drag")
  - 西藏 split as 西/藏
  - 新疆 split as 新/疆
  - 乌鲁木齐 split as 乌/鲁/木/齐
  - 得了 ("contracted a disease") had no matching label; sense 0 was used
- **Seg-audit exceptions stored:** 换新; 家的, 才能; 奶奶的, 有一些, 只是 (6 tokens on 5 of 75 sentences).
- **见亮:** the elaboration validator rejected an invented "shed light" image. 亮 here stands in for 谅 (见亮 is a variant of 见谅), so the note was repaired to null. In breakdown-senses, 见 was assigned "to appear to be / show"; no candidate fits the 谅 reading.
