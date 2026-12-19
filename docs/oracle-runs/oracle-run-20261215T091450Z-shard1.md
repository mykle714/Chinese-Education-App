# Oracle run — 2026-12-15T09:07Z → 09:15Z (shard 1/2, zh, unset role → REFRESH)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-15 09:07–09:15Z | 19.1% → 19.1% | null (no window open) | 1 | none |

Ended by **§6c convergence**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.
The weekly reading stayed flat. This was one small icon-judge round (~176 short JSON answers), which fits the run's established ~0.1 pt/round, so it is not an anomaly. The answer path was oracle-only: every prompt was captured to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T090710Z-shard1-2.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
There are 100 already-discoverable rows (北威州 … 汇点 / 区旗 … 千岛湖, id%2=1). Each was refreshed because `backfill-icons` v5 is an "always" required step. No new words were promoted. All 100 now have a non-null `iconId`.

## Per script
`backfill-icons` (v5): judge chain 93 → 59 → 18 → 5 → 1 → 0. There were 176 answers in total, with 0 validator failures and 0 errors.
- 十全十美's last link was answered "accept, gold medal" while the candidate shown was actually **Ok Hand** (via "perfect score"), so the stored reason text does not match the icon. 👌 is still a reasonable "perfect" symbol, so the link stands, but the judge rationale is wrong for that row.

## Sample judgments
- 区码: "area code" hit Area Chart, then "dial pad" hit a menstrual Pad (homograph); both were rejected. It was linked to Keypad.
- 汇演: the drug "Joint" homograph was rejected. It was linked to Concert.
- 北斗 / 北斗星 → Constellation / Star; 北极 / 北极圈 / 北寒带 → Iceberg.
- 千古罪人: Lord Voldemort was rejected twice as a trademarked character. It was linked to the Criminal figure.
- 千奇百怪 → Unicorn (after Scary Hand and Audio Description were rejected).

## Guardrail evidence
- discoverable_without_level = 0
- reviewed_touched (backfill-icons ranAt > 09:07Z) = 0
- The breakdown-orphan check does not apply: this round ran no clustering.

## Uncertain
- 十二地支 / 十二支 → a Chinese New Year fireworks icon (score 2). This is a weak metaphor, accepted after Gemini (Western zodiac) and Chinese Peach were rejected.
- Several other links are loose metaphors (score 3): the 北部/北面/北端 → Compass, 北湖区/北关区 → City Guide, 十六国 → Crown (a messaging user-status glyph), 十分之一 → Fraction (a 75% glyph), and 十进位/十进制 → Digits 123 (Baby toys).

## Content-policy drops
None.
