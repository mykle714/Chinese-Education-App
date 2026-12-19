# Oracle run 2026-12-15T04:57Z, shard 0/2 (zh only, one cron round)

## Session budget
| Window | five_hour | weekly_all before → after | Rounds |
|---|---|---|---|
| no five-hour window open (null) | — | 15.8% → 15.8% (resets 2026-12-21T01:00Z) | 1 |

The round ended at **convergence (§6c)**. The planner, re-run over the batch's own 100 words with `--shard=0/2 --limit=200`, printed `0 prompt(s) total across 0 script(s)`.

**Flat usage:** `weekly_all` did not move. On Ultra, a single round has read 0.0% before (§6b note), and this round only made short JSON judge answers (about 140 prompts). Every prompt went into `oracle-prompts.shard-0-2.jsonl` and was answered from `oracle-answers.shard-0-2.jsonl`, so the reading is benign. I kept going.

## Backup
`server/backups/det-20261215T045711Z-shard02-0457.sql.gz`.
Restore with: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Scope
- The plan was `--discoverable --limit=100 --shard=0/2`.
- The only step it named was `backfill-icons` (v5, always), on 100 discoverable rows from 公议 to 再入.
- These are refresh rows, so nothing was promoted.

## backfill-icons (judge loop)
- The export captured 95 prompts.
- There were 7 apply links. The new prompts per link were 74, 29, 16, 2, 1, 2 and 1, and the last one was captured but did not change the planner result.
- No validator failures and no errors.
- **Stamped with iconId NULL** (icons8 had nothing that scored ≥3 after 4 tries): 六书, 六分仪座, 六四, 共刺激, 共情, 兵家常事, 兵营, 其来有自, 其自身, 具尔, 典型化, 再不, 再世.
- 六亲不认 captured a new judge prompt on three separate passes. Each time the candidate was the same "Lonely" (State of Mind) icon, and I accepted it at score 3 because a lone figure conveys being cut off from kin.

## Judgment calls worth a human look
- **六四:** I rejected a Halloween headstone and a Christmas candle as inappropriate for the date or event. The word ended up NULL.
- **共谋:** I rejected a cannabis "Joint" icon, which is a pun match only.
- **共济会:** I rejected an Illuminati eye. The word was linked to the masonic emblem instead.
- **Republican-party elephant icons:** I accepted these only for 共和党 and 共和派, and rejected them for 共和 and 共和国.
- **共产 / 共产党 / 共党:** I accepted a Lenin figure.
- **Flags:** I accepted a tennis racquet for 公开赛, a China flag for 六合区 and a Japan flag for 兵库县.
- **六书:** I rejected a Minecraft character found through the search term "Chinese character".

## Guardrails (§5)
- `discoverable_without_level` = 0.
- Rows with approved or flagged validations that this run rewrote = 0. `backfill-icons` writes no validatable field anyway.
- No content-policy drops.
