# Oracle run 2026-12-15T16:27Z → 16:40Z — shard 1/2, zh, refresh

**Ended by:** convergence (§6c) — `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → 100 candidate rows, **0 prompt(s) across 0 script(s)**.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 16:27–16:40Z | 21.1% → 21.1% | not reported | 1 |

Flat weekly reading: one ~180-prompt icon-judge round on Ultra fits inside 0.1 points (consistent with prior shard rounds today: 20.7→20.8, 20.9→20.9). Every answer came from `oracle-answers.shard-1-2.jsonl` written this session; not treated as an anomaly.

## Backup
`server/backups/det-20261215T162710Z-shard1-2.sql.gz` — restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`.

## Words
100 already-discoverable rows refreshed (外长 … 夜曲), reason: `backfill-icons` v5 is an "always" step pending on these rows. No `--new` work; nothing promoted.

## Per script
`backfill-icons` (v5): judge prompts per link 76 → 61 → 10 → 3 → 1 → 1 → 0. Errors 0. 97 rows linked to an icon; 3 stamped `iconId` NULL (below score floor): 多工作业, 多手多脚, 多音字.

## Sample judgments
- 多功能 → "swiss army knife" → Swiss Army Knife (5)
- 多足动物 → "centipede" → centipede (5)
- 多事之秋 → "storm" → Storm (3)
- 多累 ("I have troubled you") → "thank you" → Thank You (4)
- Rejected: 多佛尔 "white cliffs" → White Chocolate Bar; 多音字 "hanzi" → handi (kitchen appliance); 多字节 → Frodo / Christian Cross.

## Uncertain
- 多此一举 re-searched from scratch twice (icons8 search is nondeterministic); finally accepted the "More" bubble at score 3, which is a weak metaphor.
- Several stand-in icons are loose (外高加索 → Mountains, 多闻天 → Buddha, 多党制 → Politician), all at score 3.

## Guardrails
§5 `discoverable_without_level` = 0. Only `iconId`/icon stamps were written; no validatable field (`partsOfSpeech`/`definitions`/`longDefinition`/`exampleSentences`) was touched. No clusterer run, so no new cross-row drift. No content-policy drops.
