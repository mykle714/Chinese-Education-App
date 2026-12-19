# Oracle run 20261202T111713Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window (resets 2026-12-02T13:10Z) | session 33%; weekly_all 62% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T111713Z-20261202T111713Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
私交, 私信, 私利, 私家, 私密, 私情, 私房, 私房钱, 私教, 私有, 私有化, 私营, 私生女, 私生子女, 私产, 私立, 私第, 私自, 私处, 私卖, 私通, 私隐, 红毛丹, 结社自由, 听天由命.

Content screen (§3c): nothing was dropped. 私处 (private parts) and 私通 (illicit affair / secret collusion) are anatomical or legal terms. Their glosses and sentences are clinical or neutral; 私通's example sentence uses the collusion sense.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained.
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, frequency-score: 25/25.
- hsk-level:
  - HSK4: 私信, 私教, 私立.
  - HSK5: 私交, 私利, 私家, 私密, 私房钱, 私有, 私有化, 私营, 私自, 红毛丹.
  - HSK6: the other 12.
- cluster-definitions: 25/25. CLUSTER REVIEW flags are listed below.
- long-definitions: 25/25. The reviewer rejected the 私处 draft for register commentary; after the retry, the adjudicator picked the Opus version. No longDef cites a chengyu that contains the headword.
- longdef-citations: stamped 25/25, Updated 0 (no embedded Chinese).
- example-sentences: 25/25.
  - The reviewer rejected 8 sentences: 私交, 私房, 私立, 私第, 私生子女, 私通, 私隐, 听天由命. All were repaired and the re-reviews accepted them.
  - The first retry answers for the multi-sense words 私房, 私立 and 私通 left out `"sense"`, and `finalizeSentence` silently kept the original sentence. I re-answered them with `sense` before the next apply.
  - Mis-glued segments the audit caught and re-split: 家的, 一家, 不对, 完了, 成了, 经济发展, 得很.
- classifier: 25/25. Nine words got a classifier:
  - 私信 封/条; 私房 套/间/栋; 私房钱 笔; 私教 位/个
  - 私生女 个; 私生子女 个; 私产 份/处; 私第 座/处; 红毛丹 个/颗
- breakdown-senses: 25/25. No character was omitted. Review notes:
  - 红毛丹: 丹 was tagged "pellet / powder (medicine)" (no exact sense).
  - 结社自由: 结 was tagged "to tie / a knot" and 由 "to follow".
  - 私房钱: 房 was tagged "house / room".
  - 私处: 处 was tagged "part / aspect".
  - 私情: 情 was tagged "emotion, feeling".
- breakdown-elaboration: 25/25.
  - Image notes (5): 私房钱, 私生女, 私生子女, 红毛丹, 听天由命.
  - 私自: the validator rejected the draft (restates_definition), and the repair was no note.
  - The other 19 words got no note.
- superposition-groups: 0 prompts (33 characters already current). Apply was still run: 25 of 25 rows complete.

## Cross-row drift
`rows_with_orphaned_sense` is **0** at the end of the round.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty | 0 |
| Reviewed fields touched since run start | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus-wide) | 0 |
| zh discoverable (a moving subset, still being backfilled) | 32892 |

## Follow-ups for a human
- CLUSTER REVIEW flags:
  - 私信: the DM sense was split from "personal letter".
  - 私密: "secret" could merge into another cluster.
  - 私房: the "private ownings" gloss.
  - 私第: literary register.
  - 私自: "private / personal" is doubtful.
  - 私卖: the neutral "sell privately" sense.
  - 听天由命: nuance.
- SHORT GLOSS REVIEW:
  - 私生女 → "illegitimate girl"
  - 红毛丹 → "rambutan"
  - 结社自由 → "freedom to associate"
  - 私房钱 → "secret savings"
  - 私立 → "privately run"
  - 私自 → "without permission"
  - 私通 → "to collude secretly"
  - 听天由命 → "to resign to fate"
- Forced breakdown-sense picks: 红毛丹's 丹, and 结社自由's 结 and 由.
