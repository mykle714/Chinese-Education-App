# Oracle run — 2026-12-15T00:47Z → 00:55Z (shard 1/2, unset role → refresh, zh)

## Session budget
| Window | Start | End | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|---|---|
| — | 00:47Z | 00:55Z | 13.1% → 13.1% | null (no open window) | 1 |

Ended by: **§6c case 1 — converged.** Planner over the batch's own word list:
`0 prompt(s) total across 0 script(s).`

Flat-usage note: weekly_all read 13.1% before and after. The round was small (~141 judge
prompts, icon-only) and prior icon rounds moved 0.0–0.1 points each, so one flat reading fits
the run's history. The answer path is provably this session's: every prompt was exported to
`server/logs/oracle-prompts.shard1-2.jsonl` and answered from `oracle-answers.shard1-2.jsonl`.

## Backup
`server/backups/det-20261215T004709Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 discoverable rows planned (`--discoverable --limit=100 --shard=1/2`), only
`backfill-icons` v5 pending (version-stale/unstamped, "always" step). Range 交易 … 人权观察.
The script found 70 needing work.

## Per script — backfill-icons (v5)
| Link | Prompts | Linked | No icon |
|---|---|---|---|
| 1 | 70 | 24 | 0 |
| 2 | 46 | 30 | 0 |
| 3 | 16 | 9 | 0 |
| 4 | 7 | 5 | 1 (交班, best 2/5 below floor) |
| 5 | 1 | 1 | 0 |
Total: **69 linked, 1 null-icon stamped**, 0 errors, 0 validator rejections.

## Sample of judgments
- 人去楼空 → "Abandoned House" (score 5, stand-in via "abandoned house").
- 交错 → "Intersection" tracks (4). 交响曲 → "Orchestra" (5). 人有三急 → "Toilet" (4).
- Rejected homographs: 京剧/京戏 "Opera" browser logo → Theatre stage; 交易额 "Handball"
  (turnover); 交响金属 "Sheet Metal"; 人心果 card-suit hearts; 人权 arithmetic equals sign;
  人形 C-3PO (trademarked character) → Tailor's Dummy; 人工智能 Bard logo → AI robot.
- 京二胡 again drew "Second Place Ribbon" from icons8 for 二 (known pattern).

## Low-confidence links (score 3, stand-in intents)
京胡/京二胡 Violin (no erhu in catalog), 京族 Vietnam flag, 京口区 China flag, 京城 City
Buildings, 交易会 Conference, 人才流失 Leaving Queue, 人文主义 Volunteering hands,
人权观察 Binoculars, 人工呼吸 Heart with Pulse, 人中龙凤 Crown.

## Guardrails (§5)
validated-field writes 0; discoverable without level 0; orphaned breakdown senses 0 → 0.
No cluster review flags (no clustering ran). No content-policy drops.
