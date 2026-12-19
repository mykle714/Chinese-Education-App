# Oracle run 20261206T064715Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T064720Z-20261206T064715Z-shard3-new.sql.gz` (copied out of `server/backups/`, because the shared KEEP=1 prune deletes it there).
- **Batch:** 永久和平, 永久性, 永无止境, 决胜, 决定, 决意, 决明子, 决算, 决议, 汉简, 炮, 炮儿局, 炮弹, 炮决, 为止, 乌审, 无止尽, 盘审, 炮手, 礼炮, 简史, 简单明了, 简短, 简笔画, 简表
- **Result:** all 25 promoted to `discoverable`. Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,594 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** none.
- **§5 checks:**
  - No promoted row has NULL partsOfSpeech, longDefinition, exampleSentences, frequencyScore or difficulty. Every multi-character row has breakdown.
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 77% at the last check (resets 2026-12-07T01:00Z).

## A1.5 pronunciation fix (pre-enrichment)
- 炮 (id 68691): set the primary reading to `pào` / `pao4` (the most popular cedict reading); tone restored to match.

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups, then classifier once the re-plan unblocked it.
- **Example sentences:** 3 per word, and 4 for 决胜.
  - The reviewer rejected two 决胜 sentences, both repaired and then accepted:
    - S0 "这场比赛将决胜冠军": target_word_misused.
    - S1 "谁能决胜": unnatural_phrasing.
- **classifier:** 11 words got a classifier, 14 did not.

  | Word | Classifier(s) |
  |---|---|
  | 决定 | 个/项 |
  | 决明子 | 粒 |
  | 决议 | 项 |
  | 汉简 | 枚 |
  | 炮 | 门 |
  | 炮弹 | 发/颗/枚 |
  | 炮手 | 名 |
  | 礼炮 | 响/发 |
  | 简史 | 部/本 |
  | 简笔画 | 幅/张 |
  | 简表 | 张/份 |
- **breakdown-senses:** 24/24.
- **breakdown-elaboration:** 8 notes and 16 null. The validator accepted all 8 first time.
  - 乌审 is a sound note. The over-cap retry shortened it to 80 characters or fewer.
  - 炮儿局 is an origin note: the Beijing cannon works (炮局) that became a jail.
  - 决明子 is an origin note: the plant was named for clearing the eyes.
- **superposition-groups:** 0 to author; all 36 characters were already current. Apply stamped all 24 word rows.

## Review notes
- **Example-sentence seg-audit splits:** 成了 (in 造成了), 跟人, 在地, 南边, 十一 (in 二十一), 准备好了, 不觉 (in 不觉得) and 才能 (才+能 "only then can").
- **Sense omitted for a missing cluster:**
  - 签 in 两国签了条约: there is no "to sign" cluster.
  - 尔 and 多 in 鄂尔多斯: neither has a transliteration sense.
  - 口 in 胡同口: the only labels containing "mouth" are mouth / classifiers, and none fits "entrance of an alley" precisely.
- **Breakdown senses that are best guesses (all have a reviewNote):**
  - 乌 and 审 in 乌审 (a transliteration)
  - 炮 in 炮儿局 (slang)
  - 为 in 为止
  - 了 and 单 in 简单明了
  - 笔 in 简笔画
  - 明 in 决明子
  - 境 in 永无止境
- **Clusterer flags:**
  - CLUSTER REVIEW: 决定, 决算, 炮, 炮儿局.
  - SHORT GLOSS: 决算, 炮.
- **SENSE SPLIT lines:** none.

## Anomalies / data gaps
1. 炮儿局's numberedPinyin is `pao4 r ju2`, but cedict writes the erhua syllable as `r5`. Left unchanged; worth a corpus-wide check of how erhua syllables are stored.
2. Single-character clusters are missing common senses (签 "to sign"; transliteration senses for 尔/多). The tagger can only omit, so sentence tags for those tokens carry no sense.
