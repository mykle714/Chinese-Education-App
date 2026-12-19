# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T13:47Z → ~14:18Z | weekly_all ~7% → 8%; five_hour not reported (null) | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T134718Z-shard3-4-new.sql.gz`. **It has been deleted.** Shard 1's 14:17Z dump rotated it out, because `DET_BACKUP_KEEP=1` is shared across all workers. This is the fourth round in a row with this defect. All 25 rows were never-enriched, `discoverable = FALSE` rows before the round, so a rollback means un-promoting them.

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 3267 | 中卷 | 6 | ["只","条"] |
| 6703 | 伊伦 | 6 | [] |
| 8215 | 保险套 | 5 | ["个","只"] |
| 8859 | 伦 | 6 | [] |
| 8867 | 伦理 | 5 | [] |
| 10611 | 光检测器 | 6 | ["个","台"] |
| 11051 | 内卷 | 5 | [] |
| 15623 | 劳伦斯 | 6 | [] |
| 17659 | 卷地皮 | 6 | [] |
| 17671 | 卷笔刀 | 4 | ["个","把"] |
| 27127 | 多伦县 | 6 | [] |
| 28503 | 天伦之乐 | 6 | [] |
| 28795 | 天险 | 6 | ["处","道"] |
| 28879 | 太宗 | 6 | ["位"] |
| 31855 | 安检 | 4 | [] |
| 32055 | 宗 | 6 | [] |
| 32063 | 宗师 | 6 | ["位","代"] |
| 32067 | 宗教团 | 6 | ["个"] |
| 32075 | 宗法 | 6 | [] |
| 35063 | 居心险恶 | 6 | [] |
| 37691 | 年检 | 5 | [] |
| 113059 | 关节炎 | 5 | [] |
| 115591 | 雪顿 | 6 | [] |
| 120279 | 骨关节炎 | 6 | [] |
| 123347 | 点头招呼 | 5 | [] |

Corpus counter after promotion: **34,348** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, definitions array, POS, word-forms, hsk-level, frequency-score) | All applicable batch rows updated. |
| cluster-definitions | All updated, with no SENSE SPLIT lines. Three flags were raised; see "Uncertain" below. |
| long-definitions + longdef-citations | All updated and stamped. |
| example-sentences | 25/25. The final apply showed Updated 2 / Failed 0 and left 0 unanswered prompts. The segmenter splits non-det place names (拉萨, 西藏 and 内蒙古 are absent from the det), so the 雪顿 sentences and 多伦县 sentence 0 were rewritten without them. The segmentation audit flagged 7 tokens, including 个人, 盖上, 都会, 得了, 一道, 国家 (中国家庭) and 不快. |
| breakdown-senses | 22 updated, 0 failed. Transliterations (伊伦, 劳伦斯, 多伦县, 雪顿) were given a best-guess sense with a review note, because the skill forbids omitting a character. |
| breakdown-elaboration | 15 notes and 8 null. The 15 notes are 11 image, 4 sound (伊伦, 劳伦斯, 多伦县, 雪顿) and 1 origin (太宗). The validator accepted all 15. |
| superposition-groups | 1 prompt, for 卷 (龹 hat / crossing sweeps / 㔾). 23 of 23 word rows complete. |
| classifier | 25 updated: 8 got a classifier and 17 got []. The planner unblocked it only after the first re-run. |

## Sample content
- **内卷**: "“Inward roll”: effort curling back on itself, so everyone works harder and nobody gets ahead."
- **卷笔刀**: "“Roll pen knife”: a blade you twist the pencil against, so the wood curls off in a roll."
- **天险**: "“Heaven danger”: a barrier made by nature, not by people, like a cliff or a river gorge."
- **太宗** (origin): "“Great ancestor”: a temple name honoring a dynasty's second ruler, after the founding 太祖."

## Guardrail evidence
- `reviewed_touched` since run start (13:47:18Z) = **0**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- All 25 rows are discoverable and have non-null POS, long definition, example sentences, frequency score, classifier and difficulty. 23/23 multi-character rows have a breakdown; 伦 and 宗 are single characters.

## Uncertain / for human review
- **CLUSTER REVIEW flags:**
  - 内卷: "rat race" was split from the involution and embryology senses.
  - 宗: the "purpose" sense was kept separate.
  - 太宗 (SHORT GLOSS): "King Taejong" of Joseon.
- **骨关节炎's breakdown sense for 节 is "festival"** (gloss "seasonal festival"). This is wrong; it should be "joint, node". The step did not prompt for 节 this round (only 关 and 炎), so a pre-pass assigned the bad sense. Fix with `backfill-breakdown-senses --force --words=骨关节炎`. 关节炎 got "joint, node" correctly.
- **关 has no "joint / juncture" sense.** In 关节炎 and 骨关节炎 it was tagged "mountain pass", the closest candidate.
- **卷 has no sense tag in breakdowns.** The gloss is just "a roll", and no candidates were offered.
- **Transliteration characters** (伊/伦 in 伊伦, 劳/伦 in 劳伦斯, 多/伦 in 多伦县, 雪/顿 in 雪顿) carry meaningless semantic senses because no "phonetic" cluster exists for them. The elaboration notes mark each of these words as sound loans.
- **居 in 居心险恶** was tagged "to store up". No "to harbor (intentions)" sense exists.
- **Carried over from earlier rounds:** the 销 sell-compounds (热销, 统销, 行销, 试销), and the missing 录 "admit" and 签 "to sign" senses.

## Content-policy drops
None. 保险套 (condom) is a clinical/health term, not explicit sexual content, so it was kept.
