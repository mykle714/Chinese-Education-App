# Oracle run — 2026-12-15T07:17Z, shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-15 07:17Z → 07:26Z | 18.5% → 18.5% | null (no window reported) | 1 |

Ended at §6c case 1: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → `0 prompt(s) total across 0 script(s)`.
Flat usage is benign: one ~181-prompt icon-judge round on Ultra lands inside 0.1 pt; every answer came from
`oracle-answers.shard-0-2.jsonl` (export → author → apply), so no halt.

## Backup
The first backup attempt failed: a concurrent deploy restarted `cow-postgres` mid-dump
("terminating connection due to administrator command"; containers came back ~1 min later).
No round work had started. I retried once the DB answered `pg_isready`, and the retry succeeded:
`server/backups/det-20261215T071845Z-s0-refresh.sql.gz` (63 MB).
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
Plan: `--discoverable --limit=100 --shard=0/2`. Only `backfill-icons` (v5, always) was pending, on 100 discoverable rows
(加重 … 劳燕分飞). No new words were promoted.

## backfill-icons
| Link | Prompts authored | Linked |
|---|---|---|
| 1 | 93 | 28 |
| 2 | 65 | 50 |
| 3 | 15 | 7 |
| 4 | 8 | 7 (+1 NULL) |

- 92 rows were linked by the judge. 7 rows were done without a prompt.
- 1 row was stamped `iconId` NULL: **勒** (below the score floor, best 2/5 after 4 judged).
- Validator rejects: 0.

### Weak accepts worth a look
- 动量词 → "Counter" (tally counter), score 2/5.
- 务必 → Important mark (3/5).
- 动能 → Speedometer (3/5).
- 动物油 → Butter (3/5).
- 胜率 → Trophy (3/5).
- 劳埃德 → insurance shield (3/5).

### Sample judgments
- Rejected homographs: 劳力士/劳埃德/劳什子 → "Labor Day" (character homograph), 勒杀/勒维夫 → "Basil",
  劳心 → "Test Tube Rack", 动手动脚 → animal "Paw", 劳动力 → "Air Force Commander".
- Rejected brand logos: Google Pay, Swift, Overwatch, Animal Crossing, Land Rover, freeCodeCamp.

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no approved or flagged field could move.

## Content-policy drops
None. 动手动脚 ("to grope") was given the "fight" sense icon. 动情期 was given Deer (rutting season).
