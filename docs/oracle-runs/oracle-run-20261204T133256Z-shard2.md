# Oracle run 20261204T133256Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T133256Z-20261204T133256Z-shard2-new.sql.gz` |
| Batch | 编者, 编队, 胡编乱造, 草编, 言不及义, 论及, 路桥区, 军事设施, 造桥乡, 进宫, 过桥米线, 选编, 酒刺, 金汤, 随之而后, 随口, 随和, 随州市, 随心, 随想曲, 随机, 随机性, 随机时间, 随处可见, 随身道具 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Difficulty | 4: 随机 · 5: 编者, 军事设施, 过桥米线, 随口, 随和, 随心, 随机性, 随机时间, 随处可见 · 6: the other 15 |
| Content-policy drops | none |
| Usage | weekly_all 34% (33.6) at the end; resets 2026-12-07T01:00Z |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the end, so no rise
- Batch rows missing `partsOfSpeech` / `longDefinition` / `exampleSentences` / `frequencyScore` / `breakdown` / `difficulty`: **0**

## Step outcomes
| Step | Result |
|---|---|
| POS, word-forms, process-definitions-array, hsk-level, frequency-score | done |
| cluster-definitions | 25 updated |
| long-definitions | 25 updated. The reviewer rejected 酒刺 and 随机性, so both were rewritten. 过桥米线 was over length, so it was shortened. |
| longdef-citations | done. The 随机应变 citation was dropped from 随机 because it contains the headword. |
| example-sentences | written over the review → replacement → segmentation-audit → tagger chain; ended at Failed 0 |
| classifier | 25 updated: 10 with a classifier, 15 without |
| breakdown-senses | 25/25 tagged |
| breakdown-elaboration | 13 notes accepted by the validator. 12 have no note: 8 the writer chose to leave empty, and 4 that the validator rejected were repaired to no note (选编, 酒刺, 随之而后, 随身道具). |
| superposition-groups | 0 prompts (51 characters already current); the apply step was still run, 25/25 complete |

- **Classifiers:**
  - 军事设施 处/个
  - 编者 位/个
  - 编队 支
  - 草编 件
  - 过桥米线 碗
  - 选编 本/部
  - 酒刺 颗/个
  - 随想曲 首/支
  - 随机时间 个 (borderline)
  - 随身道具 件/个
- **Origin notes:**
  - 过桥米线: the note is framed as a legend, not as fact.
  - 金汤: from 金城汤池.

## Review flags
- **Cluster review:**
  - 编队: "organize into teams" was split off from "formation".
  - 随心: "to find satisfactory" was split off.
  - 随机: "pragmatic" is grouped with "as the situation requires".
- **Data quirks:**
  - 随之而后 still has the systemic `hoù` pinyin typo.
  - In the 随处可见 wordForms, the key is adjective but the POS is verb.
  - The targetPos of 随机 in sentence 0 is adjective, although the use there is adverbial.
- **Example sentences:**
  - Three sentences were rejected and replaced: 草编, 金汤, 随心.
  - The segmentation audit split these segmenter glue defects: 在台, 的话, 个人 (×2), 假的, 跟人, 难说, 吃的, 得很 (×2), 好多, 没有什么.
  - 昆明 is segmented as 昆 + 明, which is a dictionary gap.
  - The second sentence for 进宫 uses the slang sense "go to jail".
- **Breakdown-sense review notes:** these are nominal picks for place names and for characters with no fitting label:
  - 路桥区: 桥 had no candidates listed.
  - 造桥乡: a place name.
  - 随身道具: 道 has no "prop" sense.
  - 随处可见 and 随之而后: the 随 picks.
