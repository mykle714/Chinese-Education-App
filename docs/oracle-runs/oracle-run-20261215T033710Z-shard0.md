# Oracle run 2026-12-15T03:37Z — shard 0/2, zh, refresh

**Ended by:** convergence (§6c case 1) — `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → `0 prompt(s) total across 0 script(s).`

## Session budget
| Window | weekly_all before | after | five_hour | Rounds |
|---|---|---|---|---|
| 03:37Z → 03:44Z | 15.1% | 15.2% | null (no open window reported) | 1 |

Small rise is consistent with a ~150-prompt icon-judge round on Ultra; every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T033710Z-shard02-0337.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
100 already-discoverable zh rows (先天不足 … 免票), refreshed because `backfill-icons` v5 ("always" pending until stamped). No `--new` work, no promotions.

## Per script — backfill-icons v5
| Link | Prompts | Rows processed | Linked | NULL |
|---|---|---|---|---|
| 1 | 78 | 78 | 22 | 1 |
| 2 | 55 | 56 | 40 | 1 |
| 3 | 15 | 16 | 14 | 1 |
| 4 | 1 | 2 | 1 | 1 |

~22 rows linked without a judge prompt (cached/prior decisions). Validator rejections: 0.

## Content sample (judge decisions)
- 光圈 → Aperture (5/5); 光盘 → Compact Disc (5/5); 光能合成 → plant-under-sun (5/5)
- 克维拉 → Bulletproof Vest (4/5, intent "bulletproof vest"); 克隆氏病 → large intestine (4/5)
- 先达 → Wise Old Man (4/5, after rejecting a Google Scholar logo)
- Rejected homographs: Star Wars TIE fighter for 先进, Counter-Strike for 先发制人, Free Fire for 免票, Open Source logo for 先河, dietary Fiber for 光接收器.

## Uncertain / worth a look
- 光是 ("just; solely") → number-1 icon, accepted at score 2 — weak; grammatical word with no natural pictogram.
- 克里米亚 → stamped `iconId` NULL (best 2/5, Kremlin). It printed "no icon" on **every** apply pass (all 4), though the planner shows it complete — the writer may re-process NULL-icon rows in scope each pass; harmless but worth checking.
- 光复会 re-captured a new prompt on link 4 (non-deterministic icons8 search) and was linked to raised fist (3/5).
- Personal names (克劳斯/克莱尔/克莱顿) → generic name-tag icon (3/5).

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no approved/flagged field can have moved.
- Content-policy drops: 0.
