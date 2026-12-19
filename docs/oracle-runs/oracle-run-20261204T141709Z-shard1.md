# Oracle run 20261204T141709Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T141717Z-20261204T141709Z-shard1-4-new.sql.gz`, taken before any write.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 承销, 承销品, 承销货物, 控制室, 控方, 控股, 支承销, 政协, 数控, 时显时隐, 李显龙, 氧化物, 氧合器, 海协会, 火控, 相承, 程控, 网际协定, 自动控制, 自控, 苦参, 落跑, 血氧量, 赛跑, 越野赛跑
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations (0 prompts, apply-stamped) · example-sentences · classifier · breakdown-senses · breakdown-elaboration · superposition-groups (0 prompts, apply-stamped; 25/25 word rows complete)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Corpus-wide rows with an orphaned breakdown sense | 0 |

## Notes and flags
- **Clusters:** 承销 and 自控 are multi-cluster; 1 tiebreak. CLUSTER REVIEW flags on 相承 and 落跑.
- **Answer-format slips (outcome unaffected):**
  - The parts-of-speech adjudicator was answered `{"accept":true}` instead of `{"winner": …}`; the stored POS is correct.
  - 时显时隐's short gloss was over the cap on the first answer and was re-answered.
- **Long definitions:** 政协 was shortened to fit the 200-character cap; a line in 相承 alluding to another sense was removed.
- **Example sentences (25 updated):**
  - 落跑's first sentence was rejected for translation_mismatch; the retry 说好一起去旅行，他却在出发前一天【落跑】了。 was accepted.
  - Segments with no fitting candidate sense were tagged without a sense: 得了 (得了第一), 一家 (由一家大银行控股), 有了.
- **Breakdown senses:** reviewNotes on 时显时隐 (时 → "time; a period", nearest to "at times") and 落跑 (落 → "to fall / drop", nearest label for the slang). 李显龙 is a personal name. 火控 uses 火 = "ammunition, ordnance".
- **Breakdown elaboration:** 10 notes (8 images, 2 origins: 政协 and 海协会 as abbreviations), 15 null. The validator rejected 相承 (the note described inheritance, but the word means "to complement one another"; the repair is null) and 网际协定 (character order; the repair “Inter-net agreement” was accepted).
- **Classifiers:**

  | Word | Classifiers |
  |---|---|
  | 承销品, 承销货物 | 批, 件 |
  | 控制室 | 间, 个 |
  | 支承销 | 个, 根 |
  | 氧化物 | 种 |
  | 氧合器 | 台, 个 |
  | 苦参 | 株, 味 |
  | 赛跑, 越野赛跑 | 场, 次 |
  | all others | none |
- **§3c drops:** none.
- **Usage at end:** weekly_all 35% (resets 2026-12-07).
- **Oracle disclosure:** every answer, validator verdict included, was authored by the same model that wrote the drafts.
