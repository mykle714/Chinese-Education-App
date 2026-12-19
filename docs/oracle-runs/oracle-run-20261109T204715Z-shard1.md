# Oracle run 2026-11-09T20:47Z (cron, shard 1/2, zh only)

**How it ended:** the batch converged (§6c case 1). The planner re-run over the batch's word list returned 0 prompts across 0 scripts, and a `--stale` re-run printed `Found 0 entries to judge`. The worker was told to do one round only.

## Session budget
| Window (resets) | five_hour before → after | weekly_all | Rounds | Park |
|---|---|---|---|---|
| → 2026-11-09T23:10Z | 5% → 6% | 4% | 1 | none |

Usage rose by one point over a small round (50 judge prompts + 20 validator prompts + 1 repair + 1 re-check). That is in line with past rates, so nothing points to answers coming from outside this session.

## Backup
`server/backups/det-20261109T204715Z-shard1.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
50 rows that were already discoverable were refreshed. All of them were pending only because `chinese/backfill-breakdown-elaboration` had moved to v2, so this was a version-stale refresh. No `--new` words were shipped and nothing was promoted.

Batch: 北安市, 北山, 北岛, 北平, 北斗, 北斗星, 北方工业, 北极, 北江, 北洋, 北洋水师, 北洋军, 北海, 北湖区, 北美, 北角, 北车, 北部, 北关区, 北面, 北领地, 区分, 区别, 区区, 区旗, 区码, 区议会, 区间, 十一, 十一月, 十一路, 十三张, 十三经, 十二, 十二经, 十二角形, 十二面体, 十位, 十克, 十全十美, 十分之一, 十天干, 十字形, 十字路口, 十字转门, 十干, 十成, 十万位, 十万火急, 十足

## Per script
| Script | Prompts | Written | Rejected |
|---|---|---|---|
| backfill-breakdown-elaboration (judge) | 50 | 20 notes, 30 NULL | 0 |
| validator link | 20 | 19 accepted | 1 (十足, restates_definition) |
| repair + re-check | 1 + 1 | 十足 repaired and accepted | 0 |

## Sample of what was written
- 十字路口: “Ten character road mouth”: the opening where roads meet in the cross shape of the character for ten.
- 十一路: “Ten one route”: two walking legs look like the numeral 11, so you joke you took bus number 11.
- 北平: “North peace”: the 1928 name, chosen when the capital moved south and “north capital” no longer fit.
- 十足 (after repair): “Ten full”: ten parts pure out of ten, as said of gold or silver, so a full hundred percent.

## Uncertain: a human should check
- 北车: the note reads 北 as “north”, but here it is clipped from Taipei. The note does say it is a clipped form.
- 北平: renders 平 as “peace”; the historical Ming sense is closer to “pacified”.
- Breakdown glosses that are wrong (left alone, out of scope for this step): 斗 = “coming together” in 北斗/北斗星 (should be dipper); 江 = “Jiangsu Province” in 北江; 部 = “ministry” in 北部.
- In oracle mode the same session writes the drafts and the validator verdicts, so the validator is not an independent check.

## Guardrails
- `discoverable_without_level` = 0.
- Validator-approved or flagged rows written: 0.
- No clustering step ran, so no new breakdown-sense drift.
- 0 words dropped under the content policy.
