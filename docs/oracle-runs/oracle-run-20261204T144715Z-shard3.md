# Oracle run: shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T14:47:15Z
- **Backup:** `det-20261204T144715Z-shard3-new.sql.gz`. It has been rotated out of `server/backups/`; a copy is kept in `/tmp/s34/`.
- **Batch (25):** 显山露水, 显影剂, 显性, 显生代, 显眼, 显老, 显达, 显灵, 高压氧, 斗口齿, 齿冠, 齿及, 齿根, 齿轮, 齿音, 不一致字, 五分熟, 以致, 使人信服, 使命, 使性, 使用, 使用权, 使眼色, 使领官员
- **Outcome:** 25/25 promoted (齿轮 at difficulty 5; the rest at 6). Convergence planner over the batch: 0 prompts / 0 scripts. The first re-plan surfaced classifier ×12.
- **Verification:**
  - 25/25 rows have every required field.
  - No reviewed field moved.
  - `discoverable_without_level` = 0.
  - Corpus-wide orphaned breakdown senses = 0.
  - zh discoverable count: 36,838 / 114,701 (a moving subset).
- **Usage at end:** weekly_all 35%; no session window open.

## Steps
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions (+ citations, 0 prompts) → example-sentences 25 → breakdown-senses 25 → breakdown-elaboration (15 notes, 10 null) → superposition-groups (1 prompt: 使 stroke tiles) → classifier 25 (7 with a classifier).

## For human review
- **Data defects (source data, not fixed):**
  - 斗口齿's pronunciation is stored as "doù" (malformed tone mark).
  - 显生代 has a capitalized `numberedPinyin`.
- **Cluster review:**
  - 以致: the "down to" / "up to" glosses are cryptic.
  - 显眼: "glamorous" is a loose fit.
  - 斗口齿: the noun "glib repartee" was kept alongside "bicker".
  - 显影剂 has 2 clusters; 显性 has 3, including phanero-.
- **Example-sentence tags:**
  - 上点油: tagged 上 "to go up; to board", because no "apply" sense exists.
  - 雨下: 下 tagged "down / below / downward".
  - Segment audits re-split 再说→再/说, 成了→完成/了 and 才能→才/能, and flagged 的话 in 准备好的话.
- **Breakdown senses:**
  - 不一致字/致: tagged "fine; delicate", because no "consistent" label exists.
  - 信服/服: tagged "to obey / submit".
  - 使领官员/领: tagged "to lead"; 领 actually stands for 领事 (consul).
  - 使 and 齿 have no `definitionClusters` (neither is discoverable yet), so their breakdown entries carry no sense.
- **Elaboration:** 显老's "Show old" draft was rejected as restates_definition and repaired to no note.
- **Classifier:** 不一致字 个, 使命 项, 使用权 项, 使领官员 名/位, 显影剂 种, 齿轮 个/只, 齿音 个.

## Concerns / exclusions
None dropped.
