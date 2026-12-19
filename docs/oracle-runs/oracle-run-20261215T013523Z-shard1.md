# Oracle run — 2026-12-15T01:27Z → 01:35Z (shard 1/2, unset role → REFRESH, zh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| weekly window resetting 2026-12-21T01:00Z (five_hour reported null) | 13.4% → 13.4% | 1 | none |

Ended by **§6c case 1 (convergence)**: `oracle-plan.js --words=<batch>` → `0 prompt(s) total across 0 script(s).`
Flat usage: the integer/precise reading did not move across one small icon-judge round (~190 short JSON answers); the answer path is provably oracle (all prompts captured to `oracle-prompts.shard-1-2.jsonl`, answered from `oracle-answers.shard-1-2.jsonl`, apply printed zero-usage replies). Not treated as an anomaly.

## Backup
`server/backups/det-20261215T012709Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (仙子 … 任所, id % 2 = 1), refreshed for one reason: `backfill-icons` v5 is a required step (since 2026-12-13) and these rows had no stamp. No `--new` work, no promotions.

## Per script — `backfill-icons` (zh), 5 judge links
| Link | Prompts | Linked |
|---|---|---|
| 1 | 89 | 18 |
| 2 | 69 | 48 |
| 3 | 21 | 13 |
| 4 | 8 | 4 |
| 5 | 4 | 4 |

Totals: 87 judge-accepted links this round; 10 rows already resolved at export (no prompt); 3 null-icon stamps: 代指 (no search match), 代言人 (best 2/5), 以利亚 (best 1/5). 0 validator errors.

## Content sample (judge decisions)
- 仙居县 / 仙游县 / 代县 / 任城区: Sheriff (homograph of "county") rejected → Pagoda accepted (score 3, place-in-China stand-in).
- 代人受过: Take Off → Bribery rejected → Goat (scapegoat) accepted.
- 以和为贵 → Yin Yang (4); 以防万一 → Umbrella (4); 以南 → South Direction (5); 令牌环 → network topology (4).
- 以死明志: medical "Dying" icon rejected as grim and off-sense → Loyalty/trust accepted (3).
- 令吉: Guitar (homograph) rejected → Malaysia flag.

## Uncertain / low-confidence (score 3 stand-ins)
仙气 Angel, 任一 Dice, 任安 Iron Age Warrior, 代号 Top Secret, 令爱 Family (icons8 returned a different candidate than the "girl" accepted the link before), 以外 Minus, 以利亚敬 / 以撒 Bible. Several words cycled candidates across links because icons8 search is nondeterministic; all converged by link 5.

## Guardrails (§5)
reviewed-field moved since run start: 0 · discoverable without level: 0 · orphaned breakdown senses: 0 → 0.

## Content-policy drops
None.
