# Oracle run — 2026-12-15T19:27Z → 19:40Z (shard 1/2, zh, refresh)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 19:27Z–19:40Z (five_hour not reported on this plan) | 22.0% → 22.0% | 1 | none |

Ended at §6c case 1: planner `--words=<batch> --limit=200 --shard=1/2` printed **0 prompt(s) total across 0 script(s)**.
Flat usage: a 113-prompt icon-judge round (short JSON verdicts) sits well inside one point; answer path verified as the oracle files (prompts in `oracle-prompts.shard-1-2.jsonl`, answers appended to `oracle-answers.shard-1-2.jsonl`).

## Backup
`server/backups/det-20261215T192710Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T192710Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable zh rows, refreshed for `backfill-icons` v5 (version-stale/always step): 学长 … 安顺市 (odd ids). No `--new` words; nothing promoted.

## Per script
`backfill-icons` (v5): judge prompts 80 → 61 → 11 → 2 → 0 (154 authored). Linked 80 via the judge loop; 0 "no icon"; 0 errors; 0 validator rejections.

## Guardrail evidence
- `discoverable_without_level` = 0.
- Approved/flagged validation rows touched this round = 0 (icons write no validatable column).
- No cluster step ran, so no breakdown-sense drift can have been created.

## Sample decisions
- 安全词 "(BDSM) safe word": Microsoft Word logo rejected → **Stop Sign** accepted.
- 守时 "punctual": Squid Game guard rejected → **Alarm Clock** (5).
- 安息 "rest in peace": Halloween coffin rejected → **Tombstone** (4).
- 安闲 "leisurely": Aang (Avatar) rejected → hammock → Party rejected → **Sun Lounger** (4).
- Chinese counties/districts/cities (12 words) → **China flag**; 安曼 → Jordan flag; 安大略省 → Canada flag; 安瓦尔 → Malaysia flag.

## Uncertain / worth a look
- Weak-metaphor accepts at score 3: 守门人 → Door, 安德海 → Palace, 安息国 (Parthia) → Iran flag, 守旧派 → Old Man, 守候 → Binoculars, 安东尼 → Name Tag.
- 安哥拉 was re-prompted after its first accept (Circular → Flags of Countries variant); accepted both.
- 安全套 "condom": a clinical Healthcare icon, accepted as ordinary vocabulary (§3c).

## Content-policy drops
0.
