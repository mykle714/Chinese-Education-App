# Oracle run — 2026-12-15T13:07Z → 13:16Z (shard 1/2, zh, unset role → REFRESH)

**Ended by:** §6c case 1 — batch converged (`oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`).

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 13:07Z → 13:16Z | 20.3% → 20.3% | null (no session cap reported) | 1 |

Flat weekly reading: expected. A small icon-judge round sits inside a 0.1-point step, and prior rounds today moved 0.0–0.1 each. All prompts were exported to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261215T130709Z-shard1-2.sql.gz`
Restore: `gunzip -c <path> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows refreshed (哈特福德 … 问住), `backfill-icons` v5 (an "always" step). No new words; nothing promoted.

## Per script
`backfill-icons` (zh): judge chain 94 → 70 → 24 → 6 → 2 → 2 → 2 → 1 → 0 prompts. Errors 0.
No icon (stamped `iconId` NULL): 哥利亚, 唐扬.
Recurring icons8 mis-keys this batch: "chinese emperor" → Japanese Emperor (7 Tang emperors); 县 → Sheriff; 哈- words → Harry Potter; personal names → unrelated homographs.

## Sample judgments
- 唐/唐朝: rejected Tudor Rose → accepted Pagoda.
- Tang emperors (唐太宗 etc.): rejected Japanese Emperor → accepted Dragon (imperial emblem; score 3, a weak but non-misleading stand-in).
- 商数: rejected Emotional Intelligence → accepted Division.
- 唐突: rejected Obscene gesture, Donald Trump, Crying → accepted Tongue Out.
- 哈罗德/哈贝尔/哈迪/哈里 (personal names): accepted Name Tag.
- Chinese counties (商南县, 唐河县, …): rejected Sheriff → accepted the China flag.

## Guardrails
- Approved/flagged validation fields written since run start: 0.
- Discoverable rows without level 1–6: 0.
- No clusterer ran, so breakdown-sense drift is unaffected.

## Uncertain
- 问世 and 哥利亚: icons8 re-search kept resetting the tried-term list, so the chain restarted on several passes (问世 ended on Newspaper after 7 passes; 哥利亚 ended null).
- The Tang-emperor Dragon icons are a generic (possibly Western) dragon; a human may prefer null.

## Content-policy drops
None.
