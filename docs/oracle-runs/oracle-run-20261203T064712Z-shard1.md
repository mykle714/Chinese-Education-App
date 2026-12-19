# Oracle run 20261203T064712Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T064715Z-20261203T064712Z-shard1-new.sql.gz`
- **Usage at end:** `weekly_all` 0%, `weekly_scoped` 0% (the weekly window has reset).
- **Batch (25):** 婚配, 平滑, 形婚, 复婚, 征婚, 成婚, 手滑, 招股书, 指腹为婚, 推翻, 提婚, 未婚, 机翻, 求婚, 油光水滑, 港股, 滑, 滑冰, 滑动, 滑板车, 滑水, 滑沙, 滑环, 滑石粉, 滑索
- **§3c drops:** none.
- **Scripts run (planner order):** the early manifest steps, then word-forms, hsk, process-definitions, frequency-score, cluster-definitions, classifier and long-definitions (25 each); longdef-citations (stamped); example-sentences (25); breakdown-senses (24); breakdown-elaboration (24); superposition-groups (0 prompts, apply stamped 24 of 24).
- **Result:** 25 of 25 promoted (dry run, then apply).
- **Convergence:** the planner re-run over the batch (`--shard=1/2`) returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Batch rows missing POS, long definition, example sentences, frequency score, difficulty, or breakdown (multi-char) | 0 of 25 |
  | Validations touching batch rows since run start | 0 |
  | Discoverable rows without a level (corpus-wide) | 0 |
  | Em dashes in batch long definitions | 0 |
  | Orphaned breakdown senses (corpus-wide) | 0 |

## Review flags
- **Process definitions:** 6 SHORT GLOSS REVIEW lines.
- **Example sentences:** the reviewer rejected two sentences and both rewrites were accepted.
  - 婚配 s0 became 两家人都同意让这两个孩子【婚配】。
  - 滑水 s2 became 你以前试过【滑水】吗？
  - Segment audits split 家的, 就是, 坏了, 家人, 个人, 有人, 十五, 得很, 会考, 的话 and 再改.
- ⚠ **Breakdown sense review:** 成婚 成 (succeed vs become), 招股书 书 (document), 指腹为婚 为 (take as vs be), 提婚 提 (bring up).
- **Breakdown elaboration:** 9 notes drafted. The validator rejected 手滑 ("Hand slip" restates the definition), and the repair is null. 8 notes stand: 婚配, 形婚, 征婚, 招股书, 指腹为婚 (origin), 推翻, 油光水滑, 滑石粉.
- **股 still has no clusters** (carried from the previous round), so 港股 and 招股书 show 股 = "thigh" in the breakdown gloss.
