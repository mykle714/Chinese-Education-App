# Oracle run — 2026-12-15T09:57Z, shard 0/2, zh refresh

## Session budget
| Window | weekly_all before | after | five_hour | Rounds | Park |
|---|---|---|---|---|---|
| 2026-12-15 09:57–10:03Z | 19.4% | 19.4% | null | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200` → `0 prompt(s) total across 0 script(s)`.
Flat usage: benign — a ~111-prompt icon-judge round with short JSON answers on Ultra; every answer came from `oracle-answers.shard-0-2.jsonl` (authored this session).

## Backup
`server/backups/det-20261215T095711Z-shard02-0957.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 discoverable zh rows (古地磁 … 史家, the 古/句/可/台/史 run), refreshed because `backfill-icons` v5 (required since 2026-12-13) was unstamped. No other step pending; no `--new` work, no promotions. Cross-row drift: not reported by the planner; no clusterer ran.

## Per script — backfill-icons v5
4 apply links: 61 → 36 → 10 → 4 → 0 prompts (111 answers authored). 0 errors, 0 validator rejections.
Stamped with `iconId` NULL (13): 古字, 句句实话 (below score floor after 4 judged); 可可波罗, 可回收, 可导, 可待因, 可微, 可接受性, 可乐饼, 可行性, 可裂变, 可逆性, 可惊 (no icons8 search match).

## Sample judgments
- Accepted: 史学家/史家 → historian (5); 史前 → Caveman (4); 可决 → Thumbs Up (4); 台胞证 → Passport (4); 台资 → growing money (4); 古琴 → Lyre (3); 古鲁鲁 → Beach Ball (3, rolling object); 可望 → Aspiration (3).
- Rejected homographs: Minecraft character (古字 ×2), MS Word logo (句句实话), Truth Social logo (句句实话), Beer Can (可望), Water Well (可想而知), Capital Omega (台资), Hot Surface (可展曲面), Christmas candle (可丽露), Shrek (史丹佛), Logan/X-Men (古根海姆), scroll-up arrow (古字/古义).

## Worth a human look
- 台独 → generic Flag (3). Politically sensitive word; the icon is neutral, but a reviewer may prefer NULL.
- 可卡因 → No Drugs sign (3).
- District/county place names linked to generic City buildings / Map pin (古塔, 台江区, 句容市, 古田县).

## Guardrails
No validator-protected rows in the batch; reviewed-field writes since run start = 0; `discoverable_without_level` = 0. No content-policy drops.
