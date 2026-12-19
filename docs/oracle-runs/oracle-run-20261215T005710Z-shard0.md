# Oracle run 2026-12-15T00:57Z, shard 0/2, zh, refresh

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 00:57Z → 01:06Z | 13.1% → 13.2% | null (no session window reported) | 1 |

The round ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200` printed `0 prompt(s) total across 0 script(s)`.
Flat usage is expected for one icon-judge round of about 200 prompts on Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`, so I did not halt.

## Backup
`server/backups/det-20261215T005710Z-shard0-0057.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`
(Taking this backup pruned shard 1's `det-20261215T004709Z-shard1-2.sql.gz`. KEEP=1 is shared across shards.)

## Words
- Scope: `--discoverable --limit=100 --shard=0/2`, 100 already-discoverable rows, 代笔 … 伏地魔.
- Only pending step: `backfill-icons` v5. This is the required zh step since 2026-12-13, and these rows had never been stamped for it.
- No new words were shipped and nothing was promoted.

## Per script: backfill-icons
- 6 apply links: 99 + 70 + 19 + 10 + 2 + 1 = 201 judge prompts authored, with 0 validator failures and 0 errors.
- 100 rows stamped: 94 linked to an icon and 6 left with `iconId` NULL because no candidate reached the score floor:
  以假乱真, 以此, 以致于, 以身报国, 伊塔 (eta), 伊普西隆 (epsilon). For both Greek letters, icons8 kept returning the wrong letter (Ksi, Sigma).
- Rejected homograph candidates included: Suriname flag for "surname", prostate for "prostrate", Ethereum for 以太 "ether", figure skating for "leading figure", sweetener for 代行 "substitute", and false teeth for "fake".

## Judgment calls worth a look (all score 3/5, metaphor accepts)
- 代罪 → Handcuffs
- 任听 → woman on a horse ("free rein")
- 伊尼亚斯 (Aeneas) → Trojan Horse
- 伊斯曼 (Eastman) → Camera
- 以利亚撒, 以律 and 以马内利 → Bible
- 任泽区 and 伊川县 → China flag
- 伊斯特 (Istres) → France flag
- 代行 → Player Change (substitution)
- 以至于 → Workload

## Guardrails
- `discoverable_without_level` = 0.
- Reviewed fields touched = 0 (icons do not write any validatable field).
- No cluster review flags (no clusterer ran). No content-policy drops.
