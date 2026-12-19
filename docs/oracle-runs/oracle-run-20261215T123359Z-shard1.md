# Oracle run — 2026-12-15T12:27Z → 12:34Z (shard 1/2, unset role → REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 12:27Z–12:34Z | 20.1% → 20.1% | null (no open window) | 1 |

Ended by: **§6c case 1 (convergence)**. The planner run over this batch's own words (`--limit=200 --shard=1/2`) printed `0 prompt(s) total across 0 script(s)`.
Flat usage: one small judge-only round (~170 short JSON answers), consistent with earlier rounds today (+0.0–0.1 per round). The answer path is provably this session's: prompts were captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`, and no Anthropic calls ran in live mode.

## Backup
`server/backups/det-20261215T122710Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows, 名相 … 味之素 (id % 2 = 1), were refreshed for `backfill-icons` v5 (an "always" step). No new words were shipped, so there was no promotion.

## Per script: backfill-icons v5
- Judge chain: 92 → 58 → 13 → 4 → 1 → 0 prompts per link. Errors 0. No validator rejections.
- 8 batch rows needed no prompt (the icons8 search returned no candidate, or a cached answer resolved them).
- `iconId` NULL after the round: **吸音** (sound-absorbing). Its candidates were exhausted: acoustic foam, soundproof, noise reduction, earmuffs.
- Sample accepts: 名号→Name, 名酒→Wine And Glass, 向心力→Orbit, 吸地→Vacuum Cleaner, 吸血→Mosquito, 吸血者→Vampire, 告别→Waving Hand, 告密者→Spy, 周书→History Book, 周转→Cash Flow, 味之素→Seasoning, 君权→Crown, 吸口→Octopus.
- Typical rejects were homographs: straw→farming hay, draw→sketching, Coma→Dead, informer→Information, well known→Well, prime minister→Amazon Prime, and county→Sheriff (3×).

## Guardrail evidence
- Reviewed-field check (§5): 0 rows.
- discoverable_without_level: 0.
- The clusterer did not run, so this round cannot have created breakdown-sense drift.

## Uncertain
- 吸虫 (fluke): the chain restarted mid-run. icons8 re-search dropped earlier tried terms, and the word was finally linked via "tapeworm".
- 向东 was linked to "Compass Rose", a generic stand-in for a direction.

## Content-policy drops
None.
