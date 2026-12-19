# Oracle run 20261215T045517Z — shard 1/2, zh, refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-15 04:47Z → 04:55Z | 15.7% → 15.8% | 1 | none |

five_hour was null (no window open). Ended by §6c case 1: planner `--words=<batch> --limit=200 --shard=1/2` → **0 prompt(s) total across 0 script(s)**. Usage rose slightly; answer path provably local (all prompts captured to and answered from the shard-1-2 jsonl files).

## Backup
`server/backups/det-20261215T044710Z-s12.sql.gz` (61M). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
100 already-discoverable rows refreshed (planner `--discoverable --limit=100 --shard=1/2`, reason: backfill-icons v5 "always"/pending), 光明节 … 内八字脚. No `--new` work, no promotions.

## Per script — backfill-icons (judge prompts only)
| Link | Prompts | Linked after apply | Errors |
|---|---|---|---|
| 1 | 85 | 12 | 0 |
| 2 | 73 | 45 | 0 |
| 3 | 28 | 19 | 0 |
| 4 | 8 | 3 | 0 |
| 5 | 1 | 0 | 0 |

Result: 93 linked, 7 stamped with `iconId` NULL — 儿化, 光照度 (icons8 returned nothing), 光追, 克林姆, 克里木, 免不得, 入口就化. No validator rejections.

## Sample judgments
- 光明节 ← "Hanukkah" (Culture/Israel), accepted 5.
- 光荣 ← "laurel wreath" stand-in, accepted 4.
- 入道 ← "yin yang" (Culture/China), accepted 4.
- 克林顿 ← "usa flag" stand-in after Kremlin/Trump rejections, accepted 3.
- 入关学 ← "great wall" (Shanhai Pass namesake), accepted 3.
- Rejected homograph hits: Magneto (光磁), Bow Tie / Bow Cupid (免礼), Dietary Fiber (光发送器), Black Widow (克里木).

## Uncertain / for a human
- Name and place stand-ins accepted at score 3 (flag/map pin/name tag): 克勒→Germany flag, 克林顿→USA flag, 光泽县/克莱蒙特→map pin, 克莱/克劳德→name tag. These are weak memory cues by design.
- 克劳德 re-captured 3× because icons8 rotates Clawd mascot variants for the search "Claude"; it settled on the name tag.

## Guardrails
§5: reviewed_moved 0; discoverable_without_level 0; rows_with_orphaned_sense 0 (unchanged). No validatedClause exclusions relevant (icons are not a validatable field).

## Content-policy drops
0.
