# Oracle run 20261204T113237Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable, at difficulty 6.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T113237Z-shard2-new.sql.gz` (since removed by backup-det.sh retention) |
| Batch | 宫观, 家燕, 小桥流水, 小编, 少年宫, 岩燕, 打入冷宫, 指南宫, 改编, 故宫, 文化宫, 斑背燕尾, 新编, 施主能级, 施以, 施展, 施政, 施明德, 施法, 施礼, 施罗德, 普及, 月宫, 有编制, 板桥 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Content-policy drops | none |
| Usage at end | weekly_all 32%, weekly_scoped 0% |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the start and 0 at the end

## Step outcomes
- **Clusters:** 新编, 施法 and 普及 were each split into two clusters.
- **Example sentences:** all 25 were written.
  - The segmentation audit split 3 tokens across 3 of the 72 audited sentences: 都会 in the 小编 sentence, 个人 in 施明德这个人, and 出戏 in 这出戏.
  - One replacement sentence for 施展 was accepted.
- **Breakdown senses:** all 25 were tagged.
- **Breakdown elaboration:** 17 words got a note and 8 were left null. The validator rejected two notes, and both were repaired to null:
  - 施明德 (wrong_kind)
  - 指南宫 (folk_etymology)

  施罗德 has a "sound" note that spells the name "Schroeder".
- **Superposition:** no prompts. The apply step was still run.
- **Classifier:** all 25 were updated.
  - 宫观, 指南宫, 故宫 and 月宫 got 座.
  - 少年宫 and 文化宫 got 座/所.
  - 家燕, 岩燕 and 斑背燕尾 got 只.
  - 小编 got 位/个.
  - The rest got none.

## Review flags
- ⚠ **Missed segmentation, 施主能级:** in the sentence 施主能级能级离导带很近, the word 导带 ("conduction band") was split into 导|带. The halves were tagged as the verb "to conduct" and the noun "belt / band / strip". It needs a manual or validator fix to the sentence's segments.
- **Cluster review:**
  - 小编 has a pronoun POS (the "yours truly" self-reference).
  - 打入冷宫 has its glosses merged into one cluster.
  - 施以 kept "inflict" together with "apply".
  - 有编制 has noun-like glosses but a verb POS.
- **Breakdown-sense review:**
  - 小编 and 打入冷宫 also had review notes, but their excerpts were cut off and were not checked.
  - 文化宫: the sense chosen for 化.
  - 施主能级: technical senses.
  - 施明德: a personal name, so the character senses are nominal.
  - 施法: the two senses of 法.
  - 施罗德: a transliteration, so the senses are phonetic.
