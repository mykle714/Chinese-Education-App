# Oracle run 20261207T1047Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 10:47Z → ~11:17Z | 10% → 10.3% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) printed **0 prompts across 0 scripts**. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T104716Z-20261207T1047Z-shard3-new.sql.gz`. The server copy was already pruned, because KEEP=1 is shared across shards. A local copy is at `/tmp/s34/det-20261207T104716Z-20261207T1047Z-shard3-new.sql.gz`.

## Words promoted (25/25)
划圆防守 (14803, L6); 划时代 (14807, L5); 划破 (14811, L5); 划花 (14815, L6); 力大无穷 (14971, L5); 受益人 (18523, L5); 吃大锅饭 (19447, L6); 告示 (20755, L5); 回锅油 (23875, L6); 圆缺 (24491, L6); 埃森纳赫 (25439, L6); 夏 (26803, L2); 夏令时 (26807, L5); 夏利 (26811, L6); 夏奥会 (26815, L5); 夏州 (26823, L6); 夏时制 (26827, L6); 夏正民 (26831, L6); 夏洛特 (26835, L6); 夏至点 (26847, L6); 多多益善 (27163, L5); 大马士革 (28415, L6); 天妇罗 (28559, L5); 夫妇 (28995, L4); 奇缺 (29271, L6)

Corpus after the round: 42,283 discoverable zh rows. That count covers every shard, and it is a moving subset of the corpus.

## A1.5 reading fixes
- 受益人 → shòu yì rén
- 埃森纳赫 → āi sēn nà hè
- 夏: its readings were merged.

## Content-policy drops
None.

## Steps run
The full zh manifest, in planner order: numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts), example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups and classifier. Classifier only became applicable on the re-plan.

- **Example sentences:** converged.
  - Segmentation audit splits stored as exceptions: 以前天津, 天/亮, 新政策, 哪有人, 二十一, 第一个.
  - 划圆防守 s1: the audit flagged "他用", but the segmentation stayed 他/用.
  - ⚠ 夏州 s1: keeps a bad 陕/西/北部 split.
  - ⚠ Forced sense: 王 (used as a surname) was tagged "king / monarch", because 王 has no surname cluster.
  - The 夏 rewrite was accepted.
- **Breakdown senses:** 24 tagged. Review notes:
  - Transliteration characters have no phonetic label: 埃森纳赫, 夏洛特, 大马士革, 天妇罗 and 夏利.
  - Also noted: 圆缺 缺, 夏奥会 会, 夏州 夏 (the Xia dynasty vs. the Sixteen Kingdoms' Xia), 夏至点 至, 夏正民 正.
- **Breakdown notes:** 24 drafts. All 15 written notes passed review on the first try, so no repair chain was needed.
  - 9 were written as no note: 划破, 受益人, 告示, 夏利, 夏奥会, 夏州, 夏正民, 夫妇, 奇缺.
  - 4 are sound notes: 埃森纳赫, 夏洛特, 大马士革, 天妇罗.
  - 2 are origin notes:
    - 吃大锅饭 (the commune canteens).
    - 多多益善 (Han Xin's boast about how many troops he could lead).
  - The rest are image notes, e.g. 划时代 “Divide era”, 圆缺 “Full, lacking”.
- **Superposition:** 1 prompt.
  - 赫 (⿰赤赤): each 赤 was split into its 土 top and its lower body, giving 4 tiles.
- **Classifier:** 4 rows got classifiers and 21 got []:
  - 受益人 个/位
  - 告示 张/份
  - 天妇罗 份
  - 夫妇 对

## Clustering flags for human review
- The clusterer raised 4 CLUSTER REVIEW flags and 4 short-gloss reviews.
- There were no SENSE SPLIT or SENSE RENAMED lines.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 1. This is 夏, a single character, so no breakdown applies. Expected. |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 |
| Batch rows oracle-marked | 25 |
| Planner over the batch | 0 prompts / 0 scripts |

The planner reports **336** `sentenceSenseOrphan` rows corpus-wide (380 last round). They are owned by the `--discoverable` worker and are going down.
