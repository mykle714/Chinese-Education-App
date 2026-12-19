# Oracle run 20261204T034719Z — shard 3/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=3/4`, zh only; no `--discoverable` work (owned by another worker).
- **Window:** ≈03:47Z → 04:17Z 2026-12-04. Budget at end: `weekly_all` 23% (resets 2026-12-07T01:00Z); no five-hour window open. Not parked.
- **Backup:** `server/backups/det-20261204T034719Z-shard3-new.sql.gz`. It was **rotated out again** by shard 0's 04:02Z dump (shared `DET_BACKUP_KEEP=1`). Restored from `/tmp/s34-backup-det-20261204T034719Z.sql.gz` (gzip-verified).

## Words — 24 promoted, 1 not ready

| word | id | level | | word | id | level |
|---|---|---|---|---|---|---|
| 才思 | 44171 | 6 | | 永仁县 | 62011 | 6 |
| 才气过人 | 44175 | 6 | | 永别 | 62015 | 5 |
| 才华 | 44179 | 5 | | 永和县 | 62023 | 6 |
| 才识过人 | 44187 | 6 | | 永城市 | 62031 | 6 |
| 招待员 | 46111 | 5 | | 永安 | 62035 | 6 |
| 接待室 | 47519 | 5 | | 永定河 | 62039 | 6 |
| 教具 | 50343 | 5 | | 永居 | 62043 | 5 |
| 文不对题 | 50883 | 6 | | 永州市 | 62047 | 6 |
| 书题 | 54043 | 6 | | 永年区 | 62051 | 6 |
| 朝核问题 | 54903 | 6 | | 永德 | 62055 | 6 |
| 标题语 | 58699 | 6 | | 永永远远 | 62067 | 5 |
| 款待 | 59619 | 5 | | 永清县 | 62071 | 6 |

**Not ready:** 谈谈 (100667) — `backfill-breakdown-senses` skips it structurally (谈 has no clusters); the skip run captures 0 prompts. Convergence: planner over the batch = 1 script / 谈谈 only, all of it this structural residual.

## Per-script

| script | result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | complete |
| cluster-definitions | complete — 4 `CLUSTER REVIEW` flags: 才气过人, 才识过人, 永安, 谈谈. No `SENSE SPLIT` lines. |
| long-definitions / longdef-citations | 25 / stamped |
| example-sentences | 24 updated (+2 repaired on a later link: 才气过人, 书题) |
| classifier | 19 updated (招待员 位/名/个, 接待室 间/个, 教具 件/套, 标题语 条, others none) |
| breakdown-senses | 23 updated + 1 earlier, 谈谈 skipped |
| breakdown-elaboration | 24 — 17 notes, 7 null. Validator rejected 接待室 (restates_definition), 款待 (sense_correction → repaired), and 6 county/district names (folk_etymology: unverified "auspicious name" claims → null) |
| superposition-groups | 1 char authored (永: dot \| 水 body) |

## Samples
- 才华 elab: “Talent splendor”: ability that shines out, a gift that is plain for others to see.
- 永定河 elab: “Forever settled river”: a flood-prone river renamed in hope it would stay in its banks. (The 1698 Kangxi renaming from 无定河 is real history.)
- 款待 longDef: "To treat guests warmly and generously, such as giving them a good meal…"

## §5 checks
- New rows: no NULL POS / longDef / examples / frequencyScore / clusters; all 24 discoverable.
- `validations` rows created since round start: 0.
- Discoverable rows without level 1–6: 0.
- Orphaned breakdown senses: none in-batch (planner shows no drift). The corpus-wide probe is not run, because `--discoverable` is forbidden for this worker.
- Corpus: 35,743 / 114,701 zh discoverable. This is a moving subset: the backfill is still promoting words.

## Uncertainties / flags for human review
- **Forced breakdown-sense labels** where no candidate fits: 款 (funds; true sense "sincere"), 朝 (court; true sense Korea abbrev.), 题 in 书题/标题语 (topic; true "title"), 招 (beckon), 气/过 in 才气过人.
- 朝核问题 elab names Han characters (朝, 朝鲜). This is arguably unavoidable, but it is against the "no characters" style rule.
- Example-sentence single-char mis-segmentations the audit cannot judge: 福建→福+建 (永安), 河北→河+北 (永清县), 昆明→昆+明 (永仁县), 流经→流+经 (永定河). In the 永州市 sentence, 一家 got a forced sense.
- Segmentation fixes flagged: 都会, 完了, 得很, 不大, 多年, 不觉, 看清, 从来不, 有帮助, 有了.
- No content-policy drops.
