# Oracle run 20261204T181710Z — shard 1/4 (zh, worker role NEW)

**Backup:** `server/backups/det-20261204T181710Z-20261204T181710Z-shard1-4.sql.gz`
**Outcome:** converged (the planner re-run over the batch found 0 prompts across 0 scripts). **25 promoted**, 0 not ready.

## Promoted (25)
成熟, 所致, 招致, 推陈布新, 支使, 新大陆, 查验, 核试验, 格物致知, 格致, 条陈, 标致, 树熟, 杀熟, 民意测验, 水陆两用, 沙那, 注射器, 注意, 注目, 注重, 无怪, 熟人, 熟地, 熟思

## Scripts run
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score: Updated 25
- cluster-definitions: Updated 25
- long-definitions (v16): Updated 25. Earlier, one headline was over 20 characters and three long definitions were over 200 characters; all four were rewritten.
- longdef-citations: 0 prompts; apply stamped the batch
- example-sentences: generation → review → repair → seg-audit → tagger chain for sentences 1–3, Updated 25
- classifier: 7 got classifiers, 18 got none (新大陆 块; 核试验 次; 条陈 份/条; 民意测验 次/项; 注射器 支/个; 熟人 个/位; 熟地 块/片)
- breakdown-senses: Updated 25 (no character omitted)
- breakdown-elaboration: drafter → validator → repair; Repaired 2, Failed 0
- superposition-groups: 0 prompts, apply stamped 25/25

## Review flags
- **CLUSTER REVIEW 标致:** the "pretty" sense may be read biāo zhi (neutral tone) in speech, as opposed to the biāo zhì of Peugeot.
- **熟地** got the short gloss "rehmannia root" (the Chinese-medicine sense, beside "cultivated land").
- **Missing 注 cluster:** the single character 注 has no "to pour / to concentrate (attention)" cluster. Its only senses are annotate / annotation / register. So 注意, 注目, 注重 and 注射器 point at the closest label, "to put on record; to register". Each is flagged ⚠ BREAKDOWN SENSE REVIEW. Re-clustering 注 (and then running `--reconcile`) would fix all four. The same gap showed up in earlier rounds (密切注视, 心神专注, 下注, 不注意).
- **Other BREAKDOWN SENSE REVIEW:**
  - 支 in 支使 means "send off"
  - 致 in 格物致知 and 格致 means "attain"
  - 标 in 标致 means "looks"
  - 杀 in 杀熟 is slang for "fleece"
  - 沙那 is a transliteration
  - 熟 in 熟地 means "steamed" and in 熟思 means "thoroughly"
- **Elaboration:** the validator rejected 成熟 ("Become ripe") and 树熟 ("Tree ripe") as restates_definition. Both were repaired to no note.
- **Sentence repair:** 树熟 sentence 2 was repaired to 超市里卖的芒果是【树熟】的吗？ and the repair was accepted.

## Segmentation fixes made in seg-audit
| Mis-split | Fixed to |
|---|---|
| 才能 (in 只有…才能 / 经过查验才能 / 格物致知，才能) | 才 + 能 (×3) |
| 多事 | split (成熟 s1) |
| 家老 | 这家 + 老店 boundary (推陈布新 s1) |
| 里加 | split (熟地 s1) |
| 要不 | split (推陈布新 s2) |
| 我去 | split (支使 s2) |
| 多年 | split (熟地 s2) |

才能 is a recurring segmenter defect: it greedily takes the noun "talent" inside the 只有…才能 construction.

## §5 verification
- All 25 rows have non-null partsOfSpeech, longDefinition, exampleSentences, definitionClusters, frequencyScore and difficulty.
- No validator-approved or validator-flagged fields were touched: 0 validations rows created since the round started.
- discoverable_without_level = 0 (corpus-wide).
- rows_with_orphaned_sense = 0 (corpus-wide).
- No §3c drops.
- Usage at round end: weekly_all 39% (resets 2026-12-07).

All answers in this round were authored and reviewed by the same oracle.
