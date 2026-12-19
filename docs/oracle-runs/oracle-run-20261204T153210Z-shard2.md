# Oracle run 20261204T153210Z — shard 2/4, zh `--new`

**Outcome:** converged (the planner re-run returned 0 prompts across 0 scripts). All **25/25 were promoted** to discoverable.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261204T153212Z-20261204T153210Z-shard2-new.sql.gz` (taken at round start; no longer on disk when this report was written, presumably pruned by retention) |
| Batch | 高额, 主承销商, 乳齿, 二氧化物, 保密协议, 切齿, 协力车, 协同作用, 协商, 协定, 协管, 协处理器, 协调员, 协变量, 参半, 参差不齐, 参会, 参照系, 参考消息, 参见, 参议, 参赛者, 参选, 参量, 参杂 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Difficulty | 5: 保密协议, 协商, 协定, 协调员, 参会, 参见, 参赛者, 参选, 高额 · 6: the other 16 |
| Content-policy drops | none |
| Usage | weekly_all 36% at the end; resets 2026-12-07T01:00Z |

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned-sense drift (corpus-wide): **0** at the end, so no rise
- Batch rows missing `partsOfSpeech` / `longDefinition` / `exampleSentences` / `frequencyScore` / `breakdown` / `difficulty`: **0**

## Step outcomes
| Step | Result |
|---|---|
| cluster-definitions | done |
| long-definitions | done. The adjudicator prompts were mistakenly answered with `{accept}` instead of `{winner}`, but the rewrites themselves were stored correctly. |
| longdef-citations | 0 prompts; the apply step stamped the rows |
| example-sentences | done, Failed 0. 7 segment exceptions were stored across 6 of 72 sentences. 2 sentences were flagged and repaired. The 切齿 sentence was rewritten to 提起那个骗子，她至今仍【切齿】不已。 |
| classifier | 15 with a classifier: 主承销商 家, 乳齿 颗, 二氧化物 种, 保密协议 份/项, 协力车 辆, 协定 项/份, 协管 名/个, 协处理器 个/块, 协调员 名/位, 协变量 个, 参照系 个, 参考消息 份/期, 参议 位/名, 参赛者 名/位, 参量 个. 10 without. |
| breakdown-senses | 25/25 tagged; 6 review notes |
| breakdown-elaboration | 5 notes: 主承销商, 切齿, 协力车, 协变量 (image), and 参差不齐 (origin). The validator rejected the first 参差不齐 draft as a factual_error ("rhyming" pair; 参差 is alliterative); the repair was accepted. The other 20 have no note. |
| superposition-groups | 0 prompts; the apply step was still run, 25/25 complete |

## Review flags
- **Cluster review:**
  - 协商: the 'agreement' sense was kept together with the consultation sense.
  - 参半: flagged.
  - Senses split: 参见 (see also / pay respects), 参选, and 参量 (modulus).
- **Breakdown gloss for 参 shows "ginseng":** this is the wrong sense in all 11 参- words (参 has no "take part / refer" gloss on the learner-facing breakdown). The 参 character's clusters should be checked. It is a det gap, not something an oracle answer can fix.
- **Tagger det gaps:**
  - 签 has no "to sign" verb sense, so it was stored with the sense omitted.
  - 有了 offers only "I've got it!" / "to be pregnant", so it was also stored with the sense omitted.
  - 一家 in 一家公司 was tagged "a school or group", which does not fit.
- **Mis-tag stored (needs human fix via validation, NOT a hand UPDATE):** 项 in 两国签订了一项贸易协定 was tagged "a term (in a mathematical formula)". It should be "classifier for items, clauses, tasks and projects". The cause was an index miscount; a label-check helper now prevents it.
- **Breakdown-sense review notes:** nominal picks where no candidate fits:
  - 协调员 调 (harmonize vs adjust)
  - 协变量 协 ("jointly")
  - 参差不齐 差 (cī reading "uneven")
  - 参照系 照 ("refer to")
  - 参考消息 消 (no "news" sense for 消)
  - 参见 见 (see vs meet)
