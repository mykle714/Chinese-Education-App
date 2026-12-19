# Oracle run 20261214T024709Z — shard 1/2 (role NEW, zh only)

One unattended cron round. It ended at **§6c case 1 (the batch converged)**. The planner re-run over the batch printed
`2 prompt(s) total across 1 script(s)`: `backfill-breakdown-senses --words=扣扣,霍霍`.
That residue is the known permanent stall described in memory `oracle-breakdown-senses-unclustered`: the components 扣 and 霍 have no clusters, so the step can never stamp these rows. Every other word converged.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 02:47Z → end of round | 2% → 2% | (not reported by the endpoint) | 1 | none |

The weekly reading stayed flat. That is expected on Ultra: about 0% per 25-word round, per the §6b note. Every answer came from this session through the oracle export/apply files, with absolute `BACKFILL_ORACLE_*` paths. No guardrail tripped.

## Backup
`server/backups/det-20261214T024711Z-20261214T024709Z-shard1-new.sql.gz`

Restore: `gunzip -c <path> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (23 of 25)
| id | word | pronunciation | level |
|---|---|---|---|
| 67809 | 泽库县 | zé kù xiàn | 6 |
| 67813 | 泽当 | zé dāng | 6 |
| 68485 | 灰心丧气 | huī xīn sàng qì | 5 |
| 71249 | 特朗普 | tè lǎng pǔ | 5 |
| 75861 | 白朗县 | bái lǎng xiàn | 6 |
| 75945 | 白眉鸭 | bái méi yā | 6 |
| 78309 | 短期融资 | duǎn qī róng zī | 6 |
| 79289 | 磁链 | cí liàn | 6 |
| 79409 | 磨豆腐 | mò doù fu ⚠ | 6 |
| 79605 | 社会融资 | shè huì róng zī | 6 |
| 82169 | 第一岛链 | dì yī dǎo liàn | 6 |
| 83767 | 红堡 | hóng bǎo | 6 |
| 83819 | 红梅花雀 | hóng méi huā què | 6 |
| 83823 | 红楼梦 | hóng lóu mèng | 5 |
| 83979 | 红头潜鸭 | hóng tóu qián yā | 6 |
| 87107 | 美梦成真 | měi mèng chéng zhēn | 5 |
| 87801 | 老抽 | lǎo chōu | 4 |
| 88553 | 闻风丧胆 | wén fēng sàng dǎn | 6 |
| 88865 | 听骨链 | tīng gǔ liàn | 6 |
| 89919 | 腐 | fǔ | 5 |
| 89921 | 腐刑 | fǔ xíng | 6 |
| 89923 | 腐国 | fǔ guó | 6 |
| 89925 | 腐女 | fǔ nǚ | 5 |

**Not promoted:** 扣扣 (44655) and 霍霍 (116221). Both are blocked on `backfill-breakdown-senses` by the all-unclustered stall. Their other steps are done.

**Corpus counters after the round (zh):** 48,475 of 114,701 rows are discoverable. This is a moving subset while the backfill runs.

## Per script
- **process-definitions-array:** converged after several critic and short-gloss links, ending with 0 exported.
  - New short glosses: 闻风丧胆 "terror-stricken", 磁链 "magnet link". 腐 kept ["rotten","decay"].
- **long-definitions:**
  - Earlier answers were overwritten by a re-export. They were re-appended in order.
  - 特朗普: the first answer was rejected for using the English surname. The retry passed.
  - 霍霍: a 207-character draft was shortened.
  - One adjudicator was answered in the wrong format. It was re-answered as `{"winner":…}`.
- **example-sentences:**
  - Segment audit 3 flagged 老抽 "完了" and 听骨链 "小的". Both were fixed.
  - 腐 got a new sentence.
- **classifier:** 23 prompts.
  - 11 words have classifiers: 白眉鸭 只, 短期融资 笔, 磁链 个/条, 红堡 座, 红梅花雀 只, 红楼梦 部/本, 红头潜鸭 只, 老抽 瓶, 听骨链 条, 腐刑 种, 腐女 个/名.
  - 12 words have none.
- **breakdown-senses:** 21 prompts. Updated 21. Skipped 2 (扣扣 and 霍霍, the stall).
- **breakdown-elaboration:** 22 rows.
  - 14 elaborated, and the validator accepted all of them.
  - 8 got no note: 短期融资, 磁链, 社会融资, 第一岛链, 红堡, 美梦成真, 听骨链, 腐刑. 腐刑 was left without a note on purpose, because its etymology is disputed.
- **superposition-groups:** 0 prompts. Apply reported "22 of 22 word rows complete".
- **Glosses:** answers longer than 20 characters were shortened before apply.

## SENSE RENAMED
- 扣扣 → "QQ (messenger app)"
- 霍霍 → "sound of whetting a knife"
- 腐 → "rotten, decayed"

## Cluster review flags
- ⚠ SHORT GLOSS REVIEW 磁链: the gloss was earlier "flux linkage" and is now "magnet link".
- ⚠ CLUSTER REVIEW 磁链: "Two unrelated technical senses; ordered computing first as the one a modern learner is likelier to meet."
- ⚠ CLUSTER REVIEW 社会融资: "社会融资 is also used for 'aggregate financing to the real economy' (社会融资规模); source glosses only give 'private financing'."
- ⚠ CLUSTER REVIEW 腐: "'decay' is a noun/verb gloss but standalone 腐 is adjectival in modern usage (verb sense is literary, e.g. 流水不腐); kept in one cluster tagged adjective."
- ⚠ CLUSTER REVIEW 腐国: "Internet slang with a mildly mocking tone; treat as informal register."

## Content sample
**Long definitions (opening lines):**
- 闻风丧胆: "Describes the state of being so scared of someone that the mere mention of them is frightening…"
- 老抽: "A thick, dark soy sauce that is less salty and a little sweet. Cooks use it mainly to give dishes a rich brown…"
- 腐女: "A woman who enjoys stories about romance between men, such as boys' love comics, novels and fan fiction…"

**Breakdown elaborations:**
- 闻风丧胆: "“Hear wind, lose gall”: the gall bladder was the seat of courage, so mere rumors of the enemy drain it."
- 磨豆腐: "“Grind tofu”: turning a millstone to make tofu is slow and endless, like someone grumbling on and on."
- 腐国: "“Rotten country”: “rotten” is fan slang for gay romance, pinned on Britain as a joke."

**Example sentences:**
- 这支军队很厉害，敌人听了都闻风丧胆。 This army was formidable, and the enemy was terror-stricken just hearing of it.
- 这根木头在水里泡得太久，已经腐了。 This log soaked in the water too long, and it has already rotted.

## Uncertain — for a human to check
- **磨豆腐 pronunciation:** stored as "mò doù fu". The tone mark sits on the wrong vowel; it should be "dòu". numberedPinyin `mo4 dou4 fu` is correct. This was not fixed, because no oracle step owns the column.
- **Segmentation:** 西藏, 日喀则 and 拉萨 were segmented character by character (西/藏 and so on) in the place-name prompts. Words that cite them may need a segment check.
- **腐刑:** the elaboration was left empty because the etymology is disputed.
- **社会融资:** the "aggregate financing" sense is missing from the source data.

## Guardrail evidence
- Validations-moved query: 0 rows.
- `discoverable_without_level`: 0.
- Orphan-drift count: 0, so the round created no drift.
- Completeness: all 23 promoted rows have non-null POS, longDefinition, exampleSentences and frequencyScore. 22 have a breakdown. The one without is 腐, a single character, so breakdown does not apply to it.
- A1.5 pronunciation check: passed.

## Content-policy drops
None. 腐刑, 腐女 and 腐国 were authored with neutral, clinical or register-labelled treatment.
