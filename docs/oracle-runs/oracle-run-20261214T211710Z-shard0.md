# Oracle run 2026-12-14T21:17Z — shard-0-2 (REFRESH, zh)

## Session budget
| Window | Util before | Rounds | Park |
|---|---|---|---|
| five_hour: no open window reported; weekly_all 12% (resets 2026-12-21T01:00Z) | 12% weekly | 1 | none |

Ended at the §6c convergence gate: `oracle-plan.js --words=<batch>` → `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261214T211710Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable --limit=50` (unsharded, sole refresher). Only pending step: `backfill-icons` v5 (always).
Batch: 不明就里,不易,不易之论,不是,不是味儿,不是东西,不景气,不智,不会,不服罪,不期而至,不标准,不欢而散,不止,不止一次,不正之风,不正常,不归路,不死不休,不死心,不比,不求人,不治,不法,不法分子,不注意,不消,不减当年,不测,不温不火,不济,不为过,不无,不无小补,不然,不争,不争气,不特,不独,不理,不甘,不甘人后,不甘后人,不甘心,不甘于,不由,不由分说,不由得,不由自主,不当紧

15 of the 50 rows were stamped without a judge prompt; 35 entered the judge loop.

## Per script — backfill-icons
- Judge chain: 4 links + 1 re-captured first-link prompt (nondeterministic icons8 search on 不景气: "Man In A Tuxedo" skin-type variants) — 35 + 1 + 32 + 18 + 7 = 93 answers authored, 0 validator failures.
- Linked (27): 不止→More Than, 不温不火→So So, 不明就里→Confused, 不易→Rubik's Cube, 不是东西→Lazy, 不智→Bad Decision, 不止一次→Repeat, 不死不休→Sword, 不测→Accident, 不济→Thumbs Down, 不无小补→Helping Hand, 不独→Plus, 不甘人后→Man Winner, 不甘于→Ambition, 不当紧→Low Priority, 不是味儿→Doubt, 不景气→Decline, 不服罪→Judge, 不期而至→Guest, 不欢而散→breakup, 不注意→Daydreaming, 不争→verified, 不争气→Sad Face, 不甘→Refuse, 不甘心→Angry, 不标准→Wrong, 不由分说→Stop Hand.
- Stamped iconId NULL (8): 不正常, 不由得, 不易之论, 不归路, 不求人 (backscratcher — icons8 search never returned one), 不消, 不减当年, 不甘后人.

## Uncertain / worth a human look
- Weakest accepts (3/5 metaphors): 不独→Plus, 不期而至→Guest (loses "unexpected"), 不服罪→Judge, 不死不休→Sword, 不甘→Refuse (chat bubble).
- Rejected as misleading/inappropriate: Truth Social logo for "truth", a Marvel "dictator" character, a "Hang" health-issue icon (for 不由得), an "Adults Only 18" logo for 不独, ADHD for 不注意.
- 不甘 surfaced a candidate from another word's search term ("not resigned to", 不甘心's) on link 2 — looks like search-term carry-over across sibling words; harmless here (rejected) but worth a look in `backfill-icons.js`.

## Guardrails
- `discoverable_without_level` = 0.
- No approved/flagged validation field touched (query = 0). Icons write `iconId` only.
- Content-policy drops: 0.
