# Oracle run 20261206T045339Z — shard 1/4 (zh, --new worker)

- **Backup:** `server/backups/det-20261206T041716Z-shard1-r0417.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (the --discoverable scope belongs to the other worker)
- **Batch (25):** 中国残联, 中止, 久之, 久假不归, 久治县, 久病成医, 久而久之, 久远, 了此残生, 二审, 何止, 伤残, 先决, 全民公决, 公民表决, 初审, 制止, 前不久, 加农炮, 取决, 可决率, 和平解决, 好久不见, 子母炮弹, 学无止境
- **Result:** the final planner re-run over the batch returned 0 prompts across 0 scripts. All **25 promoted** (0 not ready).
- **§3c drops:** none.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (初审 went to a retry; the adjudicator picked the opus draft), longdef-citations (0 prompts, applied), example-sentences (generation, seg-audit, tagger, validator and repair links; 公民表决 sentence 1 was flagged and repaired), classifier (3 with a classifier: 全民公决/公民表决 次, 加农炮 门/尊, 子母炮弹 枚/发), breakdown-senses (23), breakdown-elaboration (11 notes, 14 null; 1 rejected and repaired), superposition-groups (1 prompt, for 残).

## Verification (§5)
| Check | Result |
|---|---|
| Newly discoverable rows with a null required column | 0 |
| Validator-reviewed fields moved | 0 (no `validations` rows on any batch id) |
| Discoverable rows without a level | 0 |
| breakdownSenseOrphan | not reported by the planner (0) |
| sentenceSenseOrphan (corpus) | 37, down from 87 last round, so the --discoverable worker's reconcile is draining it |
| Usage at end | weekly_all 73.6% (74% at start; resets 2026-12-07T01:00Z) |

## Notes for review
- **CLUSTER REVIEW:**
  - 久远: "far away" was kept, read as temporal distance ("remote in time").
  - 制止: "to limit" is a loose gloss; check whether it belongs in the cluster.
- **Seg-audit exceptions stored:** 都会; 好多; 多年, 真是, 懂得; 得很; 安安; 那是; 个人; 有办法.
- **Breakdown-senses best guesses (no fitting candidate):**
  - 了此残生: 了 is liǎo "to end" here; it was assigned "to understand", the nearest candidate. The 了 cluster list lacks a "to finish / end" sense.
  - 加农炮: 加 is a phonetic loan; it was assigned "to add / increase".
  - 久之 / 久而久之: 之 is a literary filler; it was assigned the object-pronoun sense.
- **Elaboration:** the reviewer rejected 久治县's first note, which claimed no character carries meaning (县 = county). It was repaired to "first two characters spell the Tibetan name by sound; the last means county".
- No resume note written.
