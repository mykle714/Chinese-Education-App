# Oracle run 20261208T154923Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T151716Z-shard1-r1517d8.sql.gz` (may since be pruned by the shared KEEP=1)
- **Batch (24):** 首席法官, 马朱罗, 体己钱, 齿轮箱, 上税, 信用评级, 个税, 利得税, 半径, 印花税, 同级评审, 国税局, 地产税, 报税, 增值, 增压, 增强现实, 增温层, 增白剂, 增色, 增设, 增重粉, 增长天, 外径
- **Result:** 24/24 promoted (dry run 24 would promote, apply 24 promoted, 0 not ready). The planner re-run over the batch gives **0 prompts across 0 scripts**.
- **Drops/exclusions:** none (no slurs or explicit words).
- **Usage at end:** seven_day 44%; five_hour n/a.

## Verification (§5)
- `SELECT … WHERE word1 IN (<batch>)` → total 24, discoverable 24, with longDefinition, exampleSentences, definitionClusters and partsOfSpeech all present: 24.

## Notes for review
- **process-definitions:** SHORT GLOSS REVIEW for 国税局, 增温层, 增设, 增长天, 外径, 马朱罗, 体己钱, 报税 (gloss shortened to "to declare goods"), 增强现实. Reordered definitions on 增值, 增白剂, 增色. ⚠ CLUSTER REVIEW 增值 (verb "to increase in value" / adjective "value-added"). 报税 has 2 clusters.
- **example-sentences:** seg-audit flagged splits "知道了" (半径), "中的" (同级评审), "才能" (增压), "太白" (增白剂). Rewrote one 增值 sentence: "这家公司提供很多【增值】服务。" 签 in 签这种合同 is tagged as a verb with no sense, because only noun clusters were offered.
- **classifier:** 3 got one: 首席法官 [位, 名], 齿轮箱 [个], 增长天 [位, 尊]. The other 21 had none.
- **breakdown-senses:** 24 updated. Nearest-fit flags:
  - 上 ("to go up" for submitting tax)
  - 用 in 信用
  - 花 in 印花
  - 报 ("to declare")
  - 压 ("pressure")
  - 强 and 现 in 增强现实
  - 色 ("look, appearance")
  - 重 ("weight")
  - 首 ("first")
  - 体 in 体己 (no candidate fits)
  - 马朱罗 is a transliteration, so its labels are arbitrary.
- **breakdown-elaboration:** 11 notes kept and 13 null. The validator rejected 报税 and 增强现实 as restates_definition; both repaired to null. 马朱罗 = sound note; 增长天 = origin note (Virūḍhaka).
- **longdef-citations / superposition-groups:** 0 prompts. Apply ran anyway to stamp them.
- Missing senses in character clusters (deferred, not fixed here): 径 has no "diameter" sense (shown as "footpath"); 上 has no "to submit / hand in" sense; 体 lacks the 体己 "intimate / private" sense.
