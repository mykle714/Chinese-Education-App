# Oracle run 20261203T044714Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T044717Z-20261203T044714Z-shard1-new.sql.gz`. It was written successfully but has since been pruned by shard 0's 05:17 dump (`DET_BACKUP_KEEP=1`).
- **Usage at end:** session 20%, weekly 84%. The weekly cap is 85%, so the next round will likely be parked at launch.
- **Batch (25):** 鼓风, 鼓点子, 鼓鼓的, 一股子, 一股脑, 中盘股, 二婚, 五股乡, 光滑, 八股, 公股, 台股, 合股, 圆滑, 地滑, 大婚, 大股东, 失婚, 婚事, 婚假, 婚前, 婚外, 婚书, 婚神星, 婚变
- **§3c drops:** none.
- **Scripts run:**
  1. numbered-pinyin
  2. dictionary-breakdown
  3. parts-of-speech
  4. word-forms
  5. hsk
  6. process-definitions (19 rows)
  7. frequency-score
  8. cluster-definitions
  9. long-definitions
  10. longdef-citations: 0 prompts; apply ran with Updated 0.
  11. example-sentences
  12. breakdown-senses (24 rows)
  13. breakdown-elaboration
  14. superposition-groups: 2 characters, 滑 and 股.
  15. classifier: unblocked by parts-of-speech and picked up by the planner re-run.
- **Result:** 25 of 25 promoted (dry run, then apply).
- **Convergence:** the planner re-run over the batch (`--shard=1/2`) returned 0 prompts across 0 scripts. That check was repeated after the 大股东 note re-decision below.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Batch rows with POS, long definition, 3 example sentences, frequency score, breakdown, classifier and difficulty | 25 of 25 |
  | Validations touching batch rows | 0 |
  | Discoverable rows without a level (corpus-wide) | 0 |

## Review flags
- ⚠ **Cluster review** flagged 婚前, 鼓点子, 鼓风, 二婚 and 一股子/台股. No SENSE RENAMED or SENSE SPLIT lines were reported.
  - Multi-cluster words: 二婚, 八股, 合股, 鼓风.
- **Long definitions:** the reviewer rejected two drafts and the adjudicator picked the opus draft for both.
  - 婚外: the draft cited the idiom 婚外情, which contains the headword.
  - 婚假: the draft used a regional sentence.

  Separately, the POS violation code reported for 婚前 was "missing_tag", which is a misnomer for what was actually wrong.
- **Example sentences:** the reviewer flagged two sentences. Both were rewritten:

  | Word | Original | Problem | Rewrite |
  |---|---|---|---|
  | 大股东 | 最大的大股东 | redundant | 这家银行的大股东是谁？ |
  | 鼓风 | 拉动鼓风 | unnatural | 他用风箱往炉子里鼓风… (sense "to blow air with bellows") |

  Segmentation exceptions: 的话, 得很, 有一点, 个人, 过得, 家人, 多年 and 他用.
- ⚠ **股 has no sense clusters**, so every 股 word (一股子, 一股脑, 中盘股, 五股乡, 八股, 公股, 台股, 合股, 大股东) shows the breakdown gloss **股 = thigh**. For the stock words this is the wrong sense; "share / stock" or "strand" is what applies. Character 股 needs to be clustered. That is shard 0's refresher scope or a dedicated pass.
- **Breakdown senses:** the closest label was used where no candidate fits the in-word meaning:

  | Word | Character | Label used | Why |
  |---|---|---|---|
  | 台股 | 台 | "platform, stage" | 台 abbreviates Taiwan |
  | 光滑 | 光 | "bare / uncovered" | no "smooth / glossy" candidate |
  | 中盘股 | 盘 | "market prices" | the stock-market board |
  | 鼓风 | 鼓 | "to bulge / swell" | — |
  | 一股脑 | 脑 | "head" | — |

- **Breakdown elaboration:** 9 notes: 一股子, 光滑, 八股, 合股, 圆滑, 婚神星, 婚变, 鼓风, 鼓鼓的.
  - 一股脑: the "head and all" draft was rejected as invented imagery, so the word has no note.
  - 八股: the first note was over the 100-character cap. The retry was accepted.
  - 大股东: an "east seat = host" note was first accepted. It was then re-decided to null with a single-word `--force` run, to stay consistent with the previous round's rejection of the same story for 财东 as possible folk etymology.
- **Classifier:** 25 updated, 8 with a measure word:

  | Word | Measure words |
  |---|---|
  | 中盘股 | 只 |
  | 八股 | 篇 |
  | 地滑 | 次 / 场 |
  | 大股东 | 位 / 个 |
  | 婚事 | 门 / 桩 |
  | 婚书 | 份 / 纸 |
  | 婚神星 | 颗 |
  | 婚变 | 场 / 次 |

## Carry-overs
- None.
