# Oracle run — 2026-12-15T07:07Z → 07:13Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 07:07Z–07:13Z | 18.4% → 18.4% | not reported (null) | 1 |

Ended by: **convergence** — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat weekly reading: a 100-row icon-judge round costs ~0.1–0.3 points (prior rounds 15.5→18.2%); one flat round is within that noise. Answers came only from `oracle-answers.shard-1-2.jsonl` (every apply consumed authored answers by promptId).

## Backup
`server/backups/det-20261215T070716Z-s12.sql.gz`.
Restore: `gunzip -c server/backups/det-20261215T070716Z-s12.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (分波多工…列王纪下), refreshed for `backfill-icons` v5 (always step). No new words, no promotions.

## Per script
`backfill-icons` v5 — judge chain 90 → 51 → 9 → 3 → 0 prompts, Errors 0 on every apply. 2 rows left with a null `iconId`: 分镜表 (storyboard; candidates exhausted), 切向速度 (icons8 empty).

## Sample judgments
- 分米 (decimeter): rejected Corn (false match on 米) → accepted a ruler (4).
- 切达 (Cheddar): rejected a "Cut" icon (false match on 切) → accepted cheese (4).
- 划拳 (finger-guessing game): rejected a finger-up gesture and Rock Music (homograph on "rock") → accepted a hand (3).
- 列子 (Liezi): rejected a lychee (sound match) → accepted a scroll (3).
- 分班 and 划拳 restarted their chains once on new icons8 variants.

## Guardrails
reviewed_moved 0; discoverable_without_level 0; rows_with_orphaned_sense 0. No content-policy drops. 刑人/刑场 (execution) got neutral stand-ins (death icon, skull).

## Uncertain
Several weak metaphor stand-ins at score 3: 切望→heart, 分当→OK gesture, 分裂主义/分离分子→generic flag, 刑场→skull.
