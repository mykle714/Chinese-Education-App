# Oracle run 20261202T001712Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window | session 34%; weekly_all 53% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T001712Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
布莱尔, 师奶, 广东省, 建模, 弹性模量, 成就感, 托莱多, 斯莱特林, 断奶, 曲麻莱, 模型, 模子, 模式, 模式种, 模态, 模样, 模特, 正模标本, 归省, 毒奶粉, 江南省, 江苏省, 河南省, 洗面奶, 海南省.

Content screen (§3c): nothing was dropped.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- numbered-pinyin through clusters: 25/25. 模样 keeps the cedict reading mú yàng; cedict also lists mó yàng.
- CLUSTER REVIEW lines:
  - 师奶: Cantonese origin, regional register.
  - 模态: POS uncertain.
  - 归省: literary register.
- long-definitions and citations: 25/25.
- example-sentences:
  - The reviewer rejected one sentence. The 模态 sentence used 多模态, so the target word was misused; the retry wrote "视觉和听觉是两种不同的【模态】吗？".
  - The segmentation audits split 里加, 成了, 他用, 完了 and 不准.
  - The labeler had to force sense picks for characters from unsegmented proper names: 广州, 郑州, 安徽, 江苏.
- classifier: 25/25. Seven words got a classifier: 师奶 个/位, 模型 个, 模子 个, 模式 种, 模特 个/位/名, 正模标本 件/个, 洗面奶 瓶/支. The other 18 are empty.
- breakdown-senses: 25/25. Senses were forced for transliteration characters (布莱尔, 托莱多, 斯莱特林, 曲麻莱), for 奶 in 师奶, for 就 in 成就感, and for 标/本 in 标本. Each forced pick carries a reviewNote.
- breakdown-elaboration: 25/25.
  - The validator rejected two notes, and each was replaced by a retry:
    - 师奶: the 师傅+奶奶 story is folk etymology, so it now gives the teacher's-wife origin.
    - 广东省: the Liangguang "two wide lands" claim was wrong, so it now cites the Guangnan East circuit.
  - The 江苏省 origin note lacked its opening literal translation and was retried.
  - Sound notes: 布莱尔, 托莱多, 斯莱特林, 曲麻莱, 模特.
- superposition-groups: 0 prompts. Apply was still run, which marked all 25 rows complete.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty | 0 |
| Validations created since 00:17Z | 0 |
| discoverable_without_level | 0 |
| Breakdown / sentence sense orphans (`--discoverable` planner) | nothing pending |
| zh discoverable (both shards; a moving subset) | 32492 |

## Flags for review
- 省 in the province words (广东省, 江南省, 江苏省, 河南省, 海南省) still shows the breakdown gloss "(bound form) to come to realize". It should mean province. This is the same defect as last round's 山东省, and it lives in the dictionary-breakdown step.
