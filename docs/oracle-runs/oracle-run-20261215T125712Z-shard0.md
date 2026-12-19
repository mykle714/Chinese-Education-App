# Oracle run — 2026-12-15T12:57Z → ~13:20Z (shard 0/2, unset role → REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 12:57Z–13:20Z | 20.2% → 20.3% | null (no open window) | 1 |

Ended by: **§6c case 1 (convergence)**. The planner run over this batch's own words (`--limit=200`) printed `0 prompt(s) total across 0 script(s)`.
Flat usage: this round only ran the judge (163 short JSON answers), consistent with today's earlier rounds (0.0–0.1 pt each). Every prompt was captured to `oracle-prompts.shard-0-2.jsonl` and answered from `oracle-answers.shard-0-2.jsonl` by this session.

## Backup
`server/backups/det-20261215T125712Z-shard02-1257.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows, 回护 … 国民党 (id % 2 = 0, the 回/因/固/圈/国 run), refreshed for `backfill-icons` v5 (an "always" step). No new words shipped, so no promotion.

## Per script: backfill-icons v5
- Judge chain: 84 → 61 → 14 → 3 → 1 → 0 prompts per link (163 answers). Errors 0. No validator rejections.
- 16 batch rows needed no prompt (cached answer or no candidate).
- `iconId` NULL after the round: **国民党** only (best 2/5 after 4 judged — a Congo flag, an empty flag, a festive "Party" icon and a plain weather sun were all rejected; icons8 has no KMT emblem).
- 回音 and 回马枪 were re-captured once on the same rejected candidate (nondeterministic search); 回音 closed on "Mountain".
- Weak accepts (score 2–3, metaphors): 固体食物 → Solid Particles (2/5), 因如此/因由/因而 → "domino effect", 国乐 → Pagoda, 国字 → Quill With Ink.
- Rejected homograph hits: Rh-minus for "factor" (因式/因素), Stanley knife for "fixed", Florida/Delaware maps for "state", Manchester United and Amazon Prime for "premier/prime", Star Trek Enterprise, Minecraft character, DC's Atom, camera "Depth Effect" for "cause and effect", a water well for 固若金汤, Guyana flag for 固阳县.

## Guardrail evidence
- Reviewed-field check (§5): 0 rows.
- discoverable_without_level: 0.
- The clusterer did not run, so this round cannot have created breakdown-sense drift.

## Content-policy drops
None.
