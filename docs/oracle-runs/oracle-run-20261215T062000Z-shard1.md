# Oracle run — 2026-12-15T06:07Z → 06:20Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** §6c case 1 — convergence. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 06:07Z–06:20Z (no five_hour cap reported) | 17.4% → 17.6% | 1 | none |

## Backup
`server/backups/det-20261215T060712Z-s12.sql.gz` (61M).
Restore: `gunzip -c server/backups/det-20261215T060712Z-s12.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (六日战争 … 冠以; 99 distinct word1), refreshed because `backfill-icons` v5 is an "always"/required step they had not yet run. No `--new` work, no promotions.

## Per script — `backfill-icons` v5 (judge prompts only; icons8 HTTP live)
Judge chain 99 → 66 → 15 → 7 → 1 → 0; Errors 0 on every apply. 97 rows linked, 3 left `iconId` NULL (step complete): **典型, 共谋罪, 共产党员**.

## Sample judgments
- 六角星 → rejected *Bahai Star* (nine-pointed) → accepted *Star of David* (5).
- 共同点 → rejected literal *Ground* → accepted *Venn Diagram* (5).
- 共和制/共和政体 → rejected the US GOP elephant → accepted *Parliament* (4); 共和党人 kept the elephant (4).
- 典当/典质 → chess *Pawn* rejected as a homograph twice; settled on *Money Bag* / *Loan* stand-ins (3).
- 再生医学 → *Cherry* (stem homograph) and spreadsheet *Cells* rejected → *DNA* (3).

## Uncertain / for review
- Re-captured from scratch mid-chain (icons8 returned a new variant → new promptId): 六亲, 再犯 (3×), 再临. All eventually linked.
- 共产主义/共产国际 linked to a *Lenin* portrait (3) after icons8 returned only a plain hammer for "hammer and sickle"; a human may prefer null.
- 兵库 → Japan flag (3) and 共和县 → Mountain (3) are loose place-name stand-ins.

## Guardrails
reviewed fields moved since run start: 0 · discoverable_without_level: 0 · rows_with_orphaned_sense: 0 (no clusterer run).
Content-policy drops: 0.
