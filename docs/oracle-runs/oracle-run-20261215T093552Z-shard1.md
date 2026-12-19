# Oracle run — 2026-12-15T09:27Z → 09:36Z (shard 1/2, zh, unset role → REFRESH)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 09:27–09:36Z | 19.2% → 19.3% | null (no window open) | 1 | none |

Ended by **§6c convergence**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
The weekly reading rose 0.1 points, which is in line with earlier icon rounds. The answer path was oracle-only: every prompt was captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T092710Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
There are 100 already-discoverable rows (千方百计 … 南山区, id%2=1). Each was refreshed because `backfill-icons` v5 is an "always" required step. No new words were promoted. 99 of them now have an `iconId`. One is stamped with NULL: 半月板, where icons8 returned no candidate, so no prompt was produced.

## Per script
`backfill-icons` (v5): judge chain 98 → 56 → 23 → 5 → 1 → 0. There were 183 answers in total, with 0 validator failures and 0 errors.
- There was a process slip on link 1. After apply I deleted the prompts file and re-exported, but export only captures the *first* judge prompt of each word, so the second-link prompts that apply had captured were lost. I re-ran apply to recapture them. Nothing was written incorrectly. The correct link loop is: delete the prompts file → apply → author the unanswered prompts → repeat.
- icons8 nondeterminism restarted a few chains mid-round (半大, 半失业, 半脱产 came back with earlier search terms). Each was judged again on the candidate actually shown.

## Sample judgments
- 千里马: rejected "Police Fine" (a homograph) and "Kilometer Stone"; linked to Horse.
- 升压剂: rejected the secret-agent "Agent" homograph; linked to Sphygmomanometer (blood pressure).
- 半流食 / 半无限: rejected "Semi Truck" twice (a homograph); linked to Porridge / Infinity.
- 半打 → Egg Carton; 半开半关 → Door Ajar; 半表半里 → a figure in a doorway.
- 南宫: rejected "Uterus"; linked to Palace.

## Guardrail evidence
- discoverable_without_level = 0
- reviewed_touched (backfill-icons ranAt > 09:27Z) = 0
- The breakdown-orphan check does not apply: this round ran no clustering.

## Uncertain
- 半大 → T-Shirt (score 2). The aim was a clothing size, but the icon is just a shirt.
- 半数以上 → Upload arrow (score 2) and 南北极 → Bear (score 2). Both are weak metaphors.
- The county headwords 千阳县 / 南丹县 / 南城县 → a generic Map Pin (score 3).

## Content-policy drops
None.
