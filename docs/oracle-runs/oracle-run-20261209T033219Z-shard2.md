# Oracle run 20261209T033219Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-09 03:32Z → ~04:40Z | 55% → 56% (55.9) | not reported | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261209T033219Z-20261209T0332Z-shard-2-4.sql.gz`. It was already gone at report time: another shard's later backup pruned it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
旅充#51954 L6 · 旅客#51958 L4 · 旅店#51962 L4 · 旅程表#51966 L5 · 旅行支票#51970 L5 · 旅行装备#51974 L5 · 旅游胜地#51978 L5 · 旅游景点#51982 L4 · 旅顺口区#51990 L6 · 明灭#52586 L6 · 春饼#52898 L5 · 时空旅行#53034 L5 · 智囊机构#53422 L6 · 果仁密饼#56298 L6 · 欢呼#59810 L5 · 欢天喜地#59814 L5 · 欢实#59818 L6 · 欢笑#59834 L5 · 欢声笑语#59838 L5 · 欢送#59842 L5 · 比萨饼#61086 L4 · 灭团#66754 L6 · 灭族#66758 L6 · 灭种#66762 L6 · 灭绝种族#66766 L6

- Rejected by the promoter: none.
- Content policy (§3c): no words dropped. 灭族, 灭种 and 灭绝种族 are clinical history/genocide vocabulary, not slurs, so they were kept.
- Corpus zh discoverable: **46,064** after this round. This is a moving subset, and the other shards promote in parallel.

## Per script
- Upstream steps (clusters + frequency + POS/PDA, long definitions, classifier): done.
  - 智囊机构 stores its pinyin as "jī goù", the known où malformation. It is flagged here and was not fixed.
  - 灭种 carried a CLUSTER REVIEW flag from the clusterer.
- **example-sentences:** done, with 3 sentences for each of the 25 words.
  - Seg-audit split flags: 个人 (五个人), 一家 (inn sentence), 后进 and 一家 (他大学毕业后进了一家智囊机构工作), 家的 (你家的猫…), 夜里 (夏夜里…).
  - **Known defect (not hand-edited):** in 我们在山下找了一家小旅店住下, the re-split produced the glue segment 家小, which is stored with the gloss "one's wife and children". The audit only names segments from the original split, so it cannot repair this one.
  - One stale tagger prompt (7005772ebb083c73, an old segmentation of the inn sentence) was deliberately left unanswered.
- **breakdown-senses:** 25 updated.
  - 比萨饼: 比 got "to compare / than"; it is used here for sound only.
  - 旅顺口区: the name characters got best-guess senses.
  - 果仁密饼: 密 is probably a variant of 蜜 ("honey").
- **breakdown-elaboration:**
  - 6 notes, all accepted by the reviewer:
    - **sound:** 比萨饼
    - **origin:** 春饼
    - **image:** 旅充, 明灭, 智囊机构, 欢天喜地
  - 19 words got no note.
- **superposition-groups:** 0 prompts (all 47 characters were already current); 25/25 rows complete.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows missing enrichment (POS, longdef, examples, frequency, clusters) | 0 |
| Batch rows with difficulty outside 1–6 | 0 |
| Validator overwrites | 0 |
| Discoverable rows with no difficulty (corpus) | 0 |
| Cross-row drift in the planner re-run | none reported |
