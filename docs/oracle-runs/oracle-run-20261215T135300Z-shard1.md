# Oracle run 2026-12-15T13:47Z → 13:53Z — shard 1/2 (zh, unset role → REFRESH)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 13:47Z–13:53Z | 20.4% → 20.4% | 1 | none |

`five_hour` reads null on this plan; weekly well under the 90% gate. Flat weekly reading
over a ~250-prompt icon-judge round matches recent rounds (+0.0–0.1/round); the answer
path is the oracle files (prompts captured, `Errors 0`, zeroed usage) — not a concern.
Ended by **§6c case 1**: planner over the batch's own word list (`--limit=200 --shard=1/2`)
printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T134712Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (单用…回事), refreshed for `backfill-icons` v5 (step
`always`, required since 2026-12-13). No new words; nothing promoted.

## Per script
`backfill-icons --lang=zh`: judge chain 92 → 63 → 15 → 4 → 0 prompts; linked 29 + 48 + 11 + 4 = 92;
8 rows resolved without a prompt; `No icon found` 0; Errors 0; no validator rejections.
Three words (嘴巴子, 四声, 回事) re-captured a judge prompt after acceptance because icons8
search is non-deterministic; accepted on the next pass.

## Sample judgments
- 四川省 → Panda (rejected the Scania logo); 四川柳莺 → Bird (rejected Leaf)
- 四分卫 → American Football; 四时 → Four Seasons (rejected the Fantastic Four homonym, which
  icons8 returned for nine 四- words)
- 嘴严 → Top Secret (rejected ZIP archive); 单点 → Menu (à la carte)
- 四子王旗 → Horse (rejected Admob logo, Crown); 四眼田鸡 → Glasses

## Guardrails
Validator-touched check 0; discoverable-without-level 0. No clusterer ran, so no new
cross-row drift is possible.

## Uncertain
Weak but acceptable stand-ins: 单边 → Arrow Up, 单用 → number one, 四声 → AI-generated sound wave,
四舍五入 → Math. No content-policy drops.
