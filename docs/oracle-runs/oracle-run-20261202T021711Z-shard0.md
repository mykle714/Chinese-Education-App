# Oracle run 20261202T021711Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window | session 59%; weekly_all 55% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T021711Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
莱切, 莱城, 莱山, 莱斯大学, 莱斯特, 莱索托, 莱西市, 莱赛尔, 蛋奶素, 行省, 见好就收, 规模, 贝加莱, 超模, 轻省, 造就, 酸奶油, 酸模, 阿得莱德, 云南省, 青海省, 体模, 高低不就, 高就, 黑龙江省.

Content screen (§3c): nothing was dropped. 体模 is an art-class life model, not explicit content.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- numbered-pinyin through frequency-score: 25/25.
  - 阿得莱德's tone was corrected per A1.5 to ā dé lái dé (tones 1222).
  - 轻省 keeps its neutral tone (qīng sheng).
  - Frequency scores: 4 for 规模 and 云南省, 3 for 11 words, 2 for the remaining 12 (place names and rare terms).
- cluster-definitions: 25/25.
  - Two words got more than one cluster:
    - 莱斯特: Leicester (city) / Lester (name).
    - 造就: to bring up / achievements.
  - CLUSTER REVIEW lines: 轻省 (reading and POS), 高低不就 (POS guessed as verb), 高就 (the honorific glosses were merged), 造就.
- long-definitions: 25/25, and the reviewer accepted every one. 云南省's draft (205 chars) was cut to fit the 200-char cap.
- longdef-citations: 0 prompts. Apply was still run, and all 25 rows came back "Nothing to translate".
- example-sentences: 25/25, 3 sentences per word. The reviewer accepted all of them.
  - Audit splits: 成了, 个人, 拍手, 他人, 大多, 做工, 里加.
  - Segmenter mis-splits the audit cannot merge were labelled best-fit: 烟台, 青岛, 巴布亚, 昆明, 哈尔滨 (into single characters), and 青岛市/区.
- classifier: 25/25. Five words got one:
  - 超模 位/名
  - 体模 位/名
  - 酸模 棵/株
  - 莱斯大学 所
  - 酸奶油 盒/杯
- breakdown-senses: 25/25. Senses were forced for transliteration characters that have no transliteration candidate, and each forced pick carries a reviewNote: 切, 特, 索, 赛/尔, 贝/加, 得/德. Also forced: 行省's 行 ("to do / to perform"), 造就's 就, 酸模's 模, 莱斯大学's 学.
- breakdown-elaboration: 25/25.
  - Sound notes for the 7 transliterations.
  - Image or origin notes for 蛋奶素, 行省, 见好就收, 规模, 轻省, 造就, 云南省, 青海省, 高低不就, 高就, 黑龙江省.
  - The other 7 words got no note.
  - The validator rejected 黑龙江省's first draft as invented_imagery. The repair ("named after the Amur River, called the Black Dragon River in Chinese") was accepted.
- superposition-groups: 0 prompts (46 characters already current). Apply was still run.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / clusters / difficulty | 0 |
| Validations on batch rows | 0 |
| discoverable_without_level | 0 |
| Breakdown / sentence sense orphans | nothing pending in the plan |
| zh discoverable (both shards; a moving subset) | 32592 |

## Flags for review
- 莱: the breakdown glosses it as "goosefoot" in every transliteration (莱切, 莱城, 莱斯特, 阿得莱德 …). Only the sound notes keep learners from being misled.
- Transliteration characters have no "(phonetic) transliteration syllable" cluster except 斯 and 阿, so breakdown senses had to be forced.
- The segmenter splits 哈尔滨, 烟台, 青岛 and 巴布亚 into single characters, and 青岛市区 into 青岛市/区. These are dictionary gaps; audits can only split segments, never merge them.
- 高就 and 高低不就: the 就 sense ("to take up a post") is missing from 就's clusters.
