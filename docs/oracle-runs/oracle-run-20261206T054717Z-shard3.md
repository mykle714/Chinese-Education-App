# Oracle run 20261206T054717Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Backup:** `/tmp/s34/det-20261206T054726Z-20261206T054717Z-shard3-new.sql.gz` (copied out of `server/backups/` because the shared KEEP=1 prune deletes it there).
- **Batch:** 放马后炮, 整, 整个, 整地, 整天, 整密, 整形外科, 整整齐齐, 整日, 整流器, 整装待发, 整队, 整点, 书简, 有决心, 止痛剂, 止血, 残兵败将, 残奥, 残局, 残暴, 残次, 残民害物, 残留, 水炮车
- **Result:** all 25 promoted to `discoverable` (difficulty 5–6 for most). Converged: the planner re-run over the batch reports 0 prompts across 0 scripts. Corpus: 40,495 zh discoverable (a moving subset; includes other shards' promotions).
- **Content-policy drops:** none.
- **§5 checks:**
  - All 25 rows have partsOfSpeech, longDefinition, longDefinitionCitations, wordForms, exampleSentences, frequencyScore, classifier and difficulty. All 24 multi-character rows have breakdown (整 is single-character).
  - 0 discoverable rows are missing a level.
  - No validator-protected field was touched.
  - Breakdown-sense orphans across the corpus: 0.
  - weekly_all was 75% at round end (resets 2026-12-07T01:00Z).

## A1.5 pronunciation fixes (pre-enrichment, rows not yet discoverable)
- 残奥: `cán ao` → `cán ào` (tone 24), matching cedict's Can2 Ao4.
- 放马后炮: `fàng mǎ hoù pào` → `fàng mǎ hòu pào`.

## Scripts run (manifest order)
- The full zh manifest, from numbered-pinyin through superposition-groups, then classifier once the re-plan unblocked it.
  - Long-definitions: 25/25. One retry, for 整's "to tinker with" sense; the adjudicator picked the opus retry.
  - Example sentences: 3 per word, and 4 for 整. The reviewer accepted all of them.
- classifier: 5 words got a classifier, 20 did not.

  | Word | Classifier(s) |
  |---|---|
  | 整流器 | 个 |
  | 书简 | 封 |
  | 止痛剂 | 种/片 |
  | 残局 | 盘/局 |
  | 水炮车 | 辆 |
- breakdown-senses: 24/24.
- breakdown-elaboration: 13 notes and 11 null.
  - The validator rejected 残暴, 残次 and 残留 as restating the definition; all three were repaired to "no note".
  - 书简 is an origin note (letters on bamboo slips).
  - 放马后炮 is explained through the Chinese-chess cannon/horse picture.
- superposition-groups: 0 to author; all 44 characters were already current. Apply stamped all 24 word rows.

## Review notes
- **Example sentences:** seg-audit splits were 完了, 坏了 (twice, including 整's 4th sentence), 准备好了 and 还有.
- **Breakdown senses:** these are best-guess labels:
  - 整 in 整密 ("tidy / in good order")
  - 点 in 整点 ("o'clock"; the word's primary cluster is "on the hour", although its example sentence uses the lattice-point sense)
  - 局 in 残局 ("situation" rather than the chess "game / round")
- **Breakdown glosses:** 残 shows as "to destroy" in every 残- breakdown. In 残留, 残局 and 残次 it really means "remnant / damaged". The elaboration notes silently used the right sense, but the breakdown gloss itself is the generic one.
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **Systemic `où` tone-mark misplacement in det pinyin.** 放马后炮 had `hoù`, and the previous round found 受审 `shoù`. 后盖 and 后送医院 have it too. The tone mark sits on `u` instead of `o`, which looks like an import defect. No manifest step repairs pinyin, so rows already discoverable keep it. A corpus-wide scan (`pinyin LIKE '%où%' OR LIKE '%oú%' …`) plus a repair should go into the pipeline, not a one-off fix.
2. **Corpus-wide `sentenceSenseOrphan` drift was not re-measured** (this batch had no drift, so the planner doesn't print the corpus figure). The last reading was 37.
