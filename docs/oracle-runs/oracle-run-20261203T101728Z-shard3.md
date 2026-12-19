# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T09:47Z → ~10:25Z | weekly_all 3% → 3.1%; five_hour not reported | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup
`server/backups/det-20261203T094710Z-shard3-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261203T094710Z-shard3-new.sql.gz | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 24055 | 圈钱 | 5 | [] |
| 26015 | 报销 | 5 | [] |
| 27047 | 外观设计 | 5 | 种, 个 |
| 27643 | 大圆圈 | 6 | 个 |
| 27943 | 大气圈 | 6 | [] |
| 29435 | 套圈 | 6 | 个 |
| 30519 | 威灵顿 | 6 | [] |
| 31091 | 孔子 | 4 | [] |
| 31099 | 孔德 | 6 | [] |
| 31103 | 孔明 | 6 | [] |
| 31107 | 孔武有力 | 6 | [] |
| 31111 | 孔眼 | 6 | 个 |
| 31119 | 孔院 | 6 | 所, 家 |
| 31123 | 孔雀座 | 6 | [] |
| 31907 | 安设 | 6 | [] |
| 32455 | 室内设计 | 5 | [] |
| 34115 | 导读 | 6 | 篇, 份 |
| 36191 | 工业设计 | 5 | [] |
| 36219 | 工读生 | 6 | 个, 名 |
| 36739 | 市场营销 | 5 | [] |
| 36895 | 布里奇顿 | 6 | [] |
| 42187 | 想方设法 | 5 | [] |
| 42563 | 感应线圈 | 6 | 个, 只 |
| 43427 | 成圈 | 6 | [] |
| 44287 | 打呼 | 5 | [] |

Corpus counter after promotion: **33,948 of 114,701** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | All batch rows updated. No validator rejections. |
| A1.5 reading check | Every headword kept its cedict primary reading. |
| cluster-definitions | 25 rows, 28 clusters. Multi-sense words: 报销 (claim expenses / write off), 外观设计 (exterior design / design patent), 威灵顿 (name / NZ capital), 工读生 (working student / reform-school student) and 套圈 (ring toss / ferrule). |
| long-definitions | 25 rows. My first drafts for 孔子 and 孔明 were over the 200-char cap, so I trimmed them before submitting. My 大气圈 draft broke the register rule ("used mainly in geography…"), and the opus retry won adjudication. |
| longdef-citations | 0 prompts. The apply run was done to stamp the rows. |
| example-sentences | The reviewer rejected 1 sentence: 成圈 #1, which was replaced by an accepted retry. The script's Opus repair then regenerated 1 sentence for 成圈; it was audited and tagged as a single follow-up link. Audit splits: 家的, 空中, 人们, 进水, 层楼, 着手, 个人. 7 exception tokens are stored. Tagger: senses were omitted where no candidate fit (一家, 曲 in 曲阜, 套/中 in 套中). |
| classifier | 25 updated. 8 rows have a classifier (see the table). The other 17 are empty arrays. |
| breakdown-senses | 25 updated. Every component was assigned. Transliterations (威灵顿, 孔德, 布里奇顿) and 子 in 孔子 (an honorific, "master") got closest-candidate picks, each with a reviewNote. |
| breakdown-elaboration | 14 notes written, 11 null. Sound notes: 威灵顿, 孔德, 布里奇顿. Origin notes: 孔子, 孔明, 孔武有力, 孔院. Two notes were rejected by the validator and replaced by accepted retries: 孔子 (factual_error: "Confucius" comes from Kong Fuzi) and 打呼 (folk_etymology on "exhale"; the replacement says the word is short for an onomatopoeic word). |
| superposition-groups | 1 character, decided without a model call. 0 prompts. |

## Sample content
- **圈钱** long-def: "To pull in lots of money from people while giving them little of real value back. It is said of companies, stock listings, games or idols that seem to care only about cashing in."
- **大气圈** long-def (opus retry): "The whole layer of air wrapped around the Earth, counted as one of the planet's layers next to its water and rock. It holds the air we breathe and shields us from the sun's harmful rays."
- **孔武有力** elaboration: "“Very martial, having strength”: from the ancient Book of Songs, where the first character means “very”."
- **打呼** example sentence: 他太累了，一躺下就开始打呼。 (He was so tired that he started snoring as soon as he lay down.)

## Guardrail evidence
- No approved or flagged validation row was touched: the `reviewed_touched` query since run start returned **0 rows**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- No SENSE SPLIT or SENSE RENAMED lines were printed this round.
- All 25 batch rows have non-null POS, long definition, example sentences, frequency score, breakdown, classifier and difficulty.

## Uncertain / for human review
- **Breakdown senses for sound-only characters.** In 威灵顿, 孔德 and 布里奇顿, every sense assignment is a placeholder.
- **孔 in 孔子 / 孔德 / 孔明 / 孔眼.** The learner gloss is "hole". In the three names, 孔 is the surname or the classical "very". The elaboration notes cover this for 孔子, 孔明 and 孔武有力.
- **成圈** is the only word whose sentences went through the Opus repair path.

## Content-policy drops
None.
