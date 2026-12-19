# Oracle run 2026-12-15T10:27Z → 10:45Z — shard 1/2, zh, refresh (unset role)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| single round | 19.5% → 19.6% | not reported (null) | 1 |

Ended by **§6c case 1, converged**: `oracle-plan.js --words=<batch> --limit=200 --shard=1/2` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261215T102711Z-shard1-2.sql.gz`
Restore: `gunzip -c server/backups/det-20261215T102711Z-shard1-2.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows (原油 … 反败为胜, odd ids), refreshed because `backfill-icons` v5 (a required zh step) was unstamped. 2 of the 100 needed no judge prompt on export. No `--new` work, no promotions.

## Per script: backfill-icons v5
- Judge chain: 98 → 66 → 10 → 6 → 2 → 2 → 1 → 0 prompts. Every answer passed the validator; Errors 0.
- Stamped `iconId` NULL: 3, 原点 (starting point), 去冰 (no ice) and 反动 (reactionary). Every angle tried was rejected (pizza cutter, LINE logo, plain ice, iced coffee, party, capacitor…) until the chain ran out.
- 反动 and 反差 had their chains restart through icons8 re-search. 反差 resolved to Yin Yang.

## Sample judgments
- 原罪 (original sin): rejected a Zoom glyph → "apple" → accepted Apple.
- 原班人马 (original cast): rejected a medical Cast (homograph) → "team" → accepted Team.
- 原生生物 (protist): rejected Protest (near-spelling) → accepted Microorganisms.
- 反射作用 / 反射动作 (reflex): rejected Flip / Action Genre → "knee" → accepted Knee.
- 反密码子 (anticodon): rejected Password → "DNA" → accepted Dna.
- 去声 (fourth tone): rejected Mars Planet and an "X Cute" glyph → accepted Musical Note.

## Uncertain / worth a look
- These are stand-ins, not literal depictions: 参鸡汤 → generic Soup Plate, 及物动词 → Grammar, 参看 → Glasses, 及时雨 → Rain, 友军 → soldiers (a Cinema-category character set), 反手 → Hand Up, 参选人 → Politician.
- 参谋总长 → Captain General, a military rank icon and not specifically a chief of staff.

## Guardrail evidence (§5)
- discoverable_without_level = 0. Reviewed rows with icons stamped this round = 0. Breakdown orphan check not needed, because no clustering was touched.
- No content-policy drops. 去死 ("drop dead!") was judged as an ordinary interjection (Skull).
- Flat usage (19.5 → 19.6%): consistent with earlier icon-only rounds. Every answer came from `oracle-answers.shard-1-2.jsonl`, written in this session.
