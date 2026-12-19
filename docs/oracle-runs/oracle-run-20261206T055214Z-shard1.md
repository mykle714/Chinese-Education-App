# Oracle run 20261206T055214Z (shard 1/4, zh, NEW role)

- **Round start:** 2026-12-06T05:17Z. **End:** 05:52Z.
- **Backup:** `server/backups/det-20261206T051717Z-shard1-r0517.sql.gz`. By the end of the round a later shard's backup had already pruned it, because the KEEP=1 limit is shared across shards.
- **Converged:** the planner re-run over the batch returned 0 prompts across 0 scripts.
- **Promoted:** 25 of 25 through `promote-discoverable.js --apply`.

## Promoted (id → difficulty)
容止 32713→6, 审 33313→5, 审察 33325→6, 审断 33333→6, 审核 33337→5, 审级 33341→6, 审美快感 33345→6, 审处 33349→6, 审计员 33353→5, 工整 36173→5, 年之久 37641→5, 手残 44081→5, 持久 46425→5, 整备 50637→6, 整建 50649→6, 整改 50653→5, 整治 50661→5, 整理 50665→4, 整除 50673→6, 整风 50677→6, 日久 52117→5, 曲射炮 53865→6, 止 59845→4, 止息 59849→6, 止痛片 59861→5

## Per-script
| Script | Rows | Notes |
|---|---|---|
| cluster-definitions / frequency-score | 25 | |
| long-definitions | 25 | |
| citations | applied | 0-prompt stamp |
| example-sentences | 25 | 2 sentences rejected and rewritten (审, 止); 6 segment exceptions on 5 sentences |
| classifier | 25 | 3 with classifiers: 审计员 [名,位], 曲射炮 [门], 止痛片 [片,粒] |
| breakdown-senses | 23 | 2 review notes |
| breakdown-elaboration | 23 | 6 notes, 17 null; 容止's note was rejected (it restated the definition) and repaired to null |
| superposition-groups | 23 | all 35 characters were already current |

## §5 verification
- discoverable_without_level = 0
- validator guard (since 05:17Z) = 0 rows
- batch nulls: none. `breakdown` is NULL only on the single-character words 审 and 止, where it does not apply.
- orphaned breakdown senses = 0

## Review flags
- Cluster splits that could be merged: 审处, 整理, and 整治 ("restore" vs "regulate"). 审级 keeps "appeal" together with "level of trial".
- Senses that are literary or bound: 止 "only", 审 "carefully". 审's "carefully" sense has **no example sentence**: the only natural carrier is 审慎, a separate word.
- The tag for 一家 maps to a poor candidate ("a school or group").
- Several target occurrences sit inside larger words: 禁止, 不止, 为止. They were accepted.
- Breakdown-senses guesses: 止 in 容止 has no fitting candidate (the meaning is bearing/deportment, so "to stop" was used). 处 in 审处 was tagged "to deal with".

## Sample content
- 整除, long def: "In math, for one whole number to divide another with nothing left over, as 3 does with 12." Sentence: 十二能被三整除。 Elab: “Whole divide”: division that comes out to a whole number, nothing left over.
- 手残, elab: “Hand crippled”: hands so clumsy they seem broken. Playful slang for a klutz.

## Usage at end
weekly_all 74.4% (resets 2026-12-07T01:00Z). No resume note written.
