# Oracle run 2026-12-07T17:32:09Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T173218Z-20261207T173209Z-shard2-new.sql.gz` (present now: det-20261207T173218Z-20261207T173209Z-shard2-new.sql.gz (pruned))
- **Batch (25):** 缺货, 缺电, 圣母峰, 职缺, 背黑锅, 胆大, 胆寒, 胆气, 胆石症, 胆红素, 胆色素, 临终关怀, 色胆, 华夏银行, 盖火锅, 虚缺号, 表示, 西夏, 规划局, 谋划, 变革管理, 赤峰市, 赫德, 赫拉特省, 赫尔曼
- **Budget at the end:** `weekly_all` 17%; there is no five_hour window.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable, with 0 required nulls.
  - discoverable_without_level = 0.
  - validator overwrites = 0.
  - freq drift = 0.
  - The corpus-wide discoverable zh count is 42,780.
- **Drift:** sentenceSenseOrphan is 66, unchanged across the round, and this round ran no reconcile. breakdownSenseOrphan is 1, also unchanged.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| metadata steps, frequency-score, cluster-definitions | 25 (as applicable) |
| long-definitions / longdef-citations | 25 / 0 prompts (apply stamped) |
| example-sentences | 25, over three seg-audit/tagger links |
| classifier | 25 stamped. All 25 are "No classifier" (names, verbs, abstract nouns, a bank and a province) |
| breakdown-senses | 25 |
| breakdown-elaboration | 17 notes and 8 null. The reviewer rejected 2, both were repaired and then accepted (背黑锅: invented imagery; 华夏银行: the literal translation skipped characters) |
| superposition-groups | 0 prompts (51 characters current); apply stamped 25/25 |

## Review notes / flags for a human
- **Earlier re-answers:**
  - 表示: a duplicate gloss, "to show".
  - 背黑锅: needed a manual headline gloss.
  - 盖火锅: its example sentence had two 【】 marks and was replaced.
  - 圣母峰: its long-def was rejected for regional elaboration and rewritten.
- **BREAKDOWN SENSE REVIEW:**
  - 赫德, 赫拉特省, 赫尔曼: these are phonetic transliterations, so the senses are best guesses.
  - 临终关怀: 怀 was tagged "heart / mind".
  - 华夏银行: 银 was tagged "silver".
- **Tagger sense omitted on purpose** (no candidate fit): 得了 (contracted an illness), 王 (the surname in 小王), and 宁/夏 (a mis-split of 宁夏).
- **Seg-audit flags:**
  - Link 1: 罪人, 得很, 好用, 在内, 多年.
  - Link 2: 个人, 中的, 得很.
  - Link 3: 个人.
