# Oracle run — 2026-12-15T10:57Z, shard 0/2, zh, refresh (--discoverable)

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 10:57Z–11:04Z | null (no window open) | 19.7% → 19.7% | 1 | none |

Ended by: §6c case 1, convergence. `oracle-plan.js --words=<batch> --limit=200 --shard=0/2` printed "0 prompt(s) total across 0 script(s)".
Flat usage: accepted as benign. The plan is Ultra and the judge answers are short single-line JSON, the same flat pattern as the shard's previous rounds. All 161 prompts were exported to `oracle-prompts.shard-0-2.jsonl` and answered from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T105709Z-shard0-2.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

## Words
100 already-discoverable zh rows, from 同义词 to 吸积 (the 同/名/向/君/吸 run). The only pending step was `backfill-icons` v5. No `--new` work, no promotions.

## Per script: backfill-icons v5
- 5 judge links: 83 → 50 → 20 → 6 → 2 prompts, 161 answers authored, 0 validator rejections, 0 errors.
- 3 rows stamped with iconId NULL: 同类相食, 同翅目 and 君子. For each, every candidate was a homograph or had drifted from the meaning (Synchronize, Clown Fish, Bird Wing, Google Scholar, Plasma Ball).
- Re-captures caused by nondeterministic icons8 search: 君长 and 君主 came back with a fresh "monarch/chief" first hit after an earlier accept, and 同音词 restarted at the Dictionary hit.
- Rejected homographs, for example: Bowel Flush (同花顺), Washing Dishes (名菜), Crypto Trading Spot (名胜), Apple Measure (名量词), Sanitary Pad (吸盘), a cannabis "joint" for 吸烟 (the plain Smoking sign was accepted instead), Spain flag (向西).
- Low-confidence accepts at score 3: 同音词 → Ear, 名闻 → Hollywood Stars, 吸 → Man Drinking Water, 吸积 → Planet, 君子兰 → potted orchid.

## Guardrails
- Reviewed-field writes since run start: 0. `discoverable_without_level`: 0. No validator-protected rows in the batch.
- Cross-row drift: no clusterer run, so none was created.
- Content-policy drops: 0.
