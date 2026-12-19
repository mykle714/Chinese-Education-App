# Oracle run 2026-12-15T08:37Z — shard 0/2 (zh, refresh)

**Ended by:** convergence (§6c). The planner re-run over the batch's own word list (`--shard=0/2 --limit=200`) printed `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 08:37Z → ~09:40Z | None (no window open) | 18.9% → 19.0% | 1 | none |

Weekly cap is 90% (no override). The weekly reset is 2026-12-21T01:00Z. A rise of 0.1 points over a judge-only icon round is consistent with earlier refresh rounds. The answer path is provably oracle: every prompt was captured to the shard prompts file and answered from the shard answers file.

## Backup
`server/backups/det-20261215T083712Z-shard02-0837.sql.gz` (61 MB). Taking it pruned `det-20261215T082712Z-shard1-2` (KEEP=1 is shared across shards).
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable --limit=100 --shard=0/2` gave 100 already-discoverable rows (南美洲 … 印把子). The only pending step was `backfill-icons` v5 (required since 2026-12-13). No cross-row drift was reported. No words were promoted (refresh round).

## backfill-icons, link by link
| Link | Prompts answered | Processed | Linked | No icon | New prompts |
|---|---|---|---|---|---|
| export | — | — | — | — | 99 |
| apply 1 | 99 | 99 | 29 | 2 | 68 |
| apply 2 | 68 | 70 | 43 | 2 | 25 |
| apply 3 | 25 | 27 | 20 | 2 | 5 |
| apply 4 | 5 | 7 | 2 | 3 | 2 |
| apply 5 | 2 | 5 | 2 | 3 | 0 |

Errors: 0 on every link. Most rejections asked for a better search term, and the script then re-searched and captured a new judge prompt.

Words stamped with iconId NULL (shard-0 rows in the batch): 南阳县, 南开区, 印度音乐. Across repeated searches, icons8 gave only generic world maps or unrelated results for them.
Words that were re-captured after an accept (icons8 search is nondeterministic): 印度洋 (Ocean accepted twice), 博古 (journalist), 卡死 (finally Hourglass), 卡关 (roadblock accepted, then re-captured with "Disappearing", which I rejected).

## Weak accepts and judgment calls (score 3)
- 博科圣地 (Boko Haram) → Nigeria flag. This is a place proxy; I avoided any militant or violent imagery.
- 卡萨诺瓦 → Rose (romance proxy).
- 卡西欧 → Smart Watch (proxy for the brand's product).
- Several counties and districts → Map Pin (generic place).
- 南部县 → Panda (Sichuan proxy).
- 卡池 → Lottery (stands in for gacha pulls).
- 卡死 → Hourglass (a hung program).

## Sample answers
- `477dda86e998dc3c` 南阳县 → World Map: reject, score 1, "A world map is too generic for one county." Next term: "map pin".
- `c2ac3a6ea3b6ca99` 卡死 → Hourglass: accept, score 3, "An hourglass conveys a frozen, waiting program."
- `20908ca79fa5c861` 卡关 → Disappearing: reject, score 1, "A disappearing figure does not convey being stuck."

## Guardrails
- `discoverable_without_level` = 0.
- Reviewed fields written since run start = 0. This was an icons-only round; no validatable column was touched.
- Content-policy drops: none.
