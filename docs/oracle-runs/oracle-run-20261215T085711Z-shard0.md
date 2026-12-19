# Oracle run 2026-12-15T08:57Z — shard 0/2, zh, refresh

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 08:57Z → 09:04Z | null (no window open) | 19% → 20% | 1 | none |

Ended at §6c case 1: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → **0 prompt(s) total across 0 script(s)**.

## Backup
`server/backups/det-20261215T085711Z-shard02-0857.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
100 discoverable zh rows (印支半岛 … 参宿), refreshed for `backfill-icons` v5 (a required step with no stamp at v5). No new words, nothing promoted.

## Per script — backfill-icons v5
| Link | Prompts authored | Linked | Re-captured |
|---|---|---|---|
| 1 | 97 | 26 | 71 |
| 2 | 71 | 42 | 29 |
| 3 | 29 | 23 | 6 |
| 4 | 6 | 6 | 0 |

203 judge prompts in total. **100/100 rows now have an icon; 0 NULL; 0 errors.** 3 rows needed no prompt.

## Judgment calls worth a look
- 印支半岛 → Vietnam flag (3/5). The peninsula has no icon of its own.
- 印欧文 / 印欧语系 → generic Languages (3/5).
- 印鼻 ("seal knob") → Stamp (3/5).
- 去国 → Suitcase (3/5). A later "War Refugee" candidate was rejected because it adds a forced-flight sense the word does not have.
- 原子半径 / 原子论 / 原子量 → Molecule (3/5). Candidates rejected along the way: the DC superhero "Atom" and the radioactive warning sign.
- 去留 → Door (3/5).
- 厚生省 and 去除: icons8 search returned a new candidate for the same term, so each was re-captured once and accepted again.

## Guardrails
- §5 `discoverable_without_level` = 0.
- Icons write no validatable field, so no approved or flagged field could have moved.
- Content-policy drops: 0.

## Usage reasoning
weekly_all went from 19% to 20%; five_hour reads null on Ultra. Every answer came from `oracle-answers.shard-0-2.jsonl`.
