# Oracle run 2026-12-15T06:57Z — shard 0/2, zh, refresh

**Ended by:** §6c case 1, convergence. Running `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` printed `0 prompt(s) total across 0 script(s)`.

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-15 06:57Z → ~07:20Z | 18.3% → 18.3% | null | 1 |

Weekly usage stayed flat. That is benign: the plan is Ultra and the round was small (132 short judge answers). Every answer came from `server/logs/oracle-answers.shard-0-2.jsonl`, which I wrote.

## Backup
`server/backups/det-20261215T065710Z-shard0-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
There were 100 discoverable zh rows, 剧团 … 加进 (id % 2 = 0). The only step pending was `backfill-icons` v5, which was version-stale. No new words were shipped or promoted.

## backfill-icons
- 4 apply links: 80 + 48 + 3 + 1 = **132 judge prompts**. 0 validator failures and 0 errors.
- **100/100 rows now have an iconId (0 NULL).**
- Notable rejections:
  - Homograph candidates: 剧情 → math "plot", 剧组 → medical "cast", 功劳 → merchant "credit", 加塞儿 → LINE app logo, 加强针 → SpaceX booster.
  - Wrong-country flags: 加利利 → Italy, 加德满都 → Germany.
- Weak 3/5 stand-in accepts worth a look:
  - Places shown by a flag: 加利利 → Israel, 加沙 → Palestine, 加的夫 → Wales, 加德满都 → Nepal.
  - Brand shown by a generic object: 力宝 → Skyscraper, 力波 → Beer.
  - 功高盖主 → King Crown.
  - 力战 → Sword (took 4 search terms).
- A sample of judge answers:
  - 剧院 → Theatre mask (5/5): "Theatre masks depict a theater."
  - 加强针 → syringe (4/5): "Syringe conveys a booster shot."
  - 加塞儿 → human-queue (4/5): "Human queue evokes cutting in line."

## Guardrails
- `discoverable_without_level` = 0.
- Icons write no validatable field, so no approved or flagged field could have been touched.
- No content-policy drops.
