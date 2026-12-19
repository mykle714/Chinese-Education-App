# Oracle run 2026-12-15T16:47Z → 17:00Z — shard 1/2, zh, refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 16:47Z–17:00Z | 21.1% → 21.2% (int 22 → 22) | 1 | none |

`five_hour` reads `null` on this plan. Ended at §6c case 1 (converged):
`oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `100 candidate rows … 0 prompt(s) total across 0 script(s)`.
Near-flat reading: one icons-only round of short judge answers. The answer path is this session's
(`oracle-prompts.shard-1-2.jsonl` / `oracle-answers.shard-1-2.jsonl`), so the reading is not anomalous.

## Backup
`server/backups/det-20261215T164710Z-shard1-2.sql.gz`. Restore with:
`gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
100 already-discoverable rows were refreshed for `backfill-icons` (v5, a required zh step):
夜深人静 … 大小声 (planner `--discoverable --limit=100 --shard=1/2`). There was no `--new` work, and nothing was promoted.

## Per script — backfill-icons
- Judge chain: 77 → 53 → 17 → 3 → 0 prompts, 150 answers authored. 23 rows had no prompt on export (auto-linked or already handled).
- Errors 0; no validator rejects.
- No-icon stamps (2): 夜游症 (sleepwalker searches gave nothing above the floor), 大前提 (logic/puzzle/foundation → face powder/checklist; best 2/5).

## Guardrails
- `discoverable_without_level` = 0. Only `iconId`/icons stamps were written; no validatable field was touched.

## Sample judgments
- 夜神仙/夜猫子 → Night clouds rejected → Owl accepted 4–5/5.
- 梦罗园 (Menlo Park) → National Park rejected → Light Bulb accepted 3/5 (Edison metaphor).
- 大伤元气 → SAP logo rejected → Low Battery accepted 4/5.
- 大哥大 → Crowd, then Brick Wall rejected → Ringing Phone accepted 3/5.
- 大吃特吃 → Just Eat, then Burger King logos rejected → Food Bar accepted 3/5.

## Uncertain — worth a human look
- 梦境/梦核 → Moon and Stars 3/5; 梦游 → Night clouds 3/5 (weak metaphors).
- 大同区/大城乡 → Taipei Towers 3/5; 大同市/大宁县 → China flag 3/5; 大国家党 → South Korea flag 3/5.
- 梦遗 → Sleeping in Bed 3/5 (deliberately neutral image).
