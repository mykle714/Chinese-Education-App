# Oracle run 2026-12-15T02:57:11Z — shard 0/2, zh refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 02:57Z → 03:05Z | 15% (14.4 precise) → 15% | null (no window reported) | 1 | none |

The round ended under §6c case 1: the planner re-run over this batch's own 100 words (`--shard=0/2 --limit=200`) printed **0 prompt(s) total across 0 script(s)**. Weekly usage stayed flat at the integer level. One small icon-judge round falls within the established burn rate (about 0.2 points per round on this shard), and every answer came from `oracle-answers.shard-0-2.jsonl`. No flat-usage concern.

## Backup
`server/backups/det-20261215T025711Z-shard0-0257.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
The planner (`--discoverable --limit=100 --shard=0/2`) named only `backfill-icons` (v5, an "always" step) for 100 discoverable zh rows, 做文章 … 传道. No row became newly discoverable, and no `--new` work ran.

## Per script: backfill-icons v5
| Link | Judge prompts | Linked | No icon | New prompts |
|---|---|---|---|---|
| export + 1 | 86 | 22 | 0 | 64 |
| 2 | 64 | 47 | 1 | 16 |
| 3 | 16 | 12 | 1 (same word) | 4 |
| 4 | 4 | 1 | 4 (cumulative) | 0 |

That is about 170 judge prompts. The validator rejected no answers.

**Final result:** 96 rows linked to an icon and 4 stamped NULL:
- 传闻证据: best score 2/5, a news icon for hearsay evidence.
- 做为: best score 2/5, a permanent-job badge for "act as".
- 停经: best score 2/5, a plain calendar.
- 传令兵: best score 2/5, rank chevrons.

## Judgment calls / uncertain
- **Rejected as brand homographs:** the Facebook Messenger logo (传令兵), the LINE logo (传输线) and the Flo period-tracker logo (停经).
- 传统医药: rejected hops; accepted mortar and pestle (5/5).
- 传真电报: link 2 accepted a fax candidate, but the re-run search returned a mosque. I rejected the mosque and proposed "fax machine". The row ended up linked.
- 做眉做眼: accepted the Angry emoji as an intent-aware stand-in.
- **Weak accepts (score 3), worth a human glance:**
  - 做鬼 → Ghost
  - 传质 → whisky still
  - 传热学 → thermometer
  - 传奇人物 → Sword in Stone
  - 传说 → Hydra

## Guardrail evidence
- Icons write no validatable field. The reviewed-field check (approve/flag rows whose example-sentence `ranAt` is after the run start) returned **0**.
- `discoverable_without_level` = **0**.
- `backfill-cluster-definitions` did not run, so cross-row drift could not change.

## Content-policy drops
None.
