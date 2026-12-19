# Oracle run — 2026-12-15T11:27Z → 11:32Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 11:27Z–11:32Z | 19.8% → 19.8% | not reported (null) | 1 | none |

Ended by the §6c convergence gate: the planner over the batch's own word list (`--limit=200 --shard=1/2`) printed **0 prompt(s) total across 0 script(s)**.
Flat usage: the round was small (~136 short judge prompts), consistent with prior shard-1 rounds (+0.0–0.1 per round). Oracle path verified: every prompt was captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T112711Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (可决率 … 吃青春饭), refreshed for **backfill-icons v5** (the only pending step). No `--new` words; nothing promoted.

## Per script — backfill-icons
- Judge chain by link: 80 → 47 → 7 → 2 → 0 prompts. Errors 0 on the final pass.
- Transient icons8 `getIconById HTTP 500` errors on links 1–2 (可编程, 可读, 台式电脑, 台菜, 吃鸡, 可逆) cleared on retry.
- 3 words stamped with a null icon (no acceptable candidate): 可解, 可知论, 吃白食.
- Notable rejects: literal or sound-alike misreads of 吃/台/司 (Just Eat logo, Desk, Driver, Horse for 司马), brand logos (PlayStation, LINE, Land Rover, Google Scholar, Free Fire), and for 吃豆腐 a "Take Off" clothing icon and then a "Sex Offender" icon (accepted Wink/flirt instead).

## Sample of accepted pairings
可调 → Wrench · 吃草 → Cow · 史瓦帝尼 → Eswatini flag · 吃灰 → Dust · 吃土 → Empty Pockets · 司法人员 → Judge · 吃不服 → Stomach Pain · 吃枪药 → Angry · 史特劳斯 → Violin · 台积电 → Microchip

## Guardrails
§5 checks all returned 0: discoverable rows without a level, and validator-protected fields written this run. There were no clustering changes, so no orphan risk.

## Uncertain
The person-name entries (史密斯 → Name Tag, 司马光 → Book, 司马谈 → historian) are only loose stand-ins. 吃软饭 → Rice Bowl and 吃货 → Spaghetti are weak but acceptable (score 3).

## Content-policy drops
None.
