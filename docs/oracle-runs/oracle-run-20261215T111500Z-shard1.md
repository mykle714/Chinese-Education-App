# Oracle run — 2026-12-15T11:07Z → 11:15Z (shard 1/2, zh, unset role → REFRESH)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 11:07Z → 11:15Z | 19.7% → 19.8% | 1 | none |

`five_hour` reads null (no session cap active). The round ended at **§6c case 1, convergence**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
Flat-usage check: +0.1 pt for ~150 short judge answers. That matches every earlier icon round today (0.0–0.1 pt each), and every prompt went through the shard's oracle prompts/answers files, so there is no anomaly.

## Backup
`server/backups/det-20261215T110711Z-shard1-2.sql.gz`. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
(Its KEEP=1 prune deleted shard 0's `det-20261215T105709Z-shard0-2.sql.gz`. This is a known issue.)

## Words
100 already-discoverable rows (口水 … 可望有成, id % 2 = 1). Only `backfill-icons` v5 ran ("always" step, null `iconId` refresh). No `--new` work and no promotion.

## Per script — backfill-icons v5
- Judge chain 75 → 51 → 17 → 5 → 2 → 1 → 0 prompts; Errors 0 on every apply; no validator rejections.
- 4 words were stamped with no candidate on the first pass. 6 rows ended with `iconId` NULL (step complete): 可想像, 可压缩, 可乐定, 可采性, 古里古怪 (every candidate was off-sense: Scary Hand, Archeology, "67"), 古巴比伦 (icons8 kept returning a Babylon 5 ship or a Radio Tower).
- Sample accepts: 口琴 → Harmonica, 古堡 → Castle, 古奇 → Gucci, 古塔区 → Pagoda (via the name's meaning), 古丽 → Rose (Gül = rose), 古尔邦节 → Sheep (Festival of Sacrifice; Ramadan was rejected), 古特雷斯 → United Nations, 可劲 → We Can Do It (flexed arm), 可数集 → Venn Diagram, 可数 → Abacus.
- Sample rejects: 句点 "period" → menstrual Healthcare icon (rejected for the full-stop sense), 口音 → Futurama character, 古典音乐 → Symfony logo, 可数集 → Big Bang Theory.

## Uncertain
- 口头 was re-captured twice for "Speech Bubble" across links (the chain restarted after icons8 returned Toothpaste on a re-search). It resolved to Speech Bubble.
- 口足目 (mantis-shrimp order) → generic shrimp icon. 口风琴 (melodica) → Accordion (a close instrument, not exact).

## Guardrails
§5: discoverable rows without a level = 0. Reviewed-field check (example-sentences ranAt > run start) = 0. Only `iconId` was written. No content-policy drops.
