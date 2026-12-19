# Oracle run 20261206T094725Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T094725Z-20261206T094725Z-shard3-new.sql.gz` (copied out of `server/backups/`, because the shared KEEP=1 prune deletes it there).
- **Batch (24):** 密谋, 床戏, 床头, 形象艺术, 微静脉, 才艺, 卷扬机, 扬中市, 扬基, 扬州市, 扬眉, 扬菜, 扬长而去, 文艺兵, 新艺拉玛, 棕, 棕树, 棕背伯劳, 棕胸雅鹛, 棕顶树莺, 武艺高强, 水池, 池上乡, 沙池
- **Result:** all 24 promoted to `discoverable`. Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,890 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** 床友 ("sex partner"), dropped as explicit-sexual before enrichment (§3c). 床戏 ("sex scene", a film term) was kept: it is a neutral industry word, and its sentences and notes stay non-explicit.
- **§5 checks:**
  - No promoted row has NULL partsOfSpeech, longDefinition, exampleSentences, definitionClusters, frequencyScore or difficulty.
  - 0 discoverable rows are missing a level (L1 319, L2 505, L3 1,151, L4 4,045, L5 11,576, L6 23,294).
  - No validator-protected field was touched (validations created since 09:47Z = 0).
  - The planner printed no breakdown-sense or sentence-sense orphan drift line.
  - weekly_all was 80% at the last check.

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups.
- **word-forms / short-gloss:** I fixed the 武艺高强 gloss to "highly skilled", and changed 棕胸雅鹛's gloss to "babbler" to keep it short.
- **cluster-definitions:** the CLUSTER REVIEW flags were 床头 (bedside vs headboard), 棕 (palm vs brown) and 水池 (sink vs pool/pond).
- **long-definitions:**
  - 水池: my reviewer rejected the first draft, and the adjudicator picked the opus retry.
  - 扬眉: I removed the citation of 扬眉吐气, because it contains the headword.
- **Example sentences:** 3 per word, ran in three seg-audit → tagger rounds. Seg-audit glue fixes: 个人, 三台, 坏了, 得很, 老师, 个展, 别的, 头上, 天才.
  - The 扬基 S1 sentence has 棒 | 球队 mis-split. That is a split error, not a glue error, so seg-audit could not repair it. Follow-up item.
- **classifier:**

  | Word | Classifier |
  |---|---|
  | 床戏 | 场 |
  | 微静脉 | 条 |
  | 才艺 | 项 |
  | 卷扬机 | 台 |
  | 扬菜 | 道 |
  | 文艺兵 | 名 |
  | 棕树 | 棵 |
  | 棕背伯劳, 棕胸雅鹛, 棕顶树莺 | 只 |
  | 水池, 沙池 | 个 |

  Every other word got [].
- **breakdown-senses:** 23/23. BREAKDOWN SENSE REVIEW flags: 床头, 微静脉, 扬中市, 扬基, 扬长而去, 新艺拉玛, 棕背伯劳, 池上乡. Most of them are 扬 = "scattering (in the wind)" (the only cluster available) used as a name or sound element.
- **breakdown-elaboration:** 10 notes and 13 null.
  - Sound notes: 扬基 (Yankee) and 新艺拉玛 (Cinerama).
  - Origin note: 扬菜 (扬 = Yangzhou).
  - Image notes: 床戏, 卷扬机, 文艺兵 and the three bird names.
  - I rejected 扬长而去's "long stride" image as invented_imagery, because 扬长 means "in a grand, carefree manner". The repair is null.
- **superposition-groups:** 0 rows to cover.
