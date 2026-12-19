# Oracle run 2026-12-15T03:57Z — shard 0/2, zh, refresh

**Ended by:** convergence (§6c case 1). `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | weekly_all before | after | five_hour | Rounds |
|---|---|---|---|---|
| 03:57Z → 04:05Z | 15.2% (16% integer) | 16% | null (no open window reported) | 1 |

Every answer came from `oracle-answers.shard-0-2.jsonl`, and the reading moved by about the same amount as earlier icon rounds.

## Backup
`server/backups/det-20261215T035711Z-shard02-0357.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
100 already-discoverable zh rows (免职 … 全休). They were refreshed because `backfill-icons` v5 was pending. No `--new` work and no promotions.

## Per script: backfill-icons v5
| Link | Prompts answered | Rows processed | Linked | NULL |
|---|---|---|---|---|
| export | 87 captured (13 rows needed no prompt) | — | — | — |
| 1 | 87 | 87 | 17 | 0 |
| 2 | 70 | 70 | 49 | 1 |
| 3 | 20 | 21 | 11 | 1 |
| 4 | 9 | 10 | 6 | 3 |
| 5 | 1 | 4 | 1 | 3 |

There were 187 judge prompts in total and 0 validator errors. Three distinct rows were stamped with `iconId` NULL because no candidate reached the score floor:
- 入神: neuron, 1/5
- 入月: app logo, 2/5
- 内飞地: map marker, 2/5

These NULL rows reprint "no icon" on every pass. This matches the 克里米亚 observation in the previous shard-0 report, where the writer re-visits NULL rows that are in scope.

## Content judgments
- I rejected icons from the icons8 "Erotic" category that came up for 内衣, 内观 and 内政部长. 内衣 then got a neutral bra icon from the Clothing/Underwear category (4/5). No content-policy drops.
- I accepted 入托 → ABC Block (3/5, intent "kindergarten") on the final link.

## Uncertain / worth a look
These were weak accepts:
- 内陆 → real-estate "inland" glyph (2/5)
- 内中 → box (2/5)
- 内积 → math glyph (2/5)
- 入海口 → river (3/5)
- 入团 → scarf (3/5)

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no approved or flagged field can have moved.
- Content-policy drops: 0.
