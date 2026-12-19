# Oracle run — 2026-12-15T20:27Z → 20:34Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 20:27Z–20:34Z (five_hour not reported on this plan) | 22.2% → 22.3% | 1 | none |

Ended at §6c case 1: planner `--words=<batch> --limit=200 --shard=1/2` printed **0 prompt(s) total across 0 script(s)**.
Usage rose 0.1 point over a 188-prompt icon-judge round (short JSON verdicts); answer path is the oracle files (`oracle-prompts.shard-1-2.jsonl` → `oracle-answers.shard-1-2.jsonl`).

## Backup
`server/backups/det-20261215T202712Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T202712Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows, refreshed for `backfill-icons` v5 (always step): 宿处 … 实根 (odd ids). No `--new` words; nothing promoted.

## Per script
`backfill-icons` (v5): judge prompts 98 → 71 → 13 → 3 → 2 → 1 → 0 (188 authored). Linked 98 through the judge loop; 0 "no icon"; 0 errors; 0 validator rejections.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Approved/flagged validation rows touched this round = 0 (icons write no validatable column).
- No cluster step ran, so this round cannot have created breakdown-sense drift.

## Sample decisions
- 密封 "to seal up": Seal (the animal) rejected → **Envelope** (4).
- 密语 "code word": Microsoft Word logo rejected → **Top Secret folder** (4).
- 富时 "FTSE": Mount Fuji (sound-alike) rejected → **Stock Market chart** (4).
- 寒战 "shiver": Shaver rejected → Ice drink rejected → **Cold** weather glyph (4).
- 寒武爆发 "Cambrian explosion": military Explosion rejected → Oil Industry rejected → **Trilobite** (4).
- 富兰克林 "Franklin": Kremlin, then a generic Father glyph, rejected → **Kite** (3, for the kite experiment).
- 富贵寿考 "wealth and longevity": Noodles rejected → **Peach** (4, the longevity peach).
- 实根 "real root (of a polynomial)": tree Root rejected → **Square Root** (5).

## Uncertain / worth a look
- Because icons8 search is non-deterministic, 实心皮球 "medicine ball" offered Tennis Player and Beach Ball again and again before settling on **Dumbbell** (3), which is a weak stand-in. 富里 settled on **Island** (3) after Taiwan searches returned only a blank flag.
- Chinese counties, districts and the former 察哈尔 province were mapped to the **China flag** (the convention from earlier rounds).

## Content-policy drops
None.
