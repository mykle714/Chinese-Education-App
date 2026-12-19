# Oracle run — 2026-12-15T11:47Z → 11:58Z (shard 1/2, zh, unset role → refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 11:47Z–11:58Z | 19.9% → 20.0% | not reported (null) | 1 | none |

Ended by the §6c convergence gate: the planner over the batch's own word list (`--limit=200 --shard=1/2`) printed **0 prompt(s) total across 0 script(s)**.
Usage was nearly flat (+0.1). That fits a round of ~154 short judge prompts and matches prior shard-1 rounds. The oracle path was verified: every prompt was captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T114716Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (吃馆子 … 吊带背心) were refreshed for **backfill-icons v5**, the only pending step. No `--new` words; nothing promoted.

## Per script — backfill-icons
- Judge chain by link: 76 → 59 → 16 → 3 → 0 prompts. Errors 0 on the final pass.
- One transient `fetch failed` on 吃馆子 in link 1 cleared on retry (it then linked to Restaurant).
- 9 words were stamped with a null icon (no acceptable candidate): 各别, 合成语音, 合作化, 合子, 合叶, 合谋, 合江县, 吉事果, 吉百利.
- Notable rejects:
  - Matches on the character 吉 that returned Guitar for 吉事果, 吉大港, 吉贝, 吉达 and 吉鲁巴.
  - Homograph hits: Joint (cannabis) for 合股, Tire Swing for "swing dance", Tank for "tank top", Fit for 合群, Plot (graph) for 合谋, Outer Join for "join hands".
  - Brand logos: United Airlines, Gitlab, Confluence, Unity, Workspace One.
  - Opposites: "No Leather" for 吉莫.

## Sample of accepted pairings
合十 → Pray · 合众国 → USA flag · 吉布提 → Djibouti flag · 吉日 → Clover · 合于 → Puzzle Matching · 合营 → Handshake · 吊审 → Judge · 合情合理 → Scale · 合群 → Friends · 吉利服 → Camo Cream

## Guardrails
Both §5 checks returned 0: discoverable rows without a level, and validator-protected rows touched this run. There were no clustering changes, so there is no orphan risk.

## Uncertain
- Place names have only loose stand-ins: 吉安县/吉州/吉县 → Map, 吉隆/吉隆县 → Mountain, 合肥市/吉林市 → city skyline.
- Some accepts are weak (score 2–3): 吉尼系数 → Poor, 吊带背心 → T-Shirt, 各式各样 → Object glyph, 吉之岛 → Buying (the search restarted after the Supermarket accept).

## Content-policy drops
None.
