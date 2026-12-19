# Oracle run 20261202T031714Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window (resets 2026-12-02T08:10Z) | session 10%; weekly_all 56% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T031714Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
不分情由, 不由得, 丹佛, 丹宁, 丹尼斯, 丹巴县, 丹方, 丹东市, 丹毒, 丹江口市, 丹皮, 丹药, 丹阳市, 丹青, 丹麦包, 事由, 交由, 任由, 来由, 假公济私, 八二丹, 八宝丹, 公私, 公私合营, 南苏丹.

Content screen (§3c): nothing was dropped.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained.
- numbered-pinyin through long-definitions: 25/25.
  - 假公济私: its lead gloss is a noun phrase ("abuse of office") on a verb idiom. Worth a validator look.
  - 八二丹 and 八宝丹 are obscure TCM preparations. Many words in the batch are proper nouns or place names, which is how the planner's commonness ranking surfaces the 丹 family.
- example-sentences: 25/25, 3 sentences per word. The reviewer accepted all of them.
  - Multi-sense words also got single-sentence sense requests:
    - 丹宁: tannin.
    - 事由: "matter / purpose" (subject line) and "work / job". The "work / job" sense is dialectal.
    - 任由: "regardless of", used as a conjunction.
  - Audit splits: 家老, 别的, 得了, 过从, 到处, 成了, 多用.
    - One audit (得了丹毒) was first answered `[]` by a bulk-accept. It was corrected to `["得了"]` before apply, and the re-segmented labeler was answered.
  - Mis-splits the audit cannot report (it only judges multi-character segments) were labelled best-fit:
    - 沈阳 → 沈/阳.
    - 成都 → 成/都: 成 is tagged "Chengdu (abbr.)", and 都 has no correct candidate, so it is tagged "capital city".
  - 一家 ("a [shop]") has no numeral sense among its candidates, so it is labelled numeral with no sense.
- classifier: 25/25. Four words got one:
  - 丹药 颗/粒
  - 丹麦包 个
  - 丹青 幅
  - 事由 件
- breakdown-senses: 25/25. Senses were forced for transliteration and proper-name characters that have no transliteration candidate, and each forced pick carries a reviewNote: 丹 in 丹佛/丹宁/丹尼斯/南苏丹/丹麦包, 宁, 佛, 巴, 麦, 阳. Also flagged: 不由得's 由/得 and 丹麦包's 包 ("bag", since there is no "bun" candidate).
- breakdown-elaboration: 25/25.
  - Sound notes: 丹佛, 丹宁, 丹尼斯, 丹麦包, 南苏丹.
  - Image or origin notes: 丹东市 (renamed from "Pacify East" in 1965), 丹毒, 丹江口市, 丹药, 丹青, 假公济私, 八二丹, 八宝丹, 丹皮.
  - The other 11 words got no note.
  - The validator rejected two first drafts as factual_error:
    - 丹巴县: the "Tibetan sound" claim was wrong. The repair was no note.
    - 丹皮: 丹 here clips 牡丹 "peony"; it is not the colour red. The repair, “Peony skin”, was accepted.
- superposition-groups: 0 prompts (39 characters already current). Apply was still run: 25 of 25 rows complete.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / classifier / difficulty | 0 |
| Reviewed fields touched since run start | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus-wide) | 0 |
| zh discoverable (a moving subset, still being backfilled) | 32642 |

## Follow-ups for a human
- 假公济私: the lead gloss is a noun phrase on a verb idiom.
- 事由's "work / job" sense is dialectal. Its example sentence (找了个事由) may read oddly to learners.
- The segmenter splits single-character city names (沈阳, 成都), and the segmentation audit has no way to report a single-character mis-split.
