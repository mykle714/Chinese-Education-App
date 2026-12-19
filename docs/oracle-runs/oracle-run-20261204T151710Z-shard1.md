# Oracle run 20261204T151710Z — shard 1/4, NEW worker, zh

- **Backup:** `server/backups/det-20261204T151710Z-shard1-4.sql.gz`, taken before any write.
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4` (zh only; `--discoverable` not run, owned by another worker)
- **Batch (25):** 足协, 跑来跑去, 跑味, 跑堂, 跑官, 跑法, 跑调, 跑道, 跑马地, 跑马灯, 路由协定, 轮齿, 过氧, 过氧化物, 达成协议, 边控, 长跑, 防控, 显学, 显形, 显微, 显微镜座, 显明, 显然, 显而易见
- **End condition (§6c):** planner re-run over the batch → 0 prompts across 0 scripts
- **Promoted:** 25 / 25 (`promote-discoverable.js --apply`)

## Scripts run
process-definitions-array · parts-of-speech · word-forms · hsk-level · frequency-score · cluster-definitions · long-definitions · longdef-citations (0 prompts, apply-stamped) · example-sentences · classifier · breakdown-senses · breakdown-elaboration · superposition-groups (0 prompts, apply-stamped; 25/25 word rows complete)

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25 / 25 |
| Batch rows with a null enrichment field | 0 |
| Corpus discoverable rows without a 1–6 difficulty | 0 |
| Reviewed (`approve`/`flag`) rows touched by this round | 0 |
| Long definitions citing an idiom containing the headword | 0 |

## Notes and flags
- **Glosses worth a human look:**
  - Duplicate-looking glosses: 跑马地 "Happy Valley" / "Happy Valley (suburb of Hong Kong)"; 显微镜座 "Microscopium" / "Microscopium (constellation)".
  - Short glosses: 边控 "to flag at border", 跑马灯 "revolving lantern".
- **Example sentences (75):**
  - The segmentation audit split glued segments: 的话, 成了, 新教, 得很, 上去 (晚上去), 林火 (森林火灾), 星期一 (这个星期一直).
  - 边控 #0 and 显微 #0 were flagged and repaired; both retries were accepted.
- **Classifiers:** 跑道 条; 跑马灯 盏; 跑堂 个, 名; 过氧化物 种; all others none.
- **Breakdown senses:** 足 in 足协 abbreviates 足球 (nearest label "foot / leg"); 跑 in 跑味/跑调 → "to leak away"; 路 in 路由协定 → "road".
- **Breakdown elaboration:** 14 notes, 11 null. The validator rejected 跑来跑去 and 显而易见 as restating the definition; both repairs are null.
- **§3c drops:** none.
- **Usage at end:** weekly_all 36% (resets 2026-12-07).
- **Oracle disclosure:** every answer, validator verdict included, was authored by the same model that wrote the drafts.
