# Oracle run 20261205T203210Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 以降, 保持器, 势降, 南唐, 唐代, 唐古拉山, 唐山市, 唐书, 唐楼, 唐氏症, 唐狗, 唐纳德, 大费周章, 手章, 拉马特甘, 招降, 持, 持国天, 持平之论, 持用, 支持者, 沉降, 甘, 甘地, 甘德 |
| Backup | `server/backups/det-20261205T203212Z-20261205T203210Z-shard2-new.sql.gz` (taken at round start; may since be pruned by another shard's backup, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 67% (resets 2026-12-07 01:00 UTC) |

## Steps run
Enrichment, in manifest order:
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-levels
- frequency-score
- cluster-definitions
  - ⚠ CLUSTER REVIEW notes: 手章, 甘.
  - SHORT GLOSS REVIEW notes: 手章, 持用, 甘德, 甘.
  - SENSE RENAMED: 甘 and 持. The clusterer carried these forward itself; no SENSE SPLIT was reported.
  - 唐氏症: the offensive "mongolism" gloss was pruned.
- long-definitions (25). 唐代 needed compression, from 203 to 195 characters.
- longdef-citations (stamped)
- example-sentences (25/25: generate → reviewer → retry → seg-audit → tagger).
  - Sentences were self-rejected and retried for 以降, 唐纳德 (Donald Duck), 持用 and 甘 (the 甘美 compound).
  - 持's "to support" sense is filled via 扶持, and its "to manage" sense via 持家. Both compounds were deliberately left split, so 持 can be tagged.
- classifier (25 words: 9 have a classifier, 16 have none)
- breakdown-senses (23 multi-char words). Review notes were emitted for transliterations: 甘地, 甘德, 拉马特甘, 唐纳德, 唐古拉山. There was also one for 持平之论.
- breakdown-elaboration (23): 14 notes accepted and 9 left with no note.
  - 唐古拉山 was rejected as factual_error, because 山 is not phonetic. It was repaired to "first three by sound; 山 adds “mountain”".
  - 唐楼 was rejected as sense_correction. It was repaired to a note that silently uses the southern "Tang = Chinese" sense.
- superposition-groups (0 prompts; applied to stamp; all 39 characters were already current)

## Levels
| Level | Words |
|---|---|
| 5 | 唐代, 持, 支持者, 甘 |
| 6 | 以降, 保持器, 势降, 南唐, 唐书, 唐古拉山, 唐山市, 唐楼, 唐氏症, 唐狗, 唐纳德, 大费周章, 手章, 拉马特甘, 招降, 持国天, 持平之论, 持用, 沉降, 甘地, 甘德 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**
- Every batch row has a longDefinition, partsOfSpeech, frequencyScore and ≥3 example sentences (持 has 4).
- `breakdown` is NULL only on the single-char words 持 and 甘, where the step does not apply.
- Corpus discoverable: 39,696 / 114,701. This is a moving subset.

## Data-quality notes (not fixed by this round)
- 持平之论 got the classifier 个. That is borderline: it should arguably be [].
- Seg-audit flagged segments in other words' sentences that it could not merge: 的话, 完了 (×2), 路上, 得很, 到底/到部. 西宁 stayed split as 西/宁 (the same merge limitation as 西藏 last round).
