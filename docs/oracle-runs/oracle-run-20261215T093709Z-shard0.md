# Oracle run 2026-12-15T09:37Z — shard 0/2, zh, refresh (--discoverable)

## Session budget
| Window | five_hour before/after | weekly_all before/after | Rounds | Park |
|---|---|---|---|---|
| 09:37Z–09:46Z | null / null (no window open) | 19.3% / 19.3% | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch> --limit=200` → `0 prompt(s) total across 0 script(s)`.
Flat weekly reading: benign. Answers are short JSON judge verdicts (~190 of them), consistent with this shard's recent rounds (0–0.2 points per round on Ultra); every answer was written to `oracle-answers.shard-0-2.jsonl` by this session, and no apply produced a row without a captured prompt.

## Backup
`server/backups/det-20261215T093709Z-shard02-0937.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
100 already-discoverable rows refreshed by `backfill-icons` v5 (the only step the planner reported pending): 反录病毒 … 古史 (the 反/取/受/口/古 run). No new words, no promotions. Cross-row drift: 0 corpus-wide on both probes; the clusterer did not run.

## Per script — backfill-icons v5
Seven judge links (99 → 70 → 10 → 4 → 2 → 1 → 1 prompts; 187 answers authored), plus one final apply that wrote the last link.
- 98/100 linked to an icon. 2 stamped `iconId` NULL below the score floor: **口实** (pretext — best was an "Apologise" figure, 2/5) and **口白** (spoken narration — only bok choy surfaced, 1/5).
- **口络** (muzzle) re-captured on 4 passes because icons8 returned different first hits (Year of Goat, Badger, No Weapons, Horse, Dog); closed at att 3/3 on "Dog Leash" (score 3, weak).
- 反响 and 反骨 each re-captured once with their original first hit (nondeterministic search); settled on Applause and Rebel.
- 0 validator rejections, 0 errors.

## Sample judgments
- Accepted: 取灯儿 → Matchstick (5); 受降仪式 → White Flag (4); 口不应心 → Liar (4); 取模 → Percent (3, `%` = modulo); 口技 → Bird (3, birdsong imitation).
- Rejected homographs: Discord logo for 反间计, CS:GO logo for 反电子, Joint (cannabis) for 口条, Symfony logo for 古典乐, Washing Machine for 受洗命名, Male gender sign for 受性, Bok Choy for 口白, Lakers logo for 口湖.

## Uncertain / weak accepts (score 3)
口络 → Dog Leash; 反面人物 → Thanos (a branded villain stands in for "villain"); 受看 → Hairdresser; 口湖 (a place name) → Lake; 受试者 → Rat Silhouette.

## Guardrails
- No validator-protected rows in the batch; reviewed-field writes since run start: 0.
- `discoverable_without_level`: 0.
- Content-policy drops: 0.
