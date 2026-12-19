# Oracle run — 2026-12-15T12:37Z → 12:45Z (shard 0/2, unset role → REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 12:37Z–12:45Z | 20.1% → 20.2% | null (no open window) | 1 |

Ended by: **§6c case 1 (convergence)**. The planner run over this batch's own words (`--limit=200`) printed `0 prompt(s) total across 0 script(s)`.
Flat usage: this was a small round that only ran the judge (about 180 short JSON answers). That fits today's earlier rounds, which each moved usage by 0.0–0.1 points. Every answer came from this session: prompts were captured to `oracle-prompts.shard-0-2.jsonl` and answered from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T123709Z-shard0-2.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows, 严查 … 回话 (id % 2 = 0), were refreshed for `backfill-icons` v5, which is an "always" step. No new words were shipped, so there was no promotion.

## Per script: backfill-icons v5
- Judge chain: 85 → 62 → 22 → 10 → 1 → 0 prompts per link. Errors 0. No validator rejections.
- 15 batch rows needed no prompt: either icons8 returned no candidate or a cached answer resolved them.
- `iconId` is NULL after the round for 3 words. Each fell below the score floor (best 2/5 after 4 judged):
  - **四境**: the editing border glyph shows a UI border, not national borders.
  - **四大**: the fire-hazard sign does not convey the four classical elements.
  - **四大美女**: a generic woman's head does not convey the legendary Chinese beauties, and the geisha was rejected as Japanese.
- 回声 was accepted on "Mountain" and then re-captured once. Its final accept was "Grand Canyon", the classic place to hear an echo.
- Rejected:
  - every "Fantastic Four" superhero logo for 四-words.
  - homograph hits: the Halloween grave, the Yuan currency icon, March the month, Aries, the chess Rook, the Space key, Pug, the Square brand logo, the Germany flag (for 四德), a Receipt (for "slip"), and the Fall/Spring season icons.

## Guardrail evidence
- Reviewed-field check (§5): 0 rows.
- discoverable_without_level: 0.
- The clusterer did not run, so this round cannot have created breakdown-sense drift.

## Content-policy drops
None.
