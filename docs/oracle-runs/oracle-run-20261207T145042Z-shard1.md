# Oracle run 2026-12-07T14:17Z → 14:50Z — shard 1/4 (zh, NEW worker)

- **Scope:** §3b `--new`, zh only, `--shard=1/4`. Did not run the §3 `--discoverable` refresh; another worker owns it.
- **Backup:** `server/backups/det-20261207T141715Z-shard1-r1417d7.sql.gz`
- **Batch (25):** 破胆, 示威者, 示意, 示现, 示警, 秋播, 穷光蛋, 穷家薄业, 穷思苦想, 穷尽, 穷游, 穷养, 节操, 纳赫雄, 纸火锅, 统一规划, 经济改革, 紧缺, 缺口, 缺氧症, 缺省, 缺角, 罗锅, 肥缺, 背锅
- **Result:** 25/25 promoted (`promote-discoverable.js`: Not ready 0). The final planner re-run reported 0 prompts across 0 scripts.
- **Budget at end:** weekly_all 14%, weekly_scoped 0%.

## Steps
| Script | Outcome |
|---|---|
| upstream steps (POS → clusters → long-def → …) | completed earlier in the round (see run log) |
| example-sentences | all 25 rows written. Two rewrites: 紧缺 sentence 1, and 示警 sentence 2 (its "几个\|人才" mis-segmentation fixed via a deliberate reviewer correction `ee806b9cd2410a0a` → `ambiguous_parse`). Segment exceptions: 5 tokens on 5 of 66 audited sentences |
| classifier | Updated 25. Seven words got a classifier: 示威者 名/个; 穷光蛋, 纸火锅, 罗锅, 肥缺, 缺角 个; 缺口 个/道 |
| breakdown-senses | Updated 25, Failed 0. Review notes on 蛋, 操, 纳/雄 (transliteration), 经/济, 口, 罗 |
| breakdown-elaboration | 7 rows got no note (NULL). The validator accepted all 18 drafted notes; Opus repaired none |
| superposition-groups | 0 prompts (48 characters already current); apply stamped 25/25 |

## Verification (§5)
- Batch: 25/25 discoverable, 0 rows with a null required field.
- Discoverable rows with no level: **0**.
- Validator-approved or flagged rows touched by this round: **0**.
- Drift (corpus-wide, unchanged from round start): sentenceSenseOrphan 216, breakdownSenseOrphan 1. This round did not create either. The reconcile owner should check why 216 stays flat.

## Flags for human review
- **CLUSTER REVIEW:** 示现, 穷尽, 缺口, 罗锅 (reading luo2 guo5, neutral tone).
- **Elaboration notes accepted without strict scrutiny.** They are oracle-drafted, then oracle-validated. Borderline: 示威者 ("…of a crowd in the street" is mild added imagery); 紧缺 and 缺省 come close to restating the definition.
- **Inert answer lines.** The answers file holds a stale a21.json batch keyed by headword instead of promptId. It matches no prompt and is harmless.
- **Dead tagger IDs.** f4af639ceb5c6941, 96f84c1128a570e4 and 49e4e45b8c564213 belonged to the replaced 示警 sentence and were deliberately left unanswered.
