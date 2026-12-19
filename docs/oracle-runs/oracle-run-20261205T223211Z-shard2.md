# Oracle run 20261205T223211Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 |
| Batch (25) | 负片, 负重, 负电, 降低, 降压, 降服, 降温, 降职, 降落, 降号, 降调, 高唐, 麻章区, 党章, 亚撒, 以利亚撒, 仪, 仪器, 仪节, 仪表盘, 两仪, 六分仪座, 博物馆, 反英雄, 壁助 |
| Backup | `server/backups/det-20261205T223331Z-20261205T223211Z-shard2-new.sql.gz` (taken at round start; already pruned by another shard's backup — KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 68.3% (resets 2026-12-07 01:00 UTC) |

## Steps run
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level
- frequency-score (1:9, 2:8, 3:5, 4:3), cluster-definitions (25)
  - Cluster review notes: 两仪 (its clusters could be merged), 壁助 (rare literary word), 降服 (only intransitive glosses are given; it is also transitive "to subdue").
- long-definitions (25). The 负重 draft cited 忍辱负重, a chengyu containing the headword, so that paragraph was removed. In 壁助, the adjudicator picked opus. longdef-citations: 0 prompts, applied to stamp.
- example-sentences (25/25): three sentence sets, each going seg-audit → tagger. Seg-audit flagged 11 unmergeable segments: 大国 (犹大国), 完了, 在家 (在家谱), 坏了, 天和, 空中 (夜空中), 有了, 体会 (物体会), 不能 (能不能), 来得, 就要.
- classifier (25): 仪器 [台,件,套], 仪表盘 [个,块], 博物馆 [座,家,个], 负片 [张], 反英雄 [个], 降号 [个], 党章 [部]; every other word [].
- breakdown-senses (24 multi-char). Weak or fallback fits:
  - Transliterations: 亚撒, 以利亚撒.
  - Place names: 高唐, 麻章区.
  - 仪节's 节 is tagged "festival" (it should be etiquette/rite).
  - 两仪's 仪 is tagged "ceremony" (it should be form).
  - 壁助's 壁 is tagged "wall" (the word is a variant of 臂助).
  - Weak fits for 分 (六分仪座), 雄 (反英雄), 压 (降压) and 盘 (仪表盘).
- breakdown-elaboration (24): 8 notes, 16 null; the validator accepted all 8.
  - Sound notes: 亚撒, 以利亚撒.
  - Image notes: 仪表盘, 六分仪座, 博物馆, 负片, 降号.
  - Origin note: 两仪 (the Book of Changes).
- superposition-groups (0 prompts; applied to stamp; 24/24 complete)

## Levels
| Level | Words |
|---|---|
| 3 | 博物馆 |
| 4 | 降低, 降温, 降落 |
| 5 | 仪, 仪器, 仪表盘, 降压 |
| 6 | 亚撒, 以利亚撒, 仪节, 两仪, 六分仪座, 反英雄, 壁助, 负片, 负重, 负电, 降服, 降职, 降号, 降调, 高唐, 麻章区, 党章 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Null-check (longDefinition / exampleSentences / partsOfSpeech / frequencyScore / definitionClusters): **0** batch rows flagged.
- The convergence re-run of the planner reported no cross-row drift.
- Corpus discoverable: 39,895 / 114,701 (a moving subset).

## Data-quality notes (not fixed by this round)
- 降服 clusters lack the transitive sense "to subdue (someone)".
- 壁助 is a rare variant of 臂助, and its breakdown sense for 壁 (wall) is misleading.
- 仪节 / 两仪 breakdown-sense tags pick the wrong sense of 节 / 仪 (see above).
