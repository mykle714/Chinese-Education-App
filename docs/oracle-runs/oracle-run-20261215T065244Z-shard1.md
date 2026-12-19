# Oracle run — 2026-12-15T06:47Z → 06:52Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 06:47Z–06:52Z | 18.1% → 18.2% | not reported (null) | 1 |

Ended by: **convergence** — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T064713Z-s12.sql.gz` (61M).
Restore: `gunzip -c server/backups/det-20261215T064713Z-s12.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (出于…分治), refreshed for `backfill-icons` v5 (version-stale / always step). No new words, no promotions.

## Per script
`backfill-icons` v5 — judge chain 71 → 53 → 15 → 4 → 0 prompts, Errors 0 on every apply. 18 + 38 + 11 + 4 = 71 linked via judge acceptance; the other 29 batch rows needed no judge prompt. 0 rows left with a null `iconId`.

## Sample judgments
- 出钟 (outcall): rejected "To Do" and a taxi (too far from the sense) → accepted a map visit pin via "home visit" (3).
- 刀库 (tool magazine): rejected a printed magazine (homograph) → accepted a CNC machine (3).
- 分光计 (spectrometer): rejected a stopwatch → accepted a prism (3).
- 出没: icons8 returned a different "Come" hand-gesture variant three times, so the chain restarted three times before it settled on a ghost.

## Guardrails
reviewed_moved 0; discoverable_without_level 0; rows_with_orphaned_sense 0. No content-policy drops. 出钟's prostitution sense was treated neutrally (visit pin).

## Uncertain
Several scores of 3 are metaphor stand-ins (出超→export, 出落→growing plant, 分句→text document). They are acceptable but weak.
