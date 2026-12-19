# Oracle run — 2026-12-15T06:27Z → 06:35Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** §6c case 1 — convergence. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 06:27Z–06:35Z (no five_hour cap reported) | 17.7% → 17.9% | 1 | none |

## Backup
`server/backups/det-20261215T062714Z-s12.sql.gz` (61M).
Restore: `gunzip -c server/backups/det-20261215T062714Z-s12.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (冠子 … 出击), refreshed because `backfill-icons` v5 is a required step they had not yet run. No `--new` work, no promotions.

## Per script — `backfill-icons` v5 (judge prompts only; icons8 HTTP live)
Judge chain 90 → 64 → 26 → 9 → 2 → 1 → 0; Errors 0 on every apply. 96 rows linked, 4 left `iconId` NULL (step complete): **冠鱼狗, 冰皮月饼, 冷冷, 出圈**.

## Sample judgments
- 冠子 → rejected *Hogwarts Ravenclaw* crest logo (brand homograph) → accepted *Rooster* comb (3).
- 冰棒 → rejected *USB Memory Stick* (literal "stick") → accepted *Ice Cream* (3).
- 冷战 → rejected *Cold* weather glyph and *Iron Ore* → accepted a *Brick Wall* as a Berlin-Wall stand-in (3).
- 冰火 → accepted *Yin Yang* for contrasting elements (4).
- 出大差 → rejected *Run Command* / *Close Program* (homographs of "execute") → accepted *Danger Of Death* (3).

## Uncertain / for review
- 冷冷: the *Neutral* face emoji was accepted on the l5 pass, but the row was stamped with `iconId` NULL; the agent fallback is off under the oracle, so the judge loop may have exhausted its passes. The step is complete; nothing was forced.
- Re-captured from scratch mid-chain (icons8 returned a new variant → new promptId): 冰封, 冠鱼狗, 冷水江市, 出土.
- Loose stand-ins: 冠县/冷水江市 → China flag (3); 冰川期/冰期/冰河时期 → Snowflake (3); 出土 → Historian (3).

## Guardrails
reviewed fields moved since run start: 0 · discoverable_without_level: 0 · rows_with_orphaned_sense: 0 (no clusterer run).
Content-policy drops: 0.
