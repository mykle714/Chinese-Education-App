# Oracle run 20261204T131709Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T131711Z-20261204T131709Z-shard1-4-new.sql.gz`. It was taken before any write. By the end of the round it had already been rotated out by shard 3's `det-20261204T134712Z-shard3-new.sql.gz`, because `backup-det.sh` keeps `DET_BACKUP_KEEP=1`.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 协约国, 协调人, 协议书, 参差, 参战, 参数, 参照, 参考, 参股, 参赛, 参院, 受控, 口齿不清, 地面控制, 外协, 外显子, 小跑, 承, 承受, 承平, 承德县, 承接, 承蒙关照, 承诺, 承运
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · hsk-level · word-forms · frequency-score · cluster-definitions · long-definitions · longdef-citations (0 prompts, apply-stamped) · classifier · example-sentences · breakdown-senses · breakdown-elaboration · superposition-groups (0 prompts, apply-stamped; 24/24 word rows complete)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 (承 has no `breakdown`, which is correct: the step is multi-char only) |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Corpus-wide rows with an orphaned breakdown sense | 0 |
| Example sentences with an empty `partOfSpeechDict` / `senseDict` | 0 (after the repair below) |

## Incident: segment-tagger prompts answered with `[]` (repaired in-round)
- This worker's segmentation-audit auto-answer helper (`server/logs/segauto.shard-1-4.py`) matched the segment-tagger prompts as well, because both start with `Chinese:`. It answered all 70 tagger prompts with `[]`.
- `chinese/lib/segmentTagger.js` fails soft on a non-object answer. So 23 rows were written with **empty** per-segment POS and sense metadata, and nothing errored.
- **Repair:**
  - The helper now also requires `Segmentation produced:`.
  - All 70 tagger prompts were answered properly.
  - The step was re-applied with `--all-discoverable`. The sentences are cached, so the generator and reviewer prompts hashed the same, and only the tags changed.
  - A check found 0 sentences with empty dicts across the batch.
- **Lesson:** any auto-answerer must match on the prompt's unique marker, not on a shared prefix. An empty tagger answer is never rejected, so this failure is silent.

## Notes and flags
- **Content to review:**
  - **CLUSTER REVIEW:**
    - 参差: "snaggletooth" is a noun gloss on an adjective.
    - 口齿不清: "to lisp" is narrower than the general sense.
    - 承接: the "accept a job" and "carry on from" senses could be merged.
    - 外协 carries the slang sense "people who judge by looks" (from 外貌协会).
    - 承: the pos of "owing to" (preposition) is uncertain. The surname sense was rescored 3 → 1.
    - 承运: the gloss for the mandate-of-Heaven sense.
  - **Word-forms:** 承蒙关照's word forms are awkward.
  - **Long definitions:** the opus retry won the adjudication for 参差, 参院, 外协 and 承德县. The first 承德县 draft placed the imperial summer resort in the county.
  - **Breakdown gloss bug:** 参 shows **"ginseng"** (the shēn reading) in every 参X word: 参差, 参战, 参数, 参照, 参考, 参股, 参赛 and 参院. Breakdown-senses was never offered 参 as a character to disambiguate, so 参's clusters seem to lack a cān "to take part / to refer" sense, or the pointer is missing. The elaboration notes used the correct sense silently. Fixing this needs a 参 re-cluster plus `backfill-breakdown-senses --reconcile`.
  - **Breakdown senses with no good label:** 关 and 照 in 承蒙关照 (关照 "look after"), 承 in 承德县 (place name), 子 in 外显子 ("noun suffix" for "-on") and 差 in 参差 (cī "uneven"). All were noted in reviewNotes.
- **Example sentences (25 updated):**
  - **Reviewer rejections:**
    - 承's sentences 0–2 used bound forms or compounds (承办 and similar).
    - 承受's "inherit a house" sentence.
    - 承's "第二段承上一段的意思" (unnatural, and should be 承上启下).
  - **Repairs:** 承着 (bear), 承您吉言 (receive a favor) and 承父业 (continue).
  - **Segmentation audit splits:** 那是 and 得很 (承平), 年来 (承蒙关照), 得很 (协调人).
  - **Segmentation not flagged by the audit but looks wrong:** 仔 / 细看 (仔细看), 他用 (他用自己), 内含 / 子 (内含子), 吉 / 言 (承您吉言) and 父 / 业 (承父业).
- **Breakdown elaboration:** 8 notes (7 images, 1 origin: 承德县 "receive virtue", the 1733 Qing naming). The other 16 are null, and the validator accepted all 8.
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 协议书 | 份 |
  | 协调人 | 位, 名 |
  | 参数 | 个, 组 |
  | 外显子 | 个 |
  | all others | none |
- **§3c drops:** none.
- **Usage at end:** weekly_all 34% (resets 2026-12-07).
- **Oracle disclosure:** every answer, validator verdict included, was authored by the same model that wrote the drafts.
