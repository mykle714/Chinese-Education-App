# Oracle run 2026-12-15T12:17Z (shard 0/2, zh, refresh)

## Session budget
| Window | weekly_all before | after | five_hour | Rounds |
|---|---|---|---|---|
| 12:17Z → ~12:40Z | 20.0% | 20.1% | null (no window open) | 1 |

Ended at §6c case 1: `oracle-plan.js --words=<batch> --shard=0/2 --limit=200` → `0 prompt(s) total across 0 script(s)`.
The weekly reading rose 0.1 point on ~167 short judge answers, which matches recent Ultra rounds. Every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261215T121711Z-shard02-1217.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words
100 already-discoverable zh rows (喜色 … 严于律己: the 喜/丧/单/嘴/器/严 runs). Only pending step: `backfill-icons` v5 (always-step version stale). No `--new` work, no promotions.

## Per script: backfill-icons v5
- 4 apply links: 89 → 58 → 17 → 3 judge prompts (167 answers authored). 11 rows were completed with no prompt.
- 97/100 linked. 3 stamped `iconId` NULL:
  - 单抗: search found nothing usable (1/5, a 'strike' homograph)
  - 单一码: best 2/5 after 4 judged (XML, toy alphabet, text file)
  - 嘴琴: best 2/5 after 4 judged (concert harp, harmonica, lips)
- Validator rejections: 0. Errors: 0.

## Judgment calls worth a look (accepted at 3/5)
单方面/单边主义 → a right arrow (one-sided action); 单行/单行线 → a generic road sign; 喜钱 → Gift Card; 喜车 → Limousine; 器质性 → Stomach (organ); 严复 → Language symbol (translator); 嘴硬 → Denial.
Rejected homographs: MB Way logo ("one way", 6 words), Microsoft Word logo (单词/单音词), Identity Theft (单位元), Google Cloud Functions (单射), Black Widow (单色画), Protein Supplement (单房差), Tights (严密).

## Guardrails
- Reviewed-field writes since run start: 0. Icons write no validatable field.
- `discoverable_without_level` = 0.
- No clusterer ran, so this round cannot have created cross-row drift.
- Content-policy drops: 0.
