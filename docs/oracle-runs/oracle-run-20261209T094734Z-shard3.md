# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r0947

**Batch (24, all promoted):** 贫, 责编, 辞官, 辞格, 辞退, 野生植物, 开明君主, 阿昌, 阳盛, 隐花植物, 双拼, 面谢, 显花植物, 食虫植物, 马服君, 鲜, 鲜奶, 鲜明个性, 鲜为人知, 鲜血, 黑喉潜鸟, 不免一死, 不折不扣, 不触目

**Backup:** `server/backups/det-20261209T094734Z-shard3-4-new-r0947.sql.gz`. Another shard's KEEP=1 backup may since have pruned it. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

**Scripts run (oracle export/apply), in order:**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech
- word-forms, hsk-level, frequency-score, cluster-definitions
- long-definitions, longdef-citations
- example-sentences: 24 words written.
- classifier: 24 rows, 11 with a classifier.
- breakdown-senses: 22 multi-character rows.
- breakdown-elaboration: 22 drafts. 11 got a note and 11 were null; the validator accepted all 11 notes.
- superposition-groups: 2 characters, 扣 and 触.

**Convergence:** the planner over the batch (`--shard=3/4 --full`) returned 0 prompts across 0 scripts. Promotion: the dry run found 24/24 ready, then `--apply` promoted 24/24, with 0 not ready.

**Levels, frequency and classifier** (word id · difficulty · freq · clf):
- 不免一死 2175·6·2
- 不折不扣 2515·5·3
- 不触目 2823·6·2
- 贫 102155·5·3
- 责编 102319·6·2·位名
- 辞官 105767·6·2
- 辞格 105771·6·1·种
- 辞退 105779·5·3
- 野生植物 109935·5·3·种株
- 开明君主 112515·6·2·位
- 阿昌 113479·6·1
- 阳盛 114259·6·2
- 隐花植物 114587·6·1·种株
- 双拼 115027·6·3·份
- 面谢 116939·6·2
- 显花植物 118219·6·1·种株
- 食虫植物 118659·6·2·种株
- 马服君 119523·6·1
- 鲜 121451·4·4
- 鲜奶 121459·4·4·瓶杯盒
- 鲜明个性 121463·5·3
- 鲜为人知 121467·5·3
- 鲜血 121475·5·3·滴摊
- 黑喉潜鸟 122947·6·1·只

**Verification (§5):**
- Validations touched since run start: 0.
- Discoverable rows without a 1–6 difficulty: 0.
- Batch rows with a null required field: 2, both expected. 贫 and 鲜 have `breakdown` NULL because dictionary-breakdown applies only to multi-character words.
- Corpus-wide orphaned breakdown senses: 0, so no rise.
- Corpus discoverable: 46,675. This is a moving subset.

**Usage:** weekly_all ~64% at start, 65% at end (resets 2026-12-14T01:00Z). Not parked, no resume note written.

**Content:** no content drops.

## Review lines
- **A1.5 pronunciation fixes:**
  - 阿昌 had toneless pinyin from the capital-A import bug and was set to ā chāng. 64 discoverable rows still start with "a ".
  - 不折不扣 is stored as "bù zhé bù koù", with the tone mark on the wrong vowel. This is the corpus-wide où defect, not fixed here.
- **Example sentences:**
  - 鲜: the 尝个鲜 noun-coverage prompt was answered twice, which produced a duplicate sentence. The reviewer rejected it as a duplicate, and the rewrite 这种花在北方【鲜】有人种。 ("rare / few", adverb) was accepted.
  - Seg-audit split flags: 一说 (in 一说起来), 直流 (in 鲜血直流), 有的 (in 所有的), 种花 (in 这种花).
  - 每个人物 was flagged for 每个人, but the re-segmentation came out as 每 / 个人 / 物, which is still wrong. It was labelled as-is and needs human review.
  - 王 as a surname has no surname cluster, so it was tagged noun with no sense.
  - 在 as a preposition (在北方) had only verb-sense candidates. It was tagged preposition with "to be located at".
- **BREAKDOWN SENSE REVIEW** (low confidence, noted in reviewNotes):
  - 马服君: 马 "horse" and 服 "to obey" are literal guesses, because 马服 is a place name.
  - 鲜明个性: 鲜 was tagged "bright (in color)" for 鲜明 "distinct".
  - 不折不扣: 折 was tagged "discount". 扣's gloss "to fasten" is the wrong sense; the in-word sense is "deduct".
  - 黑喉潜鸟: 潜 has no sense tag; its in-word sense is "dive".
- **Breakdown-elaboration:** 11 notes. 阿昌 is kind sound and 马服君 is kind origin (Zhao She's fief of Mafu); the rest are kind image.

## Data-quality issues found (not fixed this round)
- **Tone mark on the wrong vowel:** the 'koù' / 'où' defect appears again (不折不扣). It is corpus-wide; see the r0847 count.
- **Missing senses:**
  - 扣 shows "to fasten" in 不折不扣 but needs a "deduct" sense.
  - 潜 has no cluster tag.
  - 王 has no surname cluster.
- **Segmenter:** it cannot recover 每个人物 into 每个 / 人物 once the audit splits 每个人.
