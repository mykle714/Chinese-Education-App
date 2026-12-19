# Oracle run 2026-12-15T02:37Z (shard 0/2, zh only, refresh)

**How it ended:** converged (§6c case 1). Re-running the planner over the batch (`--words=<batch> --shard=0/2 --limit=200`) printed `0 prompt(s) total across 0 script(s)`.

## Budget
| Window | weekly_all before | weekly_all after | five_hour |
|---|---|---|---|
| 2026-12-15 02:37Z → ~03:05Z | 14.0% | 14.2% | not open (None) |

Usage rose 0.2 points, which is normal for an icon-judge-only round. All answers came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T023710Z-shard0-0237.sql.gz`. To restore:
`gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Scope
`oracle-plan.js --discoverable --limit=100 --shard=0/2` selected 100 discoverable rows (借宿 … 做掉). The only pending step was **backfill-icons v5**. No new words were shipped or promoted.

## backfill-icons v5 judge chain
| Link | Prompts answered | Linked | Next prompts |
|---|---|---|---|
| export | – | – | 98 |
| 1 | 98 | 14 | 84 |
| 2 | 84 | 46 | 37 |
| 3 | 37 | 24 | 11 |
| 4 | 11 | 4 | 3 |
| 5 | 3 | 1 | 1 |
| 6 | 1 | 0 | 1 |
| 7 | 1 | 0 | 0 |

Final state of the batch: **91 rows linked, 9 rows `iconId` NULL**, 0 validator errors.
- **iconId NULL** (best judge score below the floor of 3): 借指, 借端, 假山, 假正经, 假证件, 假造, 假阳性, 偏利共生, 偏离.
- icons8 search was nondeterministic for several words: 假日, 假意, 假善人, 做作, 借端 restarted their chains from the first search term on a later link. 借端 took 5 prompts before it hit the floor.

## Judgment calls worth a human look (accepts at score 3)
- 做小 (to be a concubine) → empress figure. 假座 → Restaurant. 偏安 → Castle.
- 假球 (match-fixing) → Soccer Ball. 假动作 (feint) → Basketball. 偏黄 (yellowish) → Color Swatch.
- 假大空 → Speech Bubble. 值得一提 → Speech Bubble. 值班 → Office.
- 假借义 → Quill With Ink. 偏关 (county) → Map. 借东风 → Wind.
- 偏要 → Donkey (stubbornness). 偏激 → Megaphone.

## Guardrails
- discoverable_without_level = 0.
- backfill-icons writes no validatable field, so no approved or flagged field could move.
- No content was dropped under §3c.
