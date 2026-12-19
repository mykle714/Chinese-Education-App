# Oracle run 2026-12-15T01:17Z, shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 01:17Z → ~01:50Z | 13.3% → 13.4% | null (no session window reported) | 1 |

The round ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed `0 prompt(s) total across 0 script(s)`.
Flat usage is expected for one icon-judge round of about 190 prompts on Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`, so I did not halt.

## Backup
`server/backups/det-20261215T011710Z-shard0-0117.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`
(Taking this backup pruned shard 1's `det-20261215T010711Z-shard1-2.sql.gz`. KEEP=1 is shared across shards.)

## Words
- Scope: `--discoverable --limit=100 --shard=0/2`, 100 already-discoverable rows, 伏安 … 佛光. The script processed 98 of the 100 rows; the planner reports nothing pending for the other 2.
- Only pending step: `backfill-icons` v5, never stamped on these rows.
- No new words were shipped and nothing was promoted.

## Per script: backfill-icons
- 4 apply links: 98 + 67 + 22 + 6 = 193 judge prompts authored, with 0 validator failures and 0 errors.
- 98 rows processed: 94 linked to an icon and 4 left with `iconId` NULL because no candidate reached the score floor:
  低眉顺眼 (best: a wink), 住海边 (slang; only literal sea waves), 何首乌 (best: hops), 余车 (best: a plain horse).

## Judgment calls worth a look
- 伏法 → Law (2/5)
- 伯母 → Grandmother With A Girl (2/5)
- 伏笔 → Book (2/5)
- 低语 → Speech Bubble (2/5)
- 伯南克 (Bernanke) → Bank (3/5)

## Guardrails
- `discoverable_without_level` = 0.
- Reviewed fields touched = 0 (icons do not write any validatable field).
- Content-policy drops: 0.
