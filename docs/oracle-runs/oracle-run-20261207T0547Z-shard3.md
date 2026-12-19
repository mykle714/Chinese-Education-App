# Oracle run 20261207T0547Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 05:47Z → end of round | 5% → 6% (5.4) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) returned 0 prompts across 0 scripts. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T054718Z-20261207T0547Z-shard3-new.sql.gz`. The server copy has already been pruned by a later shard's dump (KEEP=1 is shared across shards). A local copy is at `/tmp/s34/det-20261207T054718Z-20261207T0547Z-shard3-new.sql.gz`.

## Words promoted (25/25, none rejected)
回拜 (23787, L6); 大写 (27735, L4); 奥什 (29515, L6); 威末酒 (30487, L6); 写信 (33367, L2); 写字台 (33371, L4); 写死 (33379, L6); 写真 (33383, L5); 宽 (33387, L3); 宽容 (33407, L5); 宽带 (33411, L4); 宽衣解带 (33443, L6); 宽松 (33455, L5); 小写字母 (34255, L4); 展宽 (35195, L6); 布什尔 (36779, L6); 带宽 (37155, L5); 弄乱 (38659, L4); 弄到 (38663, L4); 弄平 (38671, L5); 弄短 (38683, L5); 弄虚作假 (38687, L6); 弄错 (38691, L3); 引经据典 (38815, L6); 微末 (40227, L6)

Corpus after the round: 41,814 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None. 宽衣解带 ("to undress") is not explicit.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (弄 only).

## Reviewer rejections (rewritten through the pipeline)
| Step | Word | Reason | Outcome |
|---|---|---|---|
| Long definition | 写信 | Reviewer rejected | Opus revision |
| Example sentence | 写真 #1 | unnatural_phrasing | Rewritten |
| Example sentence | 弄乱 #1 | unnatural_phrasing | Rewritten |
| Example sentence | 微末 #2 | unnatural_phrasing | Rewritten |
| Breakdown note | 写真 | sense_correction ("写 here means to depict") | Opus repair: "“Depict the real”: a portrait that captures someone true to life." |
| Breakdown note | 微末 | invented_imagery ("like the very end of a twig") | Opus repair: "“Tiny tip”: the outermost end of something, hence trivial and negligible." |

Breakdown notes: 13 accepted on first review, 2 repaired, 9 written as no note (写信, 写字台, 宽松, 展宽, 弄乱, 弄到, 弄平, 弄短, 弄错).

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 1, which is expected. 宽 is a single character, so the breakdown step does not apply to it. |
| Multi-character batch rows with no breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 0 prompts / 0 scripts |

## ⚠ Data issues (not fixed)
- **A1.5 reading fix:** 奥什 → ao4 shi2.
- **⚠ CLUSTER REVIEW:** 宽容, 布什尔.
- **弄's breakdown gloss is "alley".** That is the lòng reading (弄堂). Every 弄 word here uses the nòng reading, so 弄's char-level data is inconsistent. A cluster for "to do / to handle / to get" needs checking.
- **Transliterations tagged with placeholder breakdown senses:** 奥什, 布什尔, and 威末酒's 末. Each carries a review note.
- **Example-sentence seg-audit flags.** The glued segments were re-segmented correctly before tagging, and 7 segment exceptions were stored.
  - First pass: 大城市, 家的, 人们.
  - Second pass: 二/十六, 个人, 好多, 得到.
