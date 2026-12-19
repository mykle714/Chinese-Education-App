# Oracle run 20261204T183209Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T183213Z-20261204T183209Z-shard2-new.sql.gz`, taken at round start. It has already been pruned from disk: `backup-det.sh` keeps only the newest dump (`DET_BACKUP_KEEP=1`), and shard 3's 18:47Z backup replaced it. |
| Batch | 路由协议, 过氧化, 雅礼协会, 双氧水, 露齿, 显出, 显影, 显微学, 显现, 显目, 显职, 显见, 显露出, 风控, 体协, 高参, 高丽参, 党参, 齿, 齿轮齿条, 一致性, 主使, 二致, 亚欧大陆, 使不得 |
| Promote | Considered 25, Promoted 25, Already discoverable 0, Not ready 0 |
| Difficulty | 5: 一致性, 使不得, 显出, 显现, 显露出, 齿 · 6: the other 19 |
| Corpus | 37,211 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress. |
| Content-policy drops | none |
| Usage | weekly_all is at 39% at the end (resets 2026-12-07T01:00Z) |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0**, so no rise
- Batch rows with a null required field (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown` on multi-char words, or `difficulty`): **0**

## Step outcomes
| Step | Result |
|---|---|
| cluster-definitions | done. See the CLUSTER REVIEW items below. |
| long-definitions | done. The 主使 and 显影 repairs were adjudicated, and the adjudicator chose opus both times. |
| example-sentences | converged after the generator → reviewer → seg-audit → tagger links. The replacement sentences for 齿 and 显影 were accepted. The seg audit stored 6 tokens on 6 of the 69 audited sentences: 都会 (twice), 新政 (in 新政策), 个人 (in 几个人), 结了 (in 冻结了) and 有了 (in 就算有了). |
| classifier | 25 updated. 7 words have a classifier: 路由协议 种, 体协 个, 高参 位/名, 高丽参 根/支, 党参 根, 齿 颗/个, 齿轮齿条 套. |
| breakdown-senses | 24 updated. 齿 is a single character, so the step does not apply to it. |
| breakdown-elaboration | 15 notes were drafted and 13 were accepted on the first pass. 一致性 was rejected as `wrong_literal_translation` because its quote reversed the character order; the repaired note is "“One-reaching -ness”: …". 风控 was rejected as `sense_correction` for "no wind involved"; the repaired note is "“Risk control”: a clipped form taking one character each from the words for “risk” and “control”." Both repairs passed re-validation. 9 words have no note: 亚欧大陆, 露齿, 显出, 显现, 显目, 显职, 显见, 显露出, 高参. Single-character 齿 is not applicable. |
| superposition-groups | 0 prompts. The apply step was still run, and all 24 multi-character rows are complete. |

## Sample content
- **双氧水** (long def): "The clear liquid sold in pharmacies and used to clean cuts, kill germs and bleach things. It fizzes when it touches a wound."
- **雅礼协会** (long def): "A nonprofit group tied to Yale University that has run teaching, health and cultural exchange programs between the United States and China since 1901."
- **使不得** (long def): two senses (verb and adjective). The first is "Said to stop someone from doing something because it would be wrong, harmful or improper. People often say it twice in a row as a quick, urgent warning."
- **高丽参** note: "“Goryeo ginseng”: named after Goryeo, the old Korean kingdom that gave English its “Korea”."
- **双氧水** note: "“Double oxygen water”: water with a second oxygen atom, H2O2 instead of H2O."

## For a human to double-check
- **CLUSTER REVIEW 二致**: this word only occurs bound inside 毫无二致 and 别无二致.
- **CLUSTER REVIEW 使不得**: CEDICT gives the reading as 'shi3 bu de'. It is stored as shi3 bu5 de5.
- **CLUSTER REVIEW 露齿**: the note "also pr. lou4 chi3" was kept inside its only sense.
- **BREAKDOWN SENSE REVIEW**:
  - 路由协议 路: there is no exact "route" label.
  - 雅礼协会 礼: 雅礼 here is a sound transcription of "Yale".
  - 风控 风: here 风 is clipped from 风险 "risk".
  - 体协 体: here 体 is clipped from 体育 "sports".
  - 高丽参 高: here 高丽 means Goryeo/Korea.
  - 党参 党: here 党 is clipped from Shangdang, a place name.
  - 一致性 致, 主使 使 and 二致 致: no candidate label matches exactly, so the closest label was used.
- **Example sentence "这个齿轮少了一个齿"**: the segmenter split 齿轮 into 齿 + 轮, and both 齿 are tagged as headword occurrences. So 齿轮 "gear" is not treated as a unit in that sentence.
- **二致 elaboration note** ("Two manners": a classical fossil used only after "no"): the validator accepted it, but the "two manners" gloss of 致 is a judgment call.
