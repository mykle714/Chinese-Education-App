# Oracle run — 2026-12-14T02:17Z → 02:50Z (cron shard-0-2, zh only, role REFRESH)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| single | weekly_all 2% → 2%; five_hour no open window (null) both reads | 1 | none |

**Why the round ended:** §6c convergence. The planner re-run over the batch's own words printed `0 prompt(s) total across 0 script(s).`

**Flat usage:** the weekly reading stayed at 2%. This is benign. On Ultra a 25-word round has measured ~0.0% before. Every prompt was captured to `oracle-prompts.shard-0-2.jsonl` and answered from `oracle-answers.shard-0-2.jsonl` by this session, with no answer arriving from anywhere else.

## Backup
`server/backups/det-20261214T021709Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` (unsharded) reported nothing pending. The round fell through to `--new --limit=25 --shard=0/2`. There were no §3c drops.

## Words promoted (25/25, 0 rejected)
| Word | Id | Level |
|---|---|---|
| 油饼 | 63104 | 5 |
| 灭度 | 66756 | 6 |
| 灭火 | 66760 | 4 |
| 灭绝 | 66764 | 5 |
| 灭菌 | 66768 | 6 |
| 灭音器 | 66772 | 6 |
| 灰飞烟灭 | 68560 | 6 |
| 无量寿 | 69516 | 6 |
| 犬舍 | 71424 | 6 |
| 王充 | 72316 | 6 |
| 琴书 | 72964 | 6 |
| 生态旅游 | 73688 | 5 |
| 画虎类犬 | 74596 | 6 |
| 异响 | 74700 | 5 |
| 皮塔饼 | 76520 | 4 |
| 尽欢而散 | 76788 | 6 |
| 磨灭 | 79384 | 6 |
| 种族灭绝 | 80944 | 6 |
| 红色旅游 | 83932 | 6 |
| 罗威纳犬 | 86824 | 5 |
| 联欢 | 88612 | 5 |
| 背囊 | 89308 | 5 |
| 胶囊 | 90332 | 4 |
| 胆囊 | 90400 | 5 |
| 自生自灭 | 91008 | 6 |

Corpus after the round: 48,452 of 114,701 zh rows are discoverable.

## Per script
All 25 rows were updated by each step unless noted. Validator rejections were 0 unless noted.
- **dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level:** clean.
  - HSK4: 灭火, 皮塔饼, 胶囊.
  - HSK5: 油饼, 灭绝, 生态旅游, 异响, 罗威纳犬, 联欢, 背囊, 胆囊.
  - The rest are HSK6.
- **frequency-score:**
  - 1: 灭度, 无量寿, 王充.
  - 2: 灭音器, 灰飞烟灭, 犬舍, 琴书, 画虎类犬, 尽欢而散.
  - 4: 油饼, 灭火, 胶囊.
  - The rest are 3.
- **cluster-definitions:** converged.
  - Multi-cluster words: 油饼 (2), 灭绝 (3), 无量寿 (2).
  - No SENSE SPLIT or RENAMED lines.
- **long-definitions:** 22 were accepted on the first pass and 3 went to the chooser. Each retry is described below.
  - 灭火: a figurative paragraph was removed.
  - 联欢: the text cited 春节联欢晚会, which contains the headword. Removed.
  - 胆囊: an inaccurate "courage" paragraph and an over-cap length were fixed.
- **longdef-citations:** 0 prompts. Every row was stamped `[]`.
- **example-sentences:** a multi-link chain (generate → seg-audit → tagger, ×3 sentence slots) ending in Updated 25, Failed 0.
  - 7 segment exceptions were stored. Sentence 1: 就学, 好去, 家养. Sentence 2: 傅说, 有的, 组织学. Sentence 3: 家的.
  - In the first tagger draft, 里, 说 and 下 were missing number/tense. A pre-apply check caught this and it was fixed.
- **classifier:** the export captured 25 prompts, although the planner predicted 17. All were applied: Updated 25, Errors 0.
  - 12 words got classifiers: 油饼 [张,块], 灭音器 [个], 无量寿 [尊], 犬舍 [个,间], 异响 [声,种], 皮塔饼 [个,张], 种族灭绝 [场,次], 罗威纳犬 [只,条], 联欢 [场,次], 背囊 [个], 胶囊 [粒,颗], 胆囊 [个].
- **breakdown-senses:** Updated 25. Review notes were left where no candidate fit well:
  - 度 (Buddhist "cross over") was mapped to "to spend (time)".
  - 王 in 王充 is a surname.
  - 书 in 琴书 means storytelling.
  - 皮塔 and 罗威纳 are phonetic.
  - 胶 means gelatin.
  - 灭 in 自生自灭 means "perish".
- **breakdown-elaboration:** 13 notes and 12 null.
  - The validator link rejected 4 drafts as `restates_definition`: 灭菌, 生态旅游, 尽欢而散, 联欢. Each was repaired to no note.
- **superposition-groups:** 0 prompts (all 50 characters already current). Apply was run and all 25 rows were stamped.

## Cluster review flags (verbatim)
- ⚠ CLUSTER REVIEW 灭度 (id=66756): Second gloss is an explanatory paraphrase of nirvana; kept with it rather than as its own sense.
- ⚠ CLUSTER REVIEW 灭绝 (id=66764): 'to lose (something abstract) completely' (灭绝人性) could arguably merge with 'to die out'; split because the translation differs.
- ⚠ CLUSTER REVIEW 无量寿 (id=69516): Source pronunciation is stored as 'wú liàng shoù' (misplaced tone mark); reading given as wu2 liang4 shou4.

## Guardrail evidence
| Check | Result |
|---|---|
| discoverable_without_level | 0 |
| validations-overwrite query (since 02:17Z) | 0 rows |
| batch completeness (POS/longDef/examples/freq/breakdown/difficulty) | 0 incomplete |
| breakdown-sense orphans, corpus-wide | 0 (0 at the start too) |

## Content samples
- **胶囊** long definition: "A small shell made of gelatin that holds a dose of medicine and is swallowed whole. It also names other small sealed shells, like a space capsule."
- **画虎类犬** long definition: "To aim too high, copy something great badly and end up with a poor result that looks silly. / The picture is of someone who tries to draw a tiger but ends up with something like a dog."
- **灭绝** clusters: to become extinct / to exterminate / to lose completely. The last has the definition "To lose a human quality such as kindness or conscience completely…"
- **灭火** example sentence: 消防员只用了十分钟就灭火成功了。 — "The firefighters managed to put out the fire in just ten minutes."
- **Breakdown notes:**
  - 灭度: "“Extinguish cross”: desire blown out like a flame, crossing over to the far shore of nirvana."
  - 皮塔饼: "Pí tǎ chosen for sound, to spell out “pita”; 饼 adds “flat cake” to say what it is."

## Uncertain / for human review
- **无量寿:** the stored pronunciation `wú liàng shoù` has a misplaced tone mark. It should read `wú liàng shòu`. This was not changed, because there is no pipeline path for it.
- **灭度:** the 度 sense tag "to spend (time)" is an imperfect fit. The Buddhist sense 度 = 渡 "cross over" has no cluster on 度.
- **Proper names and loans:** 王充 is a proper name, and 皮塔饼 and 罗威纳犬 are phonetic loans. Their breakdown sense tags are nominal.
- **Self-review:** the elaboration validator answers were authored by the same session that wrote the drafts. That is inherent to oracle mode.
