# Oracle run 20261214T051713Z (shard-0-2, REFRESH, zh)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 05:17Z → ~05:45Z | 4.1% → 4.2% | null (no window reported) | 1 | none |

Ended at §6c case 1: `oracle-plan.js --words=<batch>` printed **0 prompt(s) total across 0 script(s)**.
Flat-usage note: +0.1 weekly point for 77 short judge prompts. That is consistent with Ultra's per-round readings (§6b), and every answer came from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261214T051713Z-shard0-r0517.sql.gz` (copied to `/tmp/` because the shared KEEP=1 prunes it).
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` was **not** empty this round. Commit 6f07488d (2026-12-13) made zh `backfill-icons` (v5) a required step again, so every discoverable row without a v5 icons stamp is now pending.
**Refresh backlog: 47,079 of 48,547 discoverable zh rows.** One refresher at 50 words/round will take a long time. Consider a larger `--limit` or a second refresher shard for this step.

Batch (50, all already discoverable, refreshed for the missing v5 icons stamp): 一 … 一唱一和 (the first 50 by planner order).

## Per script: backfill-icons
- 5 apply links. 77 judge prompts were exported and answered, 0 rejected by the validator, 0 errors on the final pass.
- 20 rows had an existing `iconId`. The script does not re-judge those, so they were only stamped. Several of those older icons look poor: 一一 → workspace-one (a logo), 一来 → medal2, 一下子 → all (a hand gesture). **A human should review them, or add a `--stale` re-judge.**
- Result: 45 linked, 5 left with iconId NULL after the judge loop or the score floor: 一丁不识, 一刀切, 一切如旧, 一去不回, 一味.
- icons8 search is non-deterministic: 一呼百诺 took different paths on successive applies (servant → valet, butler → staff). The final link was valet.

### Sample decisions
- 一价 "monovalent": price-tag (rejected, keyed off the homograph 价) → DC "Atom" character (rejected) → James Bond (rejected, the homograph "bond") → molecule/peptide (**accepted 3**).
- 一刀两断 → broken-link (accepted 4). 一个劲 / 一再 → repeat (accepted). 一刻千金 → hourglass (accepted 4).
- 一句话 "in a word": the MS Word logo was rejected, and a speech bubble was accepted (3).
- 一唱一和 → same-opinion (two people in an exchange) was accepted at 3. This is borderline.

## Guardrails
- discoverable_without_level = 0
- No approved or flagged validation on a row stamped this round (0 rows)
- Breakdown-sense drift: 0 rows (no clusterer ran)
- Content-policy drops: none

## Uncertain
- The 20 carried-over icons noted above, and the borderline 一唱一和 / 一则 (price-comparison) / 一呼百诺 (valet) acceptances.
