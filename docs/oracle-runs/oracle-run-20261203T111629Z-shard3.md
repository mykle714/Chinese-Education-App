# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T10:47Z → ~11:16Z | weekly_all ~3.1% → 4.1%; five_hour not reported | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup — ⚠ pre-image no longer exists
This round's dump was `server/backups/det-20261203T104708Z-shard-3-4-new.sql.gz`. **It has been deleted.** `backup-det.sh` keeps only the newest dump (`DET_BACKUP_KEEP=1`) across **all** workers. Shard 0's refresh dump at 11:02Z (`det-20261203T110213Z-shard0-refresh.sql.gz`) rotated it out mid-round.

The surviving dump already contains part of this round's writes, so it is **not** a pre-image of this batch.

All 25 rows were `discoverable = FALSE`, never-enriched rows before this round. Rolling the round back would therefore mean un-promoting them, not restoring older content.

The retention rule's ⚠ comment predicts exactly this failure with parallel workers. One fix is a per-shard `DET_BACKUP_KEEP` or rotating per label. Restore command for whichever dump exists: `gunzip -c <dump> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | level | classifier |
|---|---|---|---|
| 44371 | 打招呼 | 3 | [] |
| 44399 | 打早 | 6 | [] |
| 45779 | 拉顿 | 6 | [] |
| 46099 | 招呼站 | 6 | [] |
| 47223 | 排水孔 | 6 | [] ⚠ |
| 49651 | 支气管炎 | 6 | [] |
| 49799 | 收录 | 5 | [] |
| 50903 | 文化圈 | 6 | [] |
| 52299 | 早前 | 5 | [] |
| 52303 | 早在 | 5 | [] |
| 52307 | 早婚 | 5 | [] |
| 52319 | 早日 | 5 | [] |
| 52323 | 早春 | 5 | [] |
| 52335 | 早产 | 5 | [] |
| 52339 | 早知道 | 4 | [] |
| 52531 | 明实录 | 6 | [] ⚠ |
| 52555 | 明早 | 4 | [] |
| 52699 | 易读 | 5 | [] |
| 56995 | 核销 | 6 | [] |
| 61131 | 毛孔 | 5 | [] ⚠ |
| 61527 | 气管炎 | 6 | [] |
| 64963 | 海顿 | 6 | [] |
| 65075 | 消炎药 | 5 | [] ⚠ |
| 65859 | 清早 | 5 | [] |
| 68627 | 炎性反应 | 6 | [] |

⚠ = the classifier is wrong; see "Uncertain / for human review".

Corpus counter after promotion: **34,048** zh rows are discoverable. This count includes the work of all workers. `discoverable = TRUE` is a moving subset.

## Per script
| Script | Result |
|---|---|
| pre-pass scripts (pinyin, breakdown, definitions array, POS, word-forms, hsk-level, frequency-score) | All batch rows updated. |
| cluster-definitions | CLUSTER REVIEW flags: 明早 keeps "tomorrow" alongside "tomorrow morning". 气管炎's henpecked sense is a pun, and tagging it as an adjective was a judgment call. 打早 is dialectal, and "as soon as possible" was split into its own cluster. No SENSE SPLIT or SENSE RENAMED lines. |
| long-definitions | The validator rejected the first drafts for 打招呼, 明早 and 早前; each was replaced by an accepted retry. The 文化圈 draft was shortened. The chooser picked opus 3 times. |
| longdef-citations | 0 prompts. The apply run was done to stamp the rows, and the planner confirmed they are stamped. |
| example-sentences | 25/25 words, 3 sentences each. The segmentation audit flagged 9 segments, and each was re-segmented: 韩/国都 → 韩国/都, 书写/得很 → 书/写得/很, 得很 → 咳/得/很, 要有/花会 → 要/有 and 花/会, 别的 → 特别/的, 我去 → 我/去, 口红 → 伤口/红肿, 连招 → 连/招呼, 才能 → 才/能. 炎性反应 had one sentence go through the Opus repair path; the repair was accepted. The tagger omitted `sense` where no candidate fit (得了 in 他得了气管炎). |
| classifier | 25 rows updated, all with an empty array. **This is an authoring defect** (see below). |
| breakdown-senses | 25 updated, 0 failed. Every component was assigned. |
| breakdown-elaboration | 10 notes written, 15 null; all 10 were accepted by the validator. Sound notes: 拉顿, 海顿. Image notes: 打招呼, 招呼站, 支气管炎, 毛孔, 气管炎, 消炎药, 清早, 炎性反应. |
| superposition-groups | 41 characters, all already current. 0 prompts. The apply run was done to stamp the rows. |

## Sample content
- **打招呼** long-def: "Saying hello, waving or nodding to someone you know when you see them. It covers any small sign that you noticed the person."
- **消炎药** long-def: "Medicine that brings down swelling, redness and pain. In everyday talk it is often used loosely for antibiotics…"
- **招呼站** example sentence: "When waiting at a request stop, wave when you see the bus coming."
- **毛孔** elaboration: "“Hair hole”: the tiny openings in the skin that hairs grow out of."
- **炎性反应** example sentence (Opus repair): 运动以后肌肉疼，也是一种炎性反应吗？ ("Are sore muscles after exercise also a kind of inflammatory response?")

## Guardrail evidence
- No approved or flagged validation row was touched: the `reviewed_touched` query since run start (10:47Z) returned **0 rows**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown, corpus-wide) = **0**.
- All 25 batch rows have non-null POS, long definition, example sentences, frequency score, breakdown, classifier and difficulty.

## Uncertain / for human review
- **⚠ Classifier answers were mis-mapped, so every row got `[]`.** The awk field extraction that matched answers to prompts read the literal "Word:" label instead of the headword, so every answer defaulted to an empty array. These four rows should have a classifier:

  | Word | Correct classifier |
  |---|---|
  | 排水孔 | ["个"] |
  | 明实录 | ["部"] |
  | 消炎药 | ["种","片"] |
  | 毛孔 | ["个"] |

  These rows cannot be re-run inside the pipeline:
  - `backfill-classifier.js` has no `--force` flag.
  - Its done-gate is `classifier IS NULL`, and `--stale` only picks up rows stamped below v2.
  - Hand UPDATEs are forbidden.

  A future fix needs either a `--force` flag on the script or a sanctioned reset to NULL followed by a re-run with `--words=排水孔,明实录,消炎药,毛孔`.
- **Breakdown-sense picks that are only the closest candidate:**
  - 拉 in 拉顿 and 海 in 海顿 are transliterations; the picks were "to pull / drag" and "sea / ocean".
  - 化 in 文化圈 was given the suffix sense.
  - 道 in 早知道 is a bound syllable; the pick was "to say / to express".
  - 清 in 清早 was given "clear / clean".
  - 反 in 炎性反应 was given "to turn over / turn back".
- **炎 is glossed "flame"** in 支气管炎, 气管炎, 消炎药 and 炎性反应, with no inflammation sense. The elaboration notes bridge the gap: fire stands for inflammation.

## Content-policy drops
None.
