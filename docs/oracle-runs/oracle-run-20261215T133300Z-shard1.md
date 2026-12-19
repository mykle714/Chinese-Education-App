# Oracle run — 2026-12-15T13:27Z → 13:33Z (shard 1/2, zh, refresh)

**Ended by:** §6c case 1 — batch converged. `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 13:27Z–13:33Z | 20.3% → 20.4% | n/a (null) | 1 | none |

Flat-ish usage (+0.1 pt) is consistent with prior icon-only rounds (0.0–0.1 pt each); prompts were captured in `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`, so the answer path was this session.

## Backup
`server/backups/det-20261215T132709Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T132709Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows refreshed (问候 … 单独), reason: `backfill-icons` v5 pending (required zh step since 2026-12-13). No `--new` words; nothing promoted.

## Per script — `backfill-icons.js --lang=zh`
| Link | Prompts | Rejected | Notes |
|---|---|---|---|
| 1 | 93 | 57 | 7 rows reused cached icons without a prompt |
| 2 | 60 | 11 | |
| 3 | 11 | 2 | |
| 4 | 4 | 0 | |
Errors 0. All 100 rows stamped v5; **0 rows left with `iconId` NULL**.

## Sample judgments
- 喉结 "Adam's apple": rejected *Whole Apple* (fruit) → accepted *Throat*.
- 喜来登 "Sheraton": rejected *Future* → accepted *Hotel*.
- 单向电流 "DC": rejected *Dc* (state flag) and *Rip Current* → accepted *Battery*.
- 丧门神 "messenger of death": rejected *Facebook Messenger*, *Grim Adventures of Billy and Mandy* → accepted *Ghost*.
- 问安 "pay respects": rejected *Google Pay India*, *Bow* (necktie), *Salute* (Star Trek) → accepted *Respect*.

## Uncertain / worth a human look
Loose-but-accepted stand-ins: 善言 "good words" → *Language*; 喜群飞 "flocking" → *Crane Bird*; 单套 "single set" → *Category*; 单模 "single mode" → *Laser*; 问责性 "accountability" → *Burden*.

## Guardrails
§5 validated-field check 0; discoverable-without-level 0. No cluster work, so drift is unchanged. Content-policy drops: 0.
