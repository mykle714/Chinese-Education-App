# Oracle run 2026-12-15T05:37Z: shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 05:37Z → 05:44Z | 16.5% → 16.7% | null (no window reported) | 1 |

The run ended on **§6c case 1, the batch converged**. The planner re-run (`oracle-plan.js --words=<batch> --shard=0/2 --limit=200`) printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T053712Z-shard02-0537.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 already-discoverable zh rows (出埃及记 … 分校; the list is in `/tmp/oracle-s02/r0537/batch.txt`). The only pending step was `backfill-icons` v5, which runs on every row (always). No `--new` work was done and nothing was promoted.

## Per script: backfill-icons v5
- I authored 6 apply links: 64 + 45 + 9 + 4 + 1 + 1 = **124 judge prompts**. The validator rejected none of them.
- **62 rows** were linked through a judge accept. The rest of the batch completed without a prompt.
- **2 rows** were stamped `iconId` NULL because they fell below the score floor:
  - 分形 (only a generic graph came back)
  - 分时 (no candidate conveyed time-sharing after 4 were judged)
- icons8 search is not deterministic, so 出没无常, 出神入化 and 出产 each came back with a fresh first-term candidate on a later pass. All three were linked in the end:
  - 出没无常 → Ghost
  - 出神入化 → Magic Wand
  - 出产 → Granary or Production; whichever was written last wins.

## Judgment calls worth a look
- 出卖 → generic **Sell** icon (3/5). This covers the "sell; sell out" senses, but the primary sense "betray" is not pictured. The betrayal and backstab searches turned up nothing usable.
- 出头鸟 → Bird (3/5). This is a literal picture of the idiom.
- 分封 → Castle (3/5); 刀背 → Knife (3/5); 出月子 → Mother (3/5).
- Homograph candidates were rejected, for example Microsoft Publisher, Office 365, the month March, Viking Ship and the A Key.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no reviewed field could move.
- Every answer came from `oracle-answers.shard-0-2.jsonl`. weekly_all rose 0.2 points, which fits a short-answer icon round on Ultra.

## Content-policy drops
None.
