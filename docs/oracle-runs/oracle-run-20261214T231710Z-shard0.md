# Oracle run 2026-12-14T23:17:10Z — shard 0/2 (zh, refresh)

Autonomous cron round (`--shard=0/2`, `ORACLE_LANGS=zh`, role unset → `--discoverable` first).
**Ended by:** §6c case 1. Running the planner over the batch's own word list (`oracle-plan.js --words=<batch>`) printed **"0 prompt(s) total across 0 script(s)."**

## Session budget
| Window | Start | End | five_hour | weekly_all | Rounds |
|---|---|---|---|---|---|
| 1 | 23:17Z | ~23:45Z | n/a (None) | 12.3% → 12.5% | 1 |

The weekly reading rose by 0.2 points over 166 short judge verdicts. That is in line with the previous round, so no flat-usage concern applies and no park was needed. The Fable `weekly_scoped` limit read 0%.

## Backup
`server/backups/det-20261214T231710Z-shard0-refresh.sql.gz` (61M)
Restore: `gunzip -c server/backups/det-20261214T231710Z-shard0-refresh.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
The batch was 100 already-discoverable zh rows, 中级 … 乘法表, all at shard 0. The planner named one step for them: `backfill-icons` v5. Nothing was promoted, because this was a refresh round. `check-manifest-sync` reported every version in sync.

## Per script: backfill-icons v5 (judge loop only; agent fallback is off under oracle)
| Pass | Prompts answered | Linked | No icon | New prompts |
|---|---|---|---|---|
| link 1 | 82 | 20 (+18 rows kept their existing icon) | 0 | 62 |
| link 2 | 62 | 44 | 0 | 18 |
| link 3 | 18 | 14 | 0 | 4 |
| link 4 | 4 | 3 | 1 | 0 |

Final DB state: **99 rows linked, 1 with `iconId` NULL**. The NULL row is 主因 ("main reason"). It fell below the score floor after it had tried the terms main reason, question mark, cause and effect, reason, 主因 and domino. It is stamped v5, which completes the step.

## Judgment samples
- **Rejected:**
  - A celebrity face (Putin) for 主席.
  - Hops for 中医/中西医.
  - An atom-editor logo for 主编.
  - A "Banana Ride" for 乘坐.
  - A camera depth effect and a no-GMO label for 主因.
  - A gymnastics balance pose for 中间派.
  - Gaming and brand logos throughout.
- **Accepted as metaphors:**
  - 中医/丹方/中西医 → mortar and pestle
  - 中兴 → bullish chart
  - 主使 → puppet (3)
  - 中间派 → scales (3)
  - 主编 → newspaper (3)
  - 久别 → waving hand (3)
  - 之至 → maxed speedometer (3)
  - 主销 → car (2, weak)
- **For a human to check:**
  - 主销 ("kingpin", the steering part) is linked to a generic car icon, which is weak.
  - 主因 ended with no icon.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Rows outside the batch stamped `backfill-icons` since the round started: 0.
- Every apply ran with a non-empty `--words=`, because `cycle.sh` guards against an empty list.
- This round wrote no validatable field.
- No cluster-review flags, no A1.5 decisions, no content-policy drops.
