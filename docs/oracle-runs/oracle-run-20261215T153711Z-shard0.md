# Oracle run 2026-12-15T15:37Z — shard 0/2, zh, refresh (`--discoverable`)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no window open (null) | weekly_all 20.9% → 20.9% | 1 | none |

The round ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed **0 prompt(s) total across 0 script(s)**.
The usage reading stayed flat. That is benign: this was a small icon-judge round (130 short JSON answers) on the Ultra plan. Every answer was authored into `oracle-answers.shard-0-2.jsonl` and replayed through `BACKFILL_ORACLE=apply`.

## Backup
`server/backups/det-20261215T153711Z-shard0-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
The batch was 100 already-discoverable rows (大圆 … 大盘鸡, the 大 run). The only pending step was `backfill-icons` v5, which runs "always". No rows were promoted. Cross-row drift was 0 corpus-wide on both probes.

## Per script: backfill-icons (v5)
| Pass | Prompts | Linked |
|---|---|---|
| 1 | 74 | 29 |
| 2 | 43 | 32 |
| 3 | 11 | 9 |
| 4 | 2 | 1 |

In total, 130 answers were authored and there were 0 errors. 26 rows produced no judge prompt on export.

**No icon (iconId NULL):**
- 大棒: a baton was judged 2/5, and two "club" searches both returned the Diners Club logo.
- 大比目鱼: the only candidate was a shark (2/5), and the follow-up "flatfish" search found nothing new.
- 大洋龙: the only candidate was an onion, a homograph hit on 洋.

**Re-captured by non-deterministic search:** 大洋 (accepted Ocean again) and 大灯 (accepted on a car icon after one more hop).

## Judge calibration (sample)
- **Rejected as homographs:** Great Britain flag for 大山雀/大张旗鼓, Third Place Ribbon for 大小三度, the computer Shift key for 大夜班, the Power button for 大权, District of Columbia for three districts, Summer Landscape for 大夏, Gas Station for 大油, Aang for 大安, Big Box Store for 大棒/大户/大环境, and a sales Promotion tag for 大用.
- **Accepted as metaphors at score 3:** an earth globe for 大圆, a route for 大地线, ruins for 大夏/大梁, a white flag for 大败, a sword for 大敌当前, a magnifying glass for 大有文章, a proud lion for 大模大样, a pagoda for 大清帝国, a king piece for 大宝 (throne), and butter for 大油 (lard).

## Guardrails
- §5 discoverable_without_level: 0.
- Reviewed-field writes since the round start: 0.
- No clustering was run this round.
- No content-policy drops.

## Uncertain
- 大油 → Butter (3/5) is a near stand-in for lard, not the thing itself.
- 大宝 → King chess/gaming piece (3/5) is accepted for "throne" after three chair-type searches missed.
