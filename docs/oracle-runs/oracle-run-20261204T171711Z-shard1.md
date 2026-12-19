# Oracle run 20261204T171711Z — shard 1/4 (zh, worker role NEW)

**Backup:** `server/backups/det-20261204T171711Z-shard1-4.sql.gz`
**Outcome:** converged (the planner re-run found 0 prompts across 0 scripts). **25 promoted**, 0 not ready.

## Promoted (25)
古灵精怪, 哈迪, 塔迪奇, 大使级, 大脚怪, 大致, 大陆性, 大惊小怪, 天使, 天那水, 奥斯陆, 密切注视, 密致, 实验, 实验所, 少见多怪, 巴塞罗那, 巴氏试验, 布迪亚, 心神专注, 快熟面, 怪事, 怪念头, 怪模怪样, 怪里怪气

## Scripts run
- example-sentences: 3 seg-audit/tagger links, Updated 25
- classifier: 9 got classifiers, 16 got none (大脚怪 个/只; 天使 个/位; 天那水 瓶/桶; 实验 个/次/项; 实验所 个/家/所; 巴氏试验 次; 快熟面 包/碗/袋; 怪事 件; 怪念头 个)
- breakdown-senses: Updated 25 (no character omitted)
- breakdown-elaboration: drafter → validator → repair → validator; Repaired 1, Failed 0
- superposition-groups: 0 prompts, apply stamped 25/25

## Review flags
- **CLUSTER REVIEW:** 古灵精怪, 塔迪奇, 实验, 实验所, 少见多怪, 怪念头. 古灵精怪's definitions are near-duplicates.
- **BREAKDOWN SENSE REVIEW:**
  - Transliterations, where no cluster carries a phonetic sense: 哈迪, 塔迪奇, 天那水, 奥斯陆, 巴塞罗那, 巴氏试验, 布迪亚
  - 注 sense does not match the word: 密切注视, 心神专注
  - 怪里怪气: 里/气 are filler morphemes
  - 大惊小怪: 大/小 are used adverbially
- **Elaboration repair:** the validator rejected 古灵精怪 (wrong_literal_translation). It was repaired to "“Ancient, nimble, goblin-strange”: as quick-witted and odd as a mischievous goblin spirit." and re-validation accepted it.
- **Data corrections made through the pipeline:** 奥斯陆's tones were fixed, and 哈迪's gloss was set to "Hardy".

## Segmentation fixes made in seg-audit
| Mis-split | Fixed to |
|---|---|
| 觉/得很 | 觉得 |
| 什么样/子 | 什么 + 样子 |
| 冬/天冷 | 冬天 |
| 各/国都 | 各国 |

These are segmenter defects that will recur on other sentences.

## §5 verification
- All 25 rows have non-null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier and difficulty.
- No validator-approved or validator-flagged fields were touched (0 rows).
- discoverable_without_level = 0 (corpus-wide).
- rows_with_orphaned_sense = 0 (corpus-wide).
- Usage at round end: weekly 38%.
