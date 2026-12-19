# Oracle run 2026-12-15T13:37Z — shard 0/2, zh, refresh (`--discoverable`)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no window open (null) | weekly_all 20.4% → 20.4% | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` → **0 prompt(s) total across 0 script(s)**.
Flat usage: this was a small icon-judge round (163 short JSON answers) on the Ultra plan. Every answer was authored into `oracle-answers.shard-0-2.jsonl` and replayed by `BACKFILL_ORACLE=apply`, so the flat reading is benign.

## Backup
`server/backups/det-20261215T133709Z-shard0-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
There were 100 already-discoverable rows (土方工程 … 地脉, the 土/在/地 run). The only pending step was `backfill-icons` v5, which is flagged "always". No row was newly promoted.

## Per script: backfill-icons (v5)
| Pass | Prompts | Linked |
|---|---|---|
| 1 | 84 | 28 |
| 2 | 55 | 39 |
| 3 | 16 | 8 |
| 4 | 8 | 6 |

That is 163 answers authored and 0 errors. Of the 100 rows, 16 had no judge prompt because their search hits were cached or there were none.
**No icon (iconId NULL):**
- 土猪 (aardvark): only a pig was judged, and the "anteater" follow-up search found no candidate.
- 地支 (earthly branches): best score 2/5 after 4 candidates.
- 地方戏曲 (local opera): icons8 returned the Opera **browser** logo for three different searches.

## Judge calibration (sample)
- **Rejected as homographs:** Earthworm for 土方工程, Blockly Turquoise for 土耳其石, Office 365 for 在朝, a gift "Present" for 在场, Hockey Field for 地球磁场, Telephone Pole for 地理极, Battery Level for 地级, the Party (celebration) icon for 地委, Opera browser ×3, and the planet Earth for 地线 (electrical earth).
- **Accepted as metaphors at score 3:** bulldozer for 土方工程/土石方, a chain for 在所难免, a protester for 在野, a planted flag for 地盘, a thermometer for 地步, a compass for 地脉, and a country farmer for 土气/土头土脑.

## Guardrails
- §5 discoverable_without_level: 0.
- Reviewed-field writes since the round start: 0.
- No clustering was run this round, so there is no change to the drift count.
- No content-policy drops.

## Uncertain
- 土耳其: pass 1 rejected the first hit because it could have been the bird. The "Turkey flag" search then linked the flag, which is the intended sense.
