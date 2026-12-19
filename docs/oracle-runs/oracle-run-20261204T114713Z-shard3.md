# Oracle run 20261204T114713Z — shard 3/4, zh `--new`

- **Scope:** shard 3/4, zh only, worker role NEW (no `--discoverable` scope).
- **Backup:** `server/backups/det-20261204T114713Z-shard3-4-new.sql.gz`. Another shard's dump has since rotated it out of `server/backups` (shared `DET_BACKUP_KEEP=1`). **A copy survives at `/tmp/s34/det-20261204T114713Z-shard3-4-new.sql.gz`.**
- **Batch (25):** 余额,丹参,乱跑,传承,分布控制,协,协助,协和,协商会议,协方差,协管员,协调,协警,协办,参加,参卡尔,参差错落,参政,参校,参看,参考书,参考系,参观,参议员,参选人
- **Promoted:** 25 of 25.
- **Convergence:** the planner re-run over the batch (`--shard=3/4`) returns 0 prompts across 0 scripts.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin … frequency-score | applied |
| cluster-definitions | 25 updated. ⚠ CLUSTER REVIEW on 传承, 协和, 协管员, 协调, 协办 and 参校. 参校 assumes the jiào reading (to proofread). 协办's lead gloss “to co-organize” is not taken from cedict |
| long-definitions, longdef-citations | 25 updated. 协 needed one retry |
| example-sentences | 25/25. The segmentation audits stored 8 split exceptions: 对心 (丹参), 里人 and 得很 and 路上 (乱跑), 在台 (参选人), 成了 (协助), 关系 (协方差), 个人 (协调) |
| classifier | 25 processed. Classifiers: 丹参 味; 协商会议 次/届; 协管员 and 协警 名/位/个; 参考书 本/套; 参议员 and 参选人 位/名. 参考系 is `[]`, because a generic 个 is excluded |
| breakdown-senses | 23 updated, plus 1 earlier. REVIEW notes: in 参卡尔, 卡 and 尔 are transliteration characters, so the chosen labels are placeholders. 方 in 协方差 maps to the math “power” sense. 差 in 参差错落 has the cī reading |
| breakdown-elaboration | 3 notes and 21 null. 丹参 is an `image` note (“Red ginseng”), 协方差 is an `image` note (“Joint square difference”), 参卡尔 is `sound`. The validator accepted all 3 |
| superposition-groups | 3 characters authored: 参 → 厶/大/彡; 承 → 了+left sweep/三/right dot+sweep; 控 → 扌/宀/八/工. 14/14 complete |

## §5 checks
- 25/25 of the batch are discoverable. Every applicable column is populated. 协's `breakdown` is NULL, as expected for a single character.
- `discoverable_without_level` = 0.
- The reviewed-field guard query returns 0 rows.
- Orphaned breakdown senses corpus-wide: 0.
- Corpus: 36,538/114,701 zh discoverable. This is a moving subset.
- Usage: weekly_all 31.6%.

## Flags for human review
- **Cluster review:** check the six words flagged by CLUSTER REVIEW above, especially the 参校 reading choice.
- **Segmenter (recurring):** in 参卡尔's sentence 2, 斯洛文尼亚 (Slovenia) is split into single characters. The audit link only splits glued segments; it cannot merge them, so this stays as is. The recurring mis-glues 成了 and 个人 appeared again and the audits repaired them.
- No content-policy drops.
