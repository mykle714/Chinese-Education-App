# Oracle run — 2026-12-15T10:17Z, shard 0/2, zh refresh

## Session budget
| Window | weekly_all before | after | five_hour | Rounds | Park |
|---|---|---|---|---|---|
| 2026-12-15 10:17–10:27Z | 19.5% | 19.5% | null | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` → `0 prompt(s) total across 0 script(s)`.
Flat usage: benign — a ~173-prompt icon-judge round with short JSON answers on Ultra, consistent with the previous two rounds (19.3→19.3, 19.4→19.4); every answer came from `oracle-answers.shard-0-2.jsonl` (authored this session).

## Backup
`server/backups/det-20261215T101708Z-shard02-1017.sql.gz` (61M) — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 discoverable zh rows (史实 … 合义复词, the 史/叶/司/吃/各/合 run), refreshed because `backfill-icons` v5 (required since 2026-12-13) was unstamped. No other step pending; no `--new` work, no promotions. No clusterer ran, so no new cross-row drift.

## Per script — backfill-icons v5
Export 83 prompts (2 rows stamped NULL with no search match), then 7 apply links: 55 → 20 → 10 → 3 → 1 → 1 → 0 new prompts (~173 answers authored). 0 errors, 0 validator rejections. Result: 90 linked, 10 NULL.
- Stamped NULL (10): 司马, 吃刀, 吃豆人, 各有千秋, 合称, 史莱姆 (below the score-3 floor after 4 judged attempts); 合川区, 合江 (below floor); 合取, 合理性 (no icons8 match).
- Authoring correction: three link-1 answers re-proposed already-tried `nextSearchTerm`s (史莱姆 "slime", 吃味 "jealous", 吃豆人 "pacman"); replaced before apply with "green goo", "envy", "arcade game" (last-line-wins).
- 吃不消 and 吃刀 each re-captured their first candidate once (nondeterministic search); both closed within the round.

## Sample judgments
- Rejected homographs: bear (吃不住/吃苦), beer can (吃得消), "Joint" drug icon (合击/合演), Microsoft Word logo (合成词/合义复词), Suriname flag (司马), Just Eat logo.
- Weak accepts at score 3: 史实 → Museum, 司马法 → Open Book, 合理 → Justice Scale, 合数 → Multiplication.
- 吃奶 → Breastfeeding (clinical; not a §3c drop).

## Worth a human look
- 吃豆人 (Pac-Man) ended NULL: icons8 only surfaced off-target arcade/brand art the judge would not pass.
- The score-3 accepts above are generic concept icons; a reviewer may prefer NULL for 史实/司马法.

## Guardrails
No validator-protected rows in the batch; reviewed-field writes since run start = 0; `discoverable_without_level` = 0. No content-policy drops.
