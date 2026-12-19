# Oracle run 20261202T121713Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window (resets 2026-12-02T13:10Z) | session 42%; weekly_all 62.5% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T121713Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
自由主义, 自由化, 自由城, 自由市, 自由度, 自由意志, 自由放任, 自由活动, 自由港, 自由王国, 自由行, 自由党, 自私自利, 莱麦丹, 万丹, 万灵丹, 苏丹, 行动自由, 言论自由, 走私品, 路由, 阿丹, 隐私权, 雅丹, 三国演义.

Content screen (§3c): nothing was dropped.

A1.5 (cedict reading check): 阿丹 (id 113292) had a toneless reading. It was set to `ā dān` / `a1 dan1` / tone `11` while the row was still `discoverable = FALSE`. Every other reading matched cedict. 苏丹's definitions were re-ordered so Sudan comes before sultan.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained.
- The full manifest ran 25/25.
- cluster-definitions: 25/25. No `SENSE RENAMED` or `⚠ SENSE SPLIT` lines.
- long-definitions: 25/25. 自由度 was retried, and the adjudicator picked the Opus version. No longDef cites a chengyu that contains the headword.
- example-sentences: 25/25. The segmentation audit flagged and re-split these mis-glued segments: 在台, 有病, 进口商, 吹了 (雅丹's sentence), 新政 (新政策 → 新 + 政策), 成了 (说成了).
- classifier: 25/25. Seven words got a classifier:
  - 三国演义 部/本; 万灵丹 种/剂; 苏丹 位/个; 自由港 个/座
  - 自由党 个; 走私品 件/批; 雅丹 座/处
  - The other 18 got [].
- breakdown-senses: 25/25. No character was omitted. Review notes:
  - 丹 has no transliteration sense, so it got a forced pick in 莱麦丹, 万丹, 苏丹, 阿丹 and 雅丹.
  - 走 in 走私品 also got a forced pick.
- breakdown-elaboration: 25/25.
  - Notes were written for 12 words: 三国演义, 自由城, 自由市, 自由放任, 自由王国, 自私自利, 莱麦丹, 万灵丹, 苏丹, 走私品, 阿丹, 雅丹.
  - The validator rejected 2 drafts, and both retries were answered null (no note):
    - 自由主义: restates_definition.
    - 路由: folk_etymology (a claimed phono-semantic match with "route").
  - The other 11 words got no note.
- superposition-groups: 0 prompts (38 characters already current). Apply was still run: 25 of 25 rows complete.

## Cross-row drift
`rows_with_orphaned_sense` was **0** at the start of the round and **0** at the end.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Reviewed fields touched since run start | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus-wide) | 0 |
| zh discoverable (a moving subset, still being backfilled) | 32942 |

## Follow-ups for a human
- CLUSTER REVIEW flags:
  - 自由化 (91016): "freeing" was kept in the same cluster as liberalization.
  - 走私品 (103342): "pirate product" was kept in the same cluster as contraband.
- Forced breakdown-sense picks:
  - The transliteration 丹 (莱麦丹, 万丹, 苏丹, 阿丹, 雅丹). 丹 has no transliteration sense in its clusters, so it may be worth adding one.
  - 走 in 走私品.
