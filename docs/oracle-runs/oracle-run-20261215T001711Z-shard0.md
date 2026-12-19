# Oracle run 2026-12-15T00:17Z: shard 0/2, zh refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-15 00:17Z → about 01:00Z | 13% → 13% | null (no window reported) | 1 |

The round ended at the §6c convergence gate. `oracle-plan.js --words=<batch> --shard=0/2` printed **"0 prompt(s) total across 0 script(s)."**

The weekly reading stayed flat. That is expected: these were short icon-judge answers across about 200 prompts, the reading is an integer percentage, and every prompt came from the shard's oracle prompts file.

## Backup
`server/backups/det-20261215T001711Z-shard0-refresh.sql.gz` (61M).
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
There were 100 already-discoverable zh rows (交易员 … 人烟). One step was pending on all of them: `backfill-icons` v5 (a required zh step since 2026-12-13). No words were newly promoted.

## Per script: backfill-icons (judge chain, 7 links)
| Link | Prompts answered | Linked | No icon | New prompts |
|---|---|---|---|---|
| export | – | – | – | 79 |
| 1 | 79 | 20 | 0 | 59 |
| 2 | 59 | 37 | 0 | 22 |
| 3 | 22 | 13 | 0 | 9 |
| 4 | 9 | 2 | 4 | 3 |
| 5 | 3 | 1 | 4 | 2 |
| 6 | 2 | 0 | 3 | 3 |
| 7 | 3 | 1 | 5 | 0 |

The validator rejected no answers, and there were 0 errors.

These words were stamped `iconId` NULL because every candidate scored below the floor:
- 交配
- 人五人六
- 人参: icons8 offered only hops and carrot
- 人字洞
- 人民公敌

## Judgment calls / uncertain
- **Rejected:**
  - An adult-streaming brand logo offered for 人字洞.
  - Franchise characters: BMO for 人格化, Brutus for 人民公敌.
  - Brand logos: Wish for 人意.
- **Accepted as clinical:** the healthcare Abortion icon for 人工流产 and 人流手术.
- **Steered to non-sexual imagery:**
  - 交配 → animal pairs (it ended with no icon).
  - 交欢 → friendship (helping hands).
- **Low-confidence accepts, score 3:**
  - 京师 → City Block
  - 交易员 → Stocks
  - 人意 → Hands Rub
  - 人格化 → Robot
  - 人之常情 → Family
- **icons8 search is nondeterministic.** 人格化 and 人字洞 were re-judged on later links even after an earlier accept, because the chain restarts per word. The final apply log reports 人字洞 as "no icon", although the cave candidate was accepted in link 7. Worth a look if 人字洞 should carry the cave icon.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Icons write only `iconId` and the stamp, never a validatable field, so the reviewed-field check does not apply.
- No content-policy drops this round.
