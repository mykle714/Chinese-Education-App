# Oracle run 2026-12-15T15:07Z → 15:20Z (shard 1/2, zh, unset role → refresh)

**Ended by:** batch converged — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before | after | Rounds | Park |
|---|---|---|---|---|
| 15:07Z–15:20Z | 20.7% | 20.8% | 1 | none |

five_hour was null (no session window reported). Reading nearly flat — normal for an icons-only round; prompts/answers verified in the shard's own oracle files.

## Backup
`server/backups/det-20261215T150709Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
100 already-discoverable rows (地拉那 … 城里人), refreshed for `backfill-icons` v5 (version-stale / "always" step). No new words, no promotions.

## Per script
- **backfill-icons** (`scripts/backfill/backfill-icons.js --lang=zh`): judge chain 82 → 47 → 13 → 7 → 0 = 149 prompts authored, Errors 0, no validator rejections.
- Stamped with `iconId` NULL (no acceptable icon after search chain): 埃里温, 地震仪, 埃因霍温, 地黄, 坦白.

## Sample judgments
- 地雷: "Land Rover" logo rejected → "mine explosive" → Explosive accepted (4).
- 坐井观天: "Daydreaming" rejected → "frog" → Frog accepted (3, idiom image).
- 地质年表: Lab "Scale", "Rock Music", "Oil Industry" rejected → "canyon" → Grand Canyon accepted (3, strata).
- Names 埃德/埃德加/埃文斯 → Male User (3), the only pictogram for a personal name.

## Uncertain
- Several stand-ins at score 3 (lotus for 坐化, bar counter for 坐台, pill for 坐药, moss for 地钱) are metaphor-level matches; worth a human glance.
- 坐视: search term "stand by and watch" appears in tried list though not proposed by this run (script-generated).

## Guardrails
- `discoverable_without_level` = 0. Icons step writes no validatable field, so no approved/flagged field could move. No clusters touched → no breakdown-sense drift.
- Content-policy drops: 0.
