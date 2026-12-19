# Oracle run 2026-12-15T15:27Z → 15:35Z — shard 1/2, zh, refresh (backfill-icons v5)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 15:27Z–15:35Z | 20.8% → 20.8% (int 21 → 21) | 1 | none |

Ended at §6c case 1 (converged): `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` →
`100 candidate rows … 0 prompt(s) total across 0 script(s)`.
Flat reading: one icons-only round of short judge answers; answer path is this session's
(`oracle-prompts.shard-1-2.jsonl` / `oracle-answers.shard-1-2.jsonl`), so not anomalous.

## Backup
`server/backups/det-20261215T152712Z-shard1-2.sql.gz` — restore:
`gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words
100 already-discoverable rows refreshed for `backfill-icons` (v5, required zh step):
城邦 … 塔口 (planner `--discoverable --limit=100 --shard=1/2`). No `--new` work; nothing promoted.

## Per script — backfill-icons
Judge chain 85 → 53 → 20 → 6 → 1 → 0 prompts (165 authored), Errors 0, no validator rejects.
No-icon stamps (below score floor 3): 基底, 基民党, 基盘, 基脚, 报春花.
Mid-chain mistake: I re-exported after link 1, which overwrote the captured link-2 prompts;
re-running apply restored them (no data effect).
icons8 nondeterminism: 堂堂正正, 堂房, 报户口, 报销 surfaced a fresh first-candidate on later links;
堂堂正正 settled on Thumbs Up (3/5).

## Sample judgments
- 城邦 → Ruins (Greece) accepted 4/5 after Singapore flag / Japanese temple rejected.
- 基地组织, 塔利班 → Explosion (Military) accepted 3/5; first candidates were an airline logo,
  a weather-channel logo and a Marvel S.H.I.E.L.D logo — all rejected.
- 基因修改/基因改造/基因型 → "No GMO" warning rejected (opposite stance) → DNA accepted 4/5.
- 基尼系数 → Pie Chart accepted 3/5 (BMI, "Selfish" rejected).

## Uncertain — worth a human look
- 基于 accepted Puzzle at 2/5 (weak metaphor; may have fallen below floor).
- 基隆市 → Taipei towers (Taiwan) 3/5: a Taiwan landmark, not Keelung itself.
- 报料 → Top Secret folder 3/5.

## Guardrails
§5: `discoverable_without_level` = 0; reviewed-field check = 0 (icons step writes no validatable column).
Content-policy drops: 0.
