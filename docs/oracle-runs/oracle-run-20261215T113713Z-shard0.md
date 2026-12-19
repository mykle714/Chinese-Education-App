# Oracle run 2026-12-15T11:37Z: shard 0/2, zh, refresh

## Session budget
| Window | five_hour | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|
| 11:37Z–11:45Z | null (no open window) | 19.8% → 19.9% | 1 | none |

The round ended at §6c case 1. Running `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed **"0 prompt(s) total across 0 script(s)"**.
Weekly usage stayed nearly flat. That is benign: this was a 183-prompt icon-judge round with short JSON answers, on the Ultra plan. Every answer came from `oracle-answers.shard-0-2.jsonl` through the oracle apply path.

## Backup
`server/backups/det-20261215T113713Z-shard02-1137.sql.gz` (61M)
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
- **Batch:** 100 already-discoverable zh rows, from 和解费 to 唐县 (the 和/品/哈/员/哥/唐 run).
- **Why they were refreshed:** the only pending step was `backfill-icons` v5 (always).
- **New words:** none were promoted (refresh scope).
- **Cross-row drift:** 0 on both probes (example-sentences, breakdown-senses).

## Per script: backfill-icons v5
- **Judge links:** 5 apply links. Prompts per link: 94 → 65 → 17 → 6 → 1, so 183 answers were authored.
- **Final state:** 99 rows have an icon. 1 row was stamped `iconId` NULL:
  - **唐伯虎:** stayed below the score floor (best 2/5). The candidates included printer ink and a makeup brush, which are homographs for ink painting, not the painter.
- **Transient error:** 唐县 hit `fetch failed` (icons8) in link 1. It was retried and accepted (Map) in link 3.
- **Recaptures:** 品位, 品达 and 哈里发塔 were recaptured after an earlier accept, because icons8 search is nondeterministic. Each recapture was judged on its merits. 品位 converged in link 5.
- **Validator rejections:** 0.

## Notable judgments
- **Rejected, homograph hits:**
  - Minecraft character (品德/品格)
  - Harry Potter (哈日族/哈里发/哥本哈根)
  - lamp (品月/品绿)
  - Swiss Franc (品丽珠)
  - Medium logo (哈苏)
  - Star Wars Rebel (哥老会)
  - "Rich" person icon for 品位
- **Accepted as stand-ins:**
  - Country flags for place names: Norway, Zimbabwe, Denmark, Malaysia, Bangladesh, Somalia, Kazakhstan, and Palestine for 哈马斯.
  - Crown for the Tang emperors.
  - Halo for 品德/品格.
  - Chess King for 哈里发 (score 3).
  - Fist for 哥老会 (score 3).
  - Factory for 唐山/唐山市.

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no reviewed-field writes were possible.
- Content-policy drops: 0.
