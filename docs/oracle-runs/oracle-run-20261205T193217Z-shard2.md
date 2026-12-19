# Oracle run 20261205T193217Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 苦寒, 万智牌, 虫洞, 要紧, 解寒, 变把戏, 酸式盐, 里维埃拉, 量刑, 开山鼻祖, 电灯泡, 风洞, 高寒, 松紧带, 盐分, 盐场, 盐度, 盐湖区, 盐边县, 盐酸, 龙洞, 下降, 不分胜负, 不甘后人, 以至于 |
| Backup | `server/backups/det-20261205T193217Z-20261205T193217Z-shard2-new.sql.gz` (taken at round start; since pruned by another shard's backup because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 65.2% (resets 2026-12-07 01:00 UTC) |

## Steps run
Enrichment, in manifest order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions (要紧 has a ⚠ CLUSTER REVIEW note; 以至于 and 电灯泡 have 2 senses each)
- long-definitions (reviewer chain). The reviewer rejected 4 drafts: 苦寒, 电灯泡 and 盐度 for comments_on_register, and 变把戏 for covers_other_sense. Opus won all 4 adjudications.
- longdef-citations (0 prompts)
- example-sentences (25/25: generate → reviewer → retry → seg-audit → tagger). Only 解寒 sentence 2 was rejected; it was replaced by 外面那么冷，喝杯热茶【解寒】吧。 and accepted.
- classifier (25 words: 10 have a classifier, 15 have none)
- breakdown-senses (25/25). 5 have ⚠ BREAKDOWN SENSE REVIEW notes: 以至于 (以), 万智牌 (万), 变把戏 (把), 里维埃拉 (里/维/拉 phonetic), 盐边县 (边).
- breakdown-elaboration (25): 11 notes accepted and 14 left with no note.
  - The validator rejected 4 drafts: 不分胜负, 不甘后人 and 苦寒 for restates_definition, and 万智牌 for invented_imagery. All 4 were repaired to no note.
- superposition-groups (0 prompts; applied to stamp; all 52 characters were already current)

## Levels
| Level | Words |
|---|---|
| 4 | 下降, 要紧, 电灯泡 |
| 5 | 以至于, 变把戏, 松紧带, 盐分 |
| 6 | 不分胜负, 不甘后人, 苦寒, 万智牌, 虫洞, 解寒, 酸式盐, 里维埃拉, 量刑, 开山鼻祖, 风洞, 高寒, 盐场, 盐度, 盐湖区, 盐边县, 盐酸, 龙洞 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**
- Every batch row has a longDefinition and 3 example sentences.
- Corpus discoverable: 39,597 / 114,701. This is a moving subset.

## Data-quality notes (not fixed by this round)
- 不甘后人's `pronunciation` is stored as "bù gān hoù rén", with the tone mark on the wrong vowel (it should be hòu). It flows into every prompt.
- The segmenter split 西藏 into 西/藏 in a 高寒 example sentence. Seg-audit can only split segments, not merge them.
- 虫洞 and 龙洞 got the generic classifier 个. That is borderline under the classifier prompt's rule against using 个 as a fallback.
