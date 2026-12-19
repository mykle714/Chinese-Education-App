# Oracle run 2026-12-15T18:37Z (shard 0/2, zh, refresh)

**Ended by:** batch converged (§6c case 1). `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 18:37Z → ~18:55Z | 21.7% → 21.8% | 1 | none |

The reading was flat, which is expected here. It was a small icon-judge round on the Ultra plan, and every answer came through `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T183714Z-shard0-2.sql.gz`. Restore it with `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`.

## Words
- 100 already-discoverable zh rows (客户服务 … 密合), refreshed by `backfill-icons` v5 (an always-run step that is required since 2026-12-13).
- No `--new` words were shipped or promoted.

## Per script: backfill-icons v5
- 149 judge prompts were authored over 5 apply passes (81 + 42 + 15 + 9 + 2). The validator rejected none of them.
- 19 rows produced no judge prompt on export.
- 97 rows now have an icon. 3 are stamped with `iconId` NULL:
  - 客满: best 2/5, and every "full house" or "no vacancy" search returned UI glyphs.
  - 宫位: best 2/5, because only single zodiac signs came back.
  - 宿世: best 1/5.
- icons8 is not deterministic, so 宫城县, 害喜, 容下 and 容受 were each re-captured once. All of them settled.

Sample judgments:
- 家乐福: rejected "Crossroad" (a literal translation of the brand name) and accepted "Supermarket".
- 密切注意: rejected "Watch" (a wristwatch, the wrong sense of *watch*) and accepted "Magnifying Glass".
- 家族树: accepted "Genealogy" at 5/5.

## Guardrails
- `discoverable_without_level` = 0.
- Approved or flagged fields written this round: 0.
- No clusterer ran, so the round cannot have created drift.
- No content-policy drops, and no `⚠ CLUSTER REVIEW` lines.
