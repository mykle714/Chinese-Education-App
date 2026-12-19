# Oracle run 2026-12-15T01:57Z (shard 0/2, zh only, refresh)

**How it ended:** converged (§6c case 1). The planner re-run over the batch printed `0 prompt(s) total across 0 script(s)` (`--words=<batch> --shard=0/2 --limit=200`).

## Budget
| Window | weekly_all before | weekly_all after | five_hour |
|---|---|---|---|
| 2026-12-15 01:57Z → 02:08Z | 13.6% | 13.7% | not open (None) |

Usage rose by 0.1 points during a judge-only icon round. That rise is about what a round this small costs, so the flat-usage check does not apply.

## Backup
`server/backups/det-20261215T015709Z-shard0-0157.sql.gz`. To restore:
`gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Scope
`oracle-plan.js --discoverable --limit=100 --shard=0/2` selected 100 discoverable rows (99 words, 依我看 … 信息图形). The only pending step was **backfill-icons v5** on every row, because it became a required zh step on 2026-12-13. No new words were shipped and none were promoted.

## backfill-icons v5 judge chain
| Link | Prompts answered | Linked | No icon | Next prompts |
|---|---|---|---|---|
| export | – | – | – | 98 |
| 1 | 98 | 30 | 0 | 68 |
| 2 | 68 | 38 | 1 | 29 |
| 3 | 29 | 17 | 2 | 11 |
| 4 | 11 | 8 | 3* | 2 |
| 5 | 2 | 1 | 3* | 1 |
| 6–8 | 1 each | 1 | 3* | 0 |

\* The same three words are re-reported on each pass, so these counts are not new words.

- **iconId NULL** (judge best score was below the floor of 3): 依据, 保力龙, 保护国.
- **No validator errors** on any link.

## Judgment calls worth a human look
- Low-confidence accepts at score 3:
  - 便意 → Toilet
  - 保守党 and 保守主义 → elephant (the US-conservatism symbol)
  - 保户, 保费 and 保险费 → insurance shield
  - 信念 → God
  - 保持器 → Dental Braces
  - 系数 → Math
  - 俗随时变 → theatre mask (culture)
  - 保不住 → "Lost" map marker
  - 保留区 → Native American Chief
  - 保育 → ABC block / Nanny (icons8 returned different candidates across passes)
  - 保级 → Ranking chart
- **保级 took 8 passes** before converging. icons8 kept returning off-topic results: a club logo, the Rocket League logo and a lectern. In the end I accepted a ranking chart at score 3. My score-2 soccer-ball accept was rejected by the script's score floor, as designed.

## Guardrails
- discoverable_without_level = 0.
- Validations-overwrite query: 0 hits (backfill-icons writes no validatable field).
- No content drops under §3c.
