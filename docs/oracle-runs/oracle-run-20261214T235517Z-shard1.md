# Oracle run 2026-12-14T23:47Z → 23:56Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-14 23:47Z–23:56Z | 12.7% → 12.8% | n/a (null) | 1 |

The round ended at §6c case 1: the planner over the batch, `--shard=1/2`, printed **0 prompt(s) total across 0 script(s)**. Weekly resets at 2026-12-21T01:00Z, and the crontab caps it at 90%.

## Backup
`server/backups/det-20261214T234712Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
These 100 already-discoverable zh rows were refreshed because `backfill-icons` v5 is a required step and was missing on them:
中站区,中等教育,中纪委,中组部,中美,中老年,中考,中耳炎,中联办,中听,中台,中卫市,中西,中试,中财,中转,中转站,中办,中选,中都,中医学,中间,中风,中魔,丹,丹参,丹尼,丹尼尔,丹巴,丹布朗,丹心,丹沙,丹田,丹凤,丹凤眼,丹麦,主,主人公,主任,主力,主力军,主动脉,主和派,主唱,主场,主妇,主子,主导,主导权,主席国,主席台,主干网络,主序星,主从,主意,主打歌,主持人,主播,主教座堂,主旋律,主日,主楼,主机名,主次,主法向量,主演,主球,主管,主管机关,主见,主观主义,主语,主谋,主办,主办权,主队,主题公园,主题乐园,主显节,主体,主麻,久之,久假不归,久治县,久病,久病成医,久经,久而久之,久负盛名,久远,之,之上,之外,之字路,之类,乘人之危,乘便,乘务,乘胜,乘势

## Per script: backfill-icons (v5)
| Link | Prompts | Linked | Next-link prompts |
|---|---|---|---|
| export | 72 | 0 (2 no-icon) | 72 |
| apply 1 | 72 | 16 | 56 |
| apply 2 | 56 | 42 | 13 (3 no-icon) |
| apply 3 | 13 | 8 | 5 |
| apply 4 | 5 | 5 | 0 |

At the end, 97 rows had an icon linked and 3 rows were stamped with `iconId` NULL because icons8 had nothing. No row was rejected by the validator.

An operator slip: the first attempt at apply 2 ran with two answers missing (久而久之 and 久负盛名). The answer writer refused to write anything, so all 56 prompts errored as unanswered. No DB writes happened. I added the two answers and re-ran it.

## Low-confidence picks (judge score 3, stand-in intents) — worth a human look
中纪委 → Inspection · 中组部 → Organization · 中听 → Headphones · 中都 → Pagoda · 主动脉 → Vein · 主谋 → Plan · 久经 → Experience · 久负盛名 → Award · 久远 → Sand Timer · 丹凤眼 → Eye · 主显节 → Star

Sample rejections:
- 中都 "Wedding Day": unrelated
- 主席台 "Chief Skin Type 1": unrelated; re-searched as "podium" and accepted
- 主动脉 "Hypertension": blood pressure, not the aorta

## Guardrails
- discoverable_without_level = 0
- No approved or flagged validated field was written (0 rows).
- Breakdown orphan drift = 0.
- No rows were promoted (refresh round). No content-policy drops.
