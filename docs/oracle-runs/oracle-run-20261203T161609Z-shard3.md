# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T15:47Z → ~16:16Z | not re-read this round (launch gate passed) | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T154719Z-shard3-new.sql.gz`. **It has been deleted.** Shard 0's 16:02Z dump (`det-20261203T160212Z-shard0-refresh.sql.gz`) rotated it out, because `DET_BACKUP_KEEP=1` is shared across all workers. This is the sixth round in a row with this defect. All 25 rows were never-enriched, `discoverable = FALSE` rows before the round, so a rollback means un-promoting them.

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 1063 | 七七八八 | 6 | n/a (not a noun) |
| 1067 | 七分之一 | 3 | n/a |
| 1071 | 七十年代 | 4 | [] |
| 1099 | 七方 | 6 | [] |
| 1103 | 七星区 | 6 | [] |
| 1111 | 七河州 | 6 | [] |
| 1119 | 七美乡 | 6 | [] |
| 1139 | 七龙珠 | 5 | ["部","本"] |
| 1159 | 三七 | 6 | ["株","根"] |
| 1175 | 三九天 | 6 | [] |
| 2387 | 不定冠词 | 6 | ["个"] |
| 2895 | 不送 | 5 | n/a |
| 3487 | 中山公园 | 6 | ["座","个"] |
| 4235 | 九九归一 | 6 | n/a |
| 96155 | 蛋卷 | 4 | ["根","个"] |
| 99923 | 试卷 | 4 | ["张","份"] |
| 103607 | 超群绝伦 | 6 | n/a |
| 104731 | 车检 | 6 | [] |
| 104783 | 车险 | 5 | ["份","种"] |
| 112439 | 开宗明义 | 6 | n/a |
| 113315 | 阿克伦 | 6 | [] |
| 114011 | 阴险 | 5 | n/a |
| 114515 | 险恶 | 6 | n/a |
| 114519 | 险种 | 6 | ["个","种"] |
| 123811 | 龙卷风 | 5 | ["场","股"] |

Corpus counter after promotion: **34,548** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, POS, word-forms, hsk-level, frequency-score) | All applicable batch rows updated. |
| process-definitions-array | All updated. One SHORT GLOSS REVIEW: 九九归一 → "abacus rule 9÷9=1". |
| cluster-definitions | All updated, with no SENSE SPLIT or RENAMED lines. Six CLUSTER REVIEW flags (see below). |
| long-definitions + longdef-citations | All updated. Two drafts were trimmed to fit the 200-character cap. longdef-citations had 0 prompts and was applied to stamp. |
| example-sentences | 25/25 updated. Segment exceptions: 8 tokens stored on 7 of 75 audited sentences (有人, 个人 ×2, 小的, 上来, 得了, 家的, 拾得). |
| classifier | 25 updated: 9 got a classifier and the rest got []. 不定冠词 → 个 is a judgment call. |
| breakdown-senses | 23 updated, 0 failed. Every character was assigned; review notes are listed below. |
| breakdown-elaboration | 19 notes and 6 null (七十年代, 七方, 三七, 蛋卷, 车检, 险恶). The validator accepted all 19 notes, with 0 repairs. 三七 is null because its origin ("three branches, seven leaves" vs "3–7 years to harvest") is disputed. |
| superposition-groups | 1 prompt (冠: 冖 / 二 / 儿 / 寸 tiles), updated. 25/25 word rows are complete. |

## Sample content
- **九九归一**: "“Nine nine returns to one”: from abacus division, where nine divided by nine comes back to one; so, in the end."
- **七河州**: "“Seven river region”: a translation of Russian Semirechye, “seven rivers”, for the rivers feeding Lake Balkhash."
- **开宗明义**: "“Open the theme, make clear the meaning”: title of the Classic of Filial Piety's first chapter, which states its thesis at once."

## Guardrail evidence
- `reviewed_touched` since run start (15:47:19Z) = **0**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- All 25 rows are discoverable and have non-null POS, long definition, example sentences, frequency score, breakdown and difficulty.
- No content-policy drops.

## Uncertain / for human review
- **CLUSTER REVIEW flags:**
  - 不送: the POS is debatable.
  - 阿克伦: the reading is missing a tone (a1).
  - 九九归一: the abacus sense is split from the idiom sense.
  - 险恶: the split could be merged.
  - 龙卷风: the glosses are loose (cyclone/hurricane).
  - 七七八八: the source gloss has a typo, "bits and piece".
- **Breakdown sense placeholders:**
  - 伦 in 超群绝伦 and 阿克伦: no candidate sense means "peers", and none is a transliteration sense, so it was tagged "order / coherence".
  - 克 in 阿克伦: phonetic only.
  - 分 in 七分之一: tagged "fraction / one tenth".
- **七美乡 note:** it tells the seven-women legend, framed as a legend. Check it if folk-etymology rules should exclude even framed legends.
