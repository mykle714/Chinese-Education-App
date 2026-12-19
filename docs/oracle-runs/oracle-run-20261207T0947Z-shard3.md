# Oracle run 20261207T0947Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 09:47Z → ~10:30Z | 9% → 10% (9.5) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) printed **0 prompts across 0 scripts**. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T094716Z-20261207T0947Z-shard3-new.sql.gz`. The server copy was already pruned, because KEEP=1 is shared across shards. A local copy is at `/tmp/s34/det-20261207T094716Z-20261207T0947Z-shard3-new.sql.gz`.

## Words promoted (25/25)
下划线 (1887, L5); 下锅 (2047, L5); 主妇 (3907, L5); 主播 (3943, L4); 二产妇 (4783, L6); 二锅头 (4863, L5); 人穷志短 (5879, L6); 仁怀市 (6035, L6); 来电显示 (7707, L5); 做操 (9171, L4); 传播 (9711, L4); 传染 (9719, L4); 传染病学 (9723, L6); 内胆 (11163, L6); 公益金 (11867, L6); 公示 (11875, L5); 其乐无穷 (12179, L6); 分锅 (13563, L6); 划不来 (13727, L5); 划船机 (13735, L5); 初夏 (13799, L4); 划一不二 (14795, L6); 划价 (14799, L6); 拜拜 (46195, L2); 顶棒 (117399, L6)

**拜拜 is unblocked.** It had been stalled on breakdown-senses for three rounds (06:47Z, 07:47Z, 08:47Z) because 拜 (46178, shard 2) had no clusters. 拜 now has clusters, so breakdown-senses stamped 拜拜 and it promoted.

Corpus after the round: 42,208 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None.

## Steps run
The full zh manifest, in planner order, finishing with example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups and classifier. Classifier only became applicable on the re-plan.

- **Example sentences:** written for the whole batch.
  - The reviewer rejected two, and both were repaired:
    - 人穷志短 (unnatural_phrasing) → 老人常说"【人穷志短】"，可他穷的时候也从没放弃过梦想。
    - 传染 (target_word_misused) → 这种病【传染】得很快，大家要戴口罩。
  - Segmentation audit splits stored as exceptions: 得很 (传染), 不觉 (你不觉得), 花都 (花都开了).
- **Breakdown senses:** 24 tagged, plus 拜拜. Review notes:
  - 二锅头: 头 = first / leading.
  - 来电显示: 电 = telegram / to send by wire.
  - 分锅: 锅 here is slang for blame, and no candidate sense covers it.
  - ⚠ 拜拜: 拜 tagged "to extend greetings". It is really a phonetic loan of "bye-bye".
  - 仁怀市, 划一不二 and 划价 also carried review notes.
- **Breakdown notes:** 24 drafts.
  - 5 were written as no note: 下锅, 仁怀市, 传播, 划船机, 初夏.
  - 11 were accepted.
  - 8 were rejected:
    - 下划线, 二产妇, 公益金 and 公示 only restated the definition. They were repaired to no note.
    - 做操 and 其乐无穷 corrected a gloss in the note text (sense_correction). Both were repaired.
    - 传染 used an invented dye simile. It was repaired to “Pass on, catch”.
    - 划不来 put the characters out of order. It was repaired to “Pay not come”.
    - All four repaired notes then passed review.
  - Sample notes:
    - 二锅头: “Second pot head”: distillers kept the prized middle run of liquor, after the first pot of cooling water was swapped for a second.
    - 拜拜: Chosen for sound, to spell out “bye-bye”. The worship sense is a separate, native use.
- **Superposition:** 2 prompts.
  - 妇: 女 | 彐.
  - 操: 扌 | three 口 | 木.
  - The other characters in the batch were already current.
- **Classifier:** 10 rows got classifiers and 14 got []:
  - 下划线 条/道
  - 主妇 位/个
  - 主播 位/个/名
  - 二产妇 位/名
  - 二锅头 瓶/杯
  - 内胆 个
  - 公益金 笔
  - 公示 份
  - 划船机 台
  - 顶棒 根

## Clustering flags for human review
- 主妇: hostess and housewife were kept in one cluster.
- 传染: the verb and adjective senses share one cluster.
- 拜拜: the bai4 bai4 reading was assumed. Check it against the colloquial bái bái / bāi bāi.
- 下划线, 主播 and 分锅 were split into several clusters.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 |
| Batch rows oracle-marked | 25 |
| Planner over the batch | 0 prompts / 0 scripts |

The planner reports **380** `sentenceSenseOrphan` rows corpus-wide (429 last round). They are owned by the `--discoverable` worker and are going down.
