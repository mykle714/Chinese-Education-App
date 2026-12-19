# Oracle run 20261201T202303Z — shard-1-2, NEW role (zh), 齐 batch

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| resets 2026-12-01T22:10Z | session ~50% → 57%; weekly_all 48% → 49% | 1 | none |

The round ended at §6c case 1: the planner re-run over the batch's 25 words (`--shard=1/2`) printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261201T194714Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--new` only; the `--discoverable` scope belongs to the other worker and was not touched.
Batch (25): 隐隐, 集齐, 双规, 难言之隐, 青草茶, 体校, 高校, 高等学校, 黑茶, 齐, 齐一, 齐备, 齐全, 齐名, 齐国, 齐家文化, 齐射, 齐性, 齐放, 齐根, 齐步, 齐民要术, 齐河县, 齐眉, 齐声.
**隐隐**, blocked last round because char 隐 had no clusters, cleared this time.

## Per script
| Script | Updated | Notes |
|---|---|---|
| frequency-score | 24 | |
| cluster-definitions | 25 | ⚠ CLUSTER REVIEW: 齐性, 齐根, 齐 |
| long-definitions | 25 | |
| longdef-citations | 0 prompts | apply run to stamp (Nothing to translate: 25) |
| example-sentences | 24 | 6 reviewer rejections, all retried and accepted |
| classifier | 24 | 8 with a classifier (所 ×3, 种, 杯, 轮 ×2, 部/本) |
| breakdown-senses | 24 | ⚠ BREAKDOWN SENSE REVIEW 齐河县 |
| breakdown-elaboration | 23 | 11 notes, 12 null (5 null at draft, 7 rejected on review → null) |
| superposition-groups | 0 prompts | apply stamped 23/23 |

## 齐 re-cluster (affects corpus rows outside this batch)
- `SENSE RENAMED`: "all together; simultaneously" → "all together"; "to even something out" → "neat / even".
- `⚠ SENSE SPLIT` (id 123613): "neat; even; level with" and "Qi (ancient state…); surname Qi" each split in two.
- Corpus-wide drift after the re-cluster: sentenceSenseOrphan 19, breakdownSenseOrphan 16. The shard-0 refresh worker reconciled these (see oracle-run-20261201T202300Z.md).

## Example-sentence rejections (retried)
- 齐 idx 1: 齐声 is a compound, so it does not demonstrate 齐 → "人都来【齐】了，我们开会吧。"
- 齐 idx 2: → "河水已经【齐】腰了…" (sense "level with")
- 齐一 idx 2, 齐全 idx 2, 齐射 idx 0, 齐放 idx 0: rewritten. The first 齐放 retry carried a redundant 一起 and was corrected before apply.

## Items for review
- **gsa place-name splits:** 山东, 甘肃, 济南 and 湖南 split into single characters. 湖/南 was tagged with 南 = "south" in the 黑茶 sentence.
- **gsa glue flagged by the segmentation audit:** 都会 (高校 s0), 得了 (难言之隐 s1), 家老 (青草茶 s2), 得很 (齐 s2).
- **齐 has no sense that fits 齐民 ("common people") or 齐 meaning "complete" (齐全/齐备/集齐).** Breakdowns fall back to "neat / even" with review notes. A "complete / all present" cluster on 齐 might be worth adding.
- **Uncertain breakdown pick:** 齐家文化 → 齐 = "surname Qi" (it is a place name, Qijiaping).
- **Uncertain breakdown pick:** 齐河县 → "State of Qi". Its elaboration was rejected as unverified origin → null.
- **Elaboration notes rejected for restating the definition (→ null):** 难言之隐, 齐备, 齐射, 齐放, 齐步, 齐声.

## Verification (§5)
- 25/25 discoverable. All carry partsOfSpeech, longDefinition, exampleSentences, frequencyScore and difficulty. Breakdown is NULL only on 齐, a single character (expected).
- discoverable_without_level = 0.
- Validator-protected rows touched = 0.
- §3c drops: none.
