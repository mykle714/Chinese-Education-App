# Oracle run 20261215T043708Z (shard 0/2, zh only)

**Ended by:** convergence. `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | Before | After | Rounds | Park |
|---|---|---|---|---|
| five_hour (null, no window open) | weekly_all 16% | weekly_all 16% | 1 | none |

The weekly reading stayed flat at 16%. That fits a small round: 175 short icon-judge answers, which is under one integer point. Oracle mode is the answer path: prompts went to `oracle-prompts.shard-0-2.jsonl` and answers came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T043708Z-shard02-0437.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
Refresh scope (`--discoverable --limit=100 --shard=0/2`): 100 zh rows, 八带鱼 … 公证人. The planner named one script, `backfill-icons` v5, because these rows' icon stamps were missing or stale. One row was validator-protected and skipped.

No `--new` work and no promotion this round.

## Per script: backfill-icons v5 (judge loop)
| Link | Prompts answered | Linked |
|---|---|---|
| export | 80 captured | |
| 1 | 80 | 16 |
| 2 | 64 | 45 |
| 3 | 19 | 12 |
| 4 | 7 | 0 |
| 5 | 2 | 0 |
| 6 | 2 | 0 |
| 7 | 1 | 1 |

- Totals: 175 prompts answered, 0 errors, 0 validator failures.
- Stamped with iconId NULL (the step is complete):
  - 公合: icons8 had no search match.
  - 公休, 公务, 公府, 公敌, 公民权, 公民义务: the best candidate scored below 3/5 after 4 judged.
- 公伤 resurfaced once (icons8 search is nondeterministic) and was linked → "Bandage" at 3/5.

## For a human to double-check
- **Weak links I accepted:**
  - 公哈 → Wolf (3/5)
  - 八里 → Taipei towers
  - 公听会 → Judge
  - 公设 → Toilet Room ("public facility" sense)
  - 公伤 → Bandage (3/5)
- **Rejected as franchise/brand icons:** Voldemort, Matrix Hunter, Brutus (for 公敌); UNICEF (for 公民权).

## Guardrails
- `discoverable_without_level` = 0.
- Reviewed fields written after the round start = 0. Icons write no validatable field.
- Content-policy drops: 0.
