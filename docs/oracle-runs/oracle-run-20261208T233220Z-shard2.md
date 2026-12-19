# Oracle run 20261208T233220Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-08 23:32Z → ~00:30Z | 52% → 52% (51.6 precise) | not reported (null) | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261208T233220Z-20261208T233220Z-shard-2-4.sql.gz`. Another shard's later backup may prune it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
荣景#58286 L6 · 荣归故里#58290 L6 · 荣登#58294 L6 · 荣美#58298 L6 · 此时此刻#60078 L5 · 民宿#61306 L4 · 泰拳#63754 L5 · 浮梁县#64602 L6 · 深刻#65546 L5 · 清教徒#65854 L6 · 温宿#66614 L6 · 无时无刻#69318 L5 · 片刻#70790 L5 · 版刻#70814 L6 · 狗拳#71590 L6 · 谷梁#81050 L6 · 粉拳#83138 L6 · 经验丰富#85238 L4 · 圣徒#88362 L6 · 肌球蛋白#89010 L6 · 肌肉#89014 L4 · 肌肉组织#89018 L6 · 肌电图#89026 L6 · 股二头肌#89090 L6 · 兴荣#91442 L6

- Rejected by the promoter: none.
- Corpus zh discoverable: **45,671** after this round (45,572 at the end of the previous shard-2 round). The count is a moving subset, and the other shards promote in parallel.

## Per script
- **numbered-pinyin, dictionary-breakdown, process-definitions-array, POS, word-forms, hsk-level:** each converged.
- **frequency-score:**

  | Score | Words |
  |---|---|
  | 4 | 民宿, 深刻, 经验丰富, 肌肉 |
  | 3 | 此时此刻, 泰拳, 无时无刻, 片刻 |
  | 1 | 荣美, 谷梁, 肌球蛋白 |
  | 2 | the rest |
- **clusters:** 25 updated. 民宿 and 无时无刻 have more than one cluster. One short-gloss review line: `民宿 [short-term rental] → "short-term rental" (prepended)`. There were no SENSE RENAMED or SENSE SPLIT lines.
- **long definitions:** 25 updated. The validator rejected 此时此刻 and 片刻 for `restates_gloss`, and their retries won the adjudication. I trimmed the 荣归故里 draft (232 → 180 characters) before applying it.
- **longdef-citations:** 0 prompts. Apply was run.
- **example-sentences:** the reviewer rejected 荣登 sentence 2 for `unnatural_phrasing`. Its rewrite, 哪家公司今年【荣登】全球最有价值品牌排行榜榜首？, passed.
  - The seg-audit stored segment exceptions on 8 of 72 sentences. The flagged splits:
    - 不在, twice: the two 无时无刻不在 sentences
    - 要是, in 心脏主要是
    - 我去, in 医生让我去
    - 的话, in 老师的话
    - 史上, in 印刷史上
    - 有了
    - 才能, in 怎样才能
  - Tagger: the first round accepted a few function-word tags without number/tense (以后, 下, 里, 东, 完, 出, 是, 起来). The script accepts those tags, so this note only records it.
- **classifier:** 8 words got a classifier: 民宿 家/间 · 版刻 块/幅 · 清教徒 名/个 · 圣徒 位/名 · 肌电图 张/份 · 肌肉 块 · 狗拳 套 · 股二头肌 块. 17 got `[]`.
- **breakdown-senses:** 25 updated. Review notes:
  - 泰 in 泰拳 means Thailand. No candidate label has that sense, so the closest one was picked.
  - 浮梁县, 温宿 and 谷梁 are place names or surnames, so their literal senses were picked.
  - 片刻 片 means a small sliver.
  - 粉拳 粉 is pink/dainty.
  - 肌球蛋白 蛋白 means protein.
- **breakdown-elaboration:** 10 words got no note: 荣美, 此时此刻, 浮梁县, 温宿, 谷梁, 经验丰富, 肌肉, 肌肉组织, 肌电图, 兴荣. All 15 image drafts passed the validator.
- **superposition-groups:** 0 prompts. All 46 characters were already current. Apply was run.

## Guardrail evidence
| Check | Result |
|---|---|
| Batch discoverable after promote | 25/25 |
| Discoverable rows with no level | 0 |
| Validator approve/flag rows on batch entries | 0, so there was nothing to overwrite |
| Cross-row drift (planner re-run) | none reported |

## For review
- 肌肉 (id 89014) has malformed pinyin stored as `jī roù`. It also shows in 肌肉组织 as `jī roù zǔ zhī`. The tone mark should be on the u: ròu. This is the same pattern as the earlier 构 goù and 税后 hoù findings.
