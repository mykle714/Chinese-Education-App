# Oracle run — 2026-12-15T07:57Z, shard 0/2 (zh, refresh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 07:57Z–08:20Z | 18.7% → 19% | null (no window reading) | 1 |

The run ended at §6c case 1: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed **0 prompt(s) total across 0 script(s)**.
All answers came from `oracle-answers.shard-0-2.jsonl`; weekly moved within normal range for a short icon-judge round on Ultra.

## Backup
`server/backups/det-20261215T075714Z-shard02-0757.sql.gz`. To restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 already-discoverable zh rows (北港 … 升高). Their only pending step was `backfill-icons` v5. No new words were promoted.

## Per script: backfill-icons v5
- Export captured 98 prompts. 4 apply links answered 98 + 69 + 18 + 2 = 187 judge prompts. The validator rejected none of them.
- Links: 29 + 51 + 16 + 2 rows linked by the judge; the rest were cache hits or needed no prompt. 0 errors, 0 "No icon found".
- Re-captures from nondeterministic icons8 search: 北票市 (first hit was a stock chart, the 票 "ticket/share" homograph; settled on City), 十月革命 (Revolution), 千瓦时 (electricity meter), 十万 (Money Stack, accepted in link 3 and re-captured once more; accepted again in link 4).

## Judgment calls worth a look
- 升任 / 升官 → Rank chart (3/5); the ecommerce "Promotion" icon (sale sense) was rejected.
- 北约 → Alliance handclasp (3/5); 千乘之国 → Army (3/5); 千金 → Girl (daughter sense).
- 十二分 → Full Battery (3/5); 十六位元 → Gameboy (3/5); 升斗 → Rice Bowl.
- 北港 → Taipei towers (3/5); 北汉 / 北齐 → Pagoda (dynasty stand-in); 十二指肠 → Colon (3/5).
- 区区小事 → Rock via "pebble" (3/5), a weak stand-in for "trifle".
- 千米 → Road, 十进 / 十进位法 → Abacus, 千变万化 → Chameleon (all 3/5).

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no reviewed field could have been touched.
- No content-policy drops.
