# Oracle run — 20261215T015500Z (shard 1/2, unset role → REFRESH, zh)

Ended by: **§6c case 1 — batch converged** (`oracle-plan.js --words=<batch>` → `0 prompt(s) total across 0 script(s)`). One round, as instructed.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 01:47Z → 01:55Z | 13.5% → 13.6% | null (not reported on this plan) | 1 | none |

Flat-usage check: +0.1 point for ~189 short icon-judge answers, consistent with recent refresh rounds (0.0–0.1/round). Answer path verified as this session (prompts exported to and answered from the shard's own jsonl files).

## Backup
`server/backups/det-20261215T014711Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (shard id%2=1, range 任期 … 低声), refreshed for **one reason: `backfill-icons` v5 pending** (required zh step since 2026-12-13). No other step was pending. No `--new` work, no promotions.

## Per script — backfill-icons (v5)
| Link | Prompts | Linked | Null-icon | Errors |
|---|---|---|---|---|
| 1 | 98 (2 rows needed no judge) | 25 | 1 | 0 |
| 2 | 72 | 55 | 1 | 0 |
| 3 | 17 | 15 | 1 | 0 |
| 4 | 2 | 2 | 1 | 0 |

Result over the batch: **99 linked, 1 null-icon stamped (布道 — "preacher" search found nothing)**. No validator rejections.

## Sample of authored judgements
- 伊利亚特 the Iliad: rejected "The Weather Channel" (homograph of "the") → proposed *Trojan horse* → accepted Trojan Horse (score 4).
- 休兵 cease fire: rejected "Fire Hazard" (wrong sense of fire) → *white flag* → accepted (4).
- 低热 low-grade fever: rejected "Low Price" tag → *thermometer* → accepted (4).
- 位面 plane (of existence): rejected the airplane homograph → *dimension* → accepted Tesseract (3).
- 伏都教 Voodoo: rejected Church, then a baby's toy doll → *magic* → accepted Halloween "Magic" (3).

## Anything uncertain (score-3 stand-ins worth a glance)
- Place names on country flags rather than the place: 伊伦 (Spain), 伊比利亚 (Spain), 伊斯兰堡 (Pakistan), 伯恩/伯尔尼 (Switzerland), 伊党 (Malaysia flag).
- Generic "City"/"Village" for 伊宁, 伊春市, 伊宁县; Name Tag for personal names 伊里奇, 休伊特, 伯特兰德.
- 伏 → "Hiding" (covers *lie low / hide*, not *lean over*); 低维 → Cube; 低分 → Scorecard; 低空 → Plane.
- icons8 nondeterminism: 伊索 and 伊党 re-surfaced the rejected Frodo / Sailor Moon candidates once after an accept; resolved on link 4 (Fox, Malaysia).

## Guardrail evidence (§5)
- reviewed fields moved: **0** · discoverable without level: **0** · orphaned breakdown senses: **0** (no clusterer run).

## Content-policy drops
None.
