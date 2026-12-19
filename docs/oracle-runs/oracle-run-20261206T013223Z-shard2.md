# Oracle run 20261206T013223Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (another worker owns the discoverable refresh scope) |
| Batch (25) | 二杆子, 亮, 亮堂堂, 亮彩, 亮眼人, 亮黄灯, 人工照亮, 保尔森, 借, 借位, 借光, 借助, 借单, 借指, 借方, 借东风, 借款人, 借端, 借调, 借重, 假借, 光亮度, 内务府, 公共零点, 公府 |
| Backup | `server/backups/det-20261206T013227Z-20261206T013223Z-shard2-new.sql.gz` (taken at round start; may already be pruned by another shard's backup, because KEEP=1 is shared across shards) |
| Planner at start | 339 prompts across 14 scripts |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 72% (resets 2026-12-07 01:00 UTC) |

## Steps run
- A1.5, then numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score.
- cluster-definitions (25).
  - ⚠ CLUSTER REVIEW: 二杆子, 亮黄灯, 保尔森, 借指, 借东风.
  - SENSE RENAMED for 亮 (3 labels). The rename was carried forward to 193 sentence tags in 183 rows and to 13 breakdown rows. No SENSE SPLIT.
  - ⚠ SHORT GLOSS: 借光 → "reflected glory".
- long-definitions (25). 假借 was rejected once for register and passed on the repair. longdef-citations stamped all 25.
- example-sentences (25/25).
  - The reviewer rejected 借光 twice for unnatural sentences. Its rewrites use the reflected-glory verb sense (全家人都跟着借光; 老同学也跟着借光了).
  - 假借's 从不假借 was accepted on its second review.
  - POS-coverage 4th sentences were added for 借 (preposition: 借着月光…) and 假借 (noun: 在六书中，假借是…).
  - Seg-audit flags: 明了 (写明了), 个人 (两个人), 里人 (村里人), 成了 (办成了), 得了 (他得了冠军), 别的 (特别的).
- breakdown-senses (23). ⚠ review notes:
  - 保尔森: 保 and 尔 are transliteration placeholders.
  - 亮堂堂: 堂 is a reduplicated suffix.
  - 人工照亮: 工 was given "work, labor".
  - 借端: 端 was given "aspect / facet", the closest available for "pretext".
  - 内务府: 府 means "office", not "prefecture".
- breakdown-elaboration (23): 13 notes, 10 null.
  - Sound: 保尔森.
  - Origin: 借东风. The validator rejected the first draft as folk etymology for stating Zhuge Liang's east wind as history. The repair attributes it to the novel *Romance of the Three Kingdoms*.
  - Image: 亮眼人, 亮黄灯, 借位, 借光, 借指, 借端, 借调, 借重, 假借, 内务府, 公府.
- classifier (25): 4 with a classifier: 二杆子 [个], 亮眼人 [位,个], 借单 [张], 借款人 [位,个]. The rest are [].
- superposition-groups: 0 prompts; applied to stamp; 23/23 complete.

## Levels
| Level | Words |
|---|---|
| 3 | 亮, 借 |
| 5 | 借助 |
| 6 | 二杆子, 亮堂堂, 亮彩, 亮眼人, 亮黄灯, 人工照亮, 保尔森, 借位, 借光, 借单, 借指, 借方, 借东风, 借款人, 借端, 借调, 借重, 假借, 光亮度, 内务府, 公共零点, 公府 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Null check (partsOfSpeech / longDefinition / exampleSentences / definitionClusters / frequencyScore / difficulty): **0** batch rows flagged.
- Orphaned senses: breakdownSenseOrphan went from 1 to **0**; sentenceSenseOrphan (corpus-wide) went from 186 to **137**. No rise.
- Corpus discoverable: 40,170 / 114,701. This is a moving subset.

## Data-quality notes (not fixed by this round)
- Tagger sense-inventory gaps:
  - 借 has no sense list, so the preposition use is tagged by pos only.
  - 解 offered only the verb-led "to solve / a solution" for 没有解.
  - 一种 has no "a kind of" (numeral + classifier) reading.
- 保尔森 is a transliteration, but the breakdown still carries placeholder senses for 保 and 尔.
