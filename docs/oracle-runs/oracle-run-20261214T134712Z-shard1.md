# Oracle run 2026-12-14T13:47:12Z — shard 1/2, role NEW, zh only

## Session budget
| Window | Reading before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-14 13:47Z → 14:20Z | weekly_all 9% → 9% (8.5 precise); the five-hour window is not reported on this plan | 1 | none |

- **What ended the run:** §6c case 1. The batch converged: the planner re-run over the batch found only the known stall residue, 3 prompts across 1 script (breakdown-senses for 扣扣/融融/霍霍).
- **Flat weekly reading:** benign. The integer percentage hides about 0.3 points at Ultra's burn rate, and every prompt was exported to and answered from the shard-1-2 oracle files.

## Backup
- Dump: `server/backups/det-20261214T134712Z-shard1-new.sql.gz`
- Restore: `gunzip -c <path> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Level |
|---|---|---|
| 手迹 | 44137 | 5 |
| 批件 | 44783 | 6 |
| 批价 | 44785 | 6 |
| 批准 | 44787 | 4 |
| 批卷 | 44791 | 5 |
| 批文 | 44797 | 6 |
| 批发 | 44799 | 5 |
| 批发商 | 44801 | 5 |
| 批示 | 44803 | 6 |
| 批萨 | 44805 | 4 |
| 批号 | 44807 | 5 |
| 批注 | 44809 | 6 |
| 批评家 | 44811 | 5 |
| 批语 | 44813 | 6 |
| 批办 | 44817 | 6 |
| 批量 | 44819 | 5 |
| 批头 | 44823 | 6 |
| 批斗大会 | 44827 | 6 |
| 拉丁方块 | 45623 | 6 |
| 拖延 | 45991 | 5 |
| 拖延时间 | 45993 | 5 |
| 招摇 | 46121 | 6 |

- **Not ready:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). Blocker: `backfill-breakdown-senses`. Their component characters have no clusters, which is the known all-unclustered stall.
- **Corpus after the round:** 48,766 of 114,701 zh rows are discoverable.

## Per script
| Script | Result |
|---|---|
| dictionary-breakdown | 22 |
| parts-of-speech | 25 |
| icons | 3 passes, all linked |
| word-forms | 22 |
| hsk | 22 |
| frequency-score | 22 |
| cluster-definitions | 25 |
| long-definitions | 25; all 23 reviewer prompts accepted |
| longdef-citations | 0 prompts, apply run |
| example-sentences | Updated 22, Failed 0; 5 segment exceptions out of 66 audited sentences |
| classifier | Updated 22: 13 got a classifier, 9 got [] |
| breakdown-senses | 22 updated; 3 skipped (the stall) |
| breakdown-elaboration | See below |
| superposition-groups | 0 prompts; all 33 characters already current; apply run |

**Breakdown-elaboration in detail:**
- 22 drafts in total: 4 null at the draft stage, 18 sent to the validator.
- The validator accepted 13 and rejected 5:
  - 批卷, 批注, 批语 and 拖延时间 were rejected for `restates_definition`; each was repaired to null.
  - 拉丁方块 was rejected for `wrong_kind`; it was repaired to an image note and the repair was accepted.
- No validator rejections in any other step, and no validator flags left on a written row.

## A1.5 pronunciation
- 批斗大会 is stored as "pī doù dà huì", with the tone mark on the wrong letter (it should be "dòu"). I left it as is; it belongs to the same tone-mark misplacement pattern already noted.

## Cluster review flags
- ⚠ CLUSTER REVIEW 批发 (id=44799): 'distribution' kept with wholesale (trade distribution), not general distribution.
- ⚠ CLUSTER REVIEW 批注 (id=44809): 'criticism' here likely means critical commentary on a text; could merge with annotation.
- ⚠ CLUSTER REVIEW 招摇 (id=46121): 'to rock back and forth' is the literal/literary sense; split for register.
- ⚠ SHORT GLOSS REVIEW 招摇 (id=46121) [to sway back and forth]: "to rock back and forth" → "to sway" (prepended)
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept together (其乐融融 = happy and harmonious); could be split.
- SENSE RENAMED 霍霍: "sound of whetting a knife" → "whetting sound"
- BREAKDOWN SENSE REVIEW, characters tagged with unusual senses:
  - Phonetic: 批萨, 批头 (also technical), and 拉 and 丁 in 拉丁方块
  - Batch: 批价
  - Other review lines: 批卷, 批注, 批语
  - 间 tagged "between / among" in 拖延时间
  - 招 tagged "to beckon" in 招摇

## Guardrail evidence
| Check | Result |
|---|---|
| Validated-field overwrite query | 0 rows |
| `discoverable_without_level` | 0 |
| Orphaned breakdown senses | 0 (no rise) |
| Promoted rows with a null required column | 0 |

## Sample content
**Long definitions**
- **手迹:** "Writing or painting done by a person's own hand, not a printed copy. It is often used for letters or works left by famous people, which are kept and valued."
- **批斗大会:** "A public meeting where a person was accused, shamed and often beaten by a crowd for political faults. These were common during the Cultural Revolution."
- **拉丁方块:** "A square grid filled with symbols so that each symbol shows up only once in every row and every column. Sudoku is a well known puzzle built on this idea."

**Example sentences**
- **招摇:** 他开着新车在街上招摇。 / 风一吹，旗子在空中招摇。 / 她穿得太招摇了，大家都在看她。
- **批价:** 吃完饭，他叫服务员过来批价。

**Breakdown notes**
- **批发:** “Batch send out”: goods shipped out in whole lots rather than one at a time.
- **批萨 (sound):** Chosen for sound, to spell out “pizza”.
- **拉丁方块:** “Latin square block”: the first two characters spell out “Latin” by sound; the last two picture the grid of square cells.

**Seg-audit exceptions:** 上去, 上都, 售价, 一点, and 天生 (from 哪天生产).

## Uncertain or worth a human check
- The breakdown gloss shown for 批 is "to ascertain" in 批准/批示/批文 and others. The true in-word sense is "to comment on / act on (a document)".
- 招摇's note uses a flag-swaying image. A validator accepted it, but it borders on invented imagery.
- 批价 has two senses: wholesale price, and settling a bill. Its example sentences cover the bill sense.

## Content-policy drops
None.
