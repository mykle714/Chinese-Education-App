# Oracle run 20261204T081710Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T081712Z-20261204T081710Z-shard1-4-new.sql.gz`
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 将才, 天宫, 天桥立, 如影随形, 子宫托, 定编, 宫人, 宫女, 实施, 小桥, 小汤山, 小燕尾, 尾随, 平安神宫, 平桥区, 形影相随, 恩施县, 推及, 提及, 收编, 施主, 施事者, 施恩, 施放, 施教
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
numbered-pinyin · dictionary-breakdown · process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations · example-sentences · breakdown-senses · breakdown-elaboration · superposition-groups · classifier

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| `validations` rows created during the round | 0 |
| Sense-orphan drift on the batch | none (planner 0 pending) |

## Notes and flags
- **Cluster review:** 小桥 is missing the literal "small bridge" sense. 收编's "to weave in" is unclear. 天宫 splits Tiangong (the space station) from the heavenly palace. 如影随形 is split into two senses.
- **Content:** 定编's gloss is thin ("fixed allocation"). 施主 carries "donor (semiconductor)". 施教's gloss is just "teaching". 恩施县 is a former county (a city since 1981); its pinyin was fixed to en1 shi1 xian4.
- **Long definitions:** the reviewer rejected 提及 and 恩施县, and the adjudicator chose the corrected versions. 小桥 was shortened.
- **Segmentation audit:** in 这个部门的定编只有十个人, 个人 was re-segmented.
- **Breakdown elaboration:** null for 宫人, 宫女, 平桥区, 恩施县, 提及 and 施教. The validator rejected 实施, 尾随 and 施事者 for restating the definition, and they are null after the retry.
- **Classifiers:** 天宫 座 · 子宫托 个 · 宫人/宫女 名, 位 · 小燕尾 只 · 施主 位 · 施事者 个. The other 17 have none.
- **Answer-format slips (fixed before apply):** the tagger rejected tense `present_perfect` and pos `auxiliary`. The breakdown-senses answers were reshaped to the `{assignments, reviewNotes}` object.
- **§3c drops:** none.
- **Usage at end:** weekly_all 28% (resets 2026-12-07T01:00Z); no five-hour window was reported.
