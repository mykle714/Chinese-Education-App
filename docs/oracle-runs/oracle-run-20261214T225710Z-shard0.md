# Oracle run 2026-12-14T22:57:10Z — shard 0/2 (zh, refresh)

Autonomous cron round (`--shard=0/2`, `ORACLE_LANGS=zh`, role unset → `--discoverable` first).
**Ended by:** §6c case 1. Running the planner over the batch's own word list (`oracle-plan.js --words=<batch> --shard=0/2`) printed **"0 prompt(s) total across 0 script(s)."**

## Session budget
| Window | Start | End | five_hour | weekly_all | Rounds |
|---|---|---|---|---|---|
| 1 | 22:57Z | 23:05Z | n/a (None) | 12.1% → 12.2% | 1 |

The weekly reading rose by only 0.1 point. That fits a single icons-judge round: 153 short JSON verdicts. No park was needed, and no flat-usage concern applies.

## Backup
`server/backups/det-20261214T225710Z-shard0-refresh.sql.gz` (61M)
Restore: `gunzip -c server/backups/det-20261214T225710Z-shard0-refresh.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
The batch was 100 already-discoverable zh rows, 不要脸 … 中等, at shard 0 (`id % 2 = 0`). The planner named one step for them: `backfill-icons` v5, which is unstamped or stale on every row. Nothing was promoted, because this was a refresh round.

## Per script: backfill-icons v5 (judge loop only; agent fallback is off under oracle)
| Pass | Prompts answered | Linked | No icon | New prompts |
|---|---|---|---|---|
| export | – | – | 1 | 61 (38 rows needed no prompt) |
| apply 1 | 61 | 11 | 2 | 49 |
| apply 2 | 49 | 25 | 2 | 24 |
| apply 3 | 24 | 6 | 2 | 18 |
| apply 4 | 18 | 8 | 11 | 1 |
| apply 5 | 1 | 0 | 11 | 1 (orphan; its row was already stamped) |

Final DB state (stamped this round): **88 rows linked, 12 with `iconId` NULL**:
不要脸, 中型, 中局, 中国画, 中向性格, 世界经济, 不齿, 不识一丁, 不送气, 中法战争, 不灵, 中径.
Each NULL row is stamped v5 (`oracle:true`) because it fell below the score floor or used up its attempts, and that completes the step. 不齿 ended NULL even though its last answer accepted an "Angry" icon. It probably hit the attempt cap (not verified).

## Judgment samples
- **Rejected:** brand and homograph hits, namely Medium logo, Chess.com, Yahoo, Ring, Wombo, Counter-Strike, Cylon, Pokémon, Khanda, and a makeup brush. Also rejected: "Naked" for 不要脸 ("shameless").
- **Accepted as weak metaphors:** 中港 → Hongkong Dollar (score 3), 世卫 → WHO (5), 中提琴 → viola (5).
- **For a human to check:** 中港, which links through a currency icon. Also the NULL rows, which may deserve a better icon from a non-oracle agent-fallback pass.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Validator-guard query (example-sentences `ranAt` > run start joined to approve/flag validations) = 0. This round wrote no validatable field.
- Rows outside the batch stamped `backfill-icons` this round on shard 0: 0. Last round's unscoped-apply incident did not recur, because `icx.shard-0-2.sh` refuses an empty word list.
- No cluster-review flags, no A1.5 decisions, no content-policy drops.
