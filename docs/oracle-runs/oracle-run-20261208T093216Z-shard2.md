# Oracle run 20261208T093216Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T093209Z-shard-2-4.sql.gz`
- **Batch (25):** 联想学习, 联络人, 脉络, 脱口秀, 自序, 自习, 艾, 艾奥瓦州, 艾条, 艾纳香, 艾草, 艾迪生, 苦艾酒, 见习生, 解严, 军事演习, 轮候, 转义序列, 乡下习气, 钢板, 钢枪, 钢丝, 钢铁, 关严, 防艾
- **Scripts run, in planner order:** frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply run to stamp).
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `difficulty`) are non-null on all 25 rows.
- The validations guard check returned no hits.
- `discoverable_without_level` = 0.
- Breakdown sense orphans (corpus-wide) = 0, the same as at the start of the round.
- Discoverable zh total is now 44318. This counts a moving subset, because the backfill is still running.

## Flags for review
- **Clusters (CLUSTER REVIEW):**
  - 关严: the faucet gloss was kept.
  - 脱口秀: split into stand-up comedy (4) and talk show (3).
  - 艾: "to stop" is literary and its reading is ambiguous. There is no AIDS sense on the 艾 row, although 防艾 uses 艾 as an abbreviation of 艾滋.
  - 艾迪生: the primary reading was missing 艾's tone; I gave it ai4.
  - 见习生: cadet was split from apprentice.
- **SHORT GLOSS REVIEW:** 艾迪生 [Addison (US city)]; 脉络 [blood vessels / veins].
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Long-defs:**
  - The adjudicator chose opus for 艾, over my draft.
  - Four drafts were over the 200-character limit and were shortened.
- **Malformed pinyin (reported, not fixed):**
  - 艾奥瓦州 `ai ào wǎ zhōu`: no tone on ai.
  - 艾迪生 `ai dí shēng`: no tone on ai.
  - 轮候 `lún hoù`: the known ou-placement bug.
- **Content policy (§3c):** nothing was dropped.
- **Example sentences:**
  - All 25 words got 3 sentences each, and the reviewers accepted all of them. One 脉络 sentence was invalid and was replaced.
  - The seg audit reported these splits: 多大, 他用, 把门, 还是, 正方, 那是, 都会, 里加, 人们, 歌唱, 得出.
  - Tagger quirks:
    - 王 in 王小姐 has no surname sense, so it was tagged "king / monarch".
    - The segmenter split 云南 into 云 / 南. The tagger stage cannot fix this.
    - 伦 in 艾伦 has no phonetic sense, so it was tagged "human relationships".
- **Classifiers:** 16 words got a classifier and 9 did not. Borderline choices: 钢铁 got 吨, and 转义序列 got 个.
- **Breakdown senses with no exact candidate (12 BREAKDOWN SENSE REVIEW lines):**
  - Transliteration syllables have no phonetic sense, so the closest sense was used:
    - 奥 in 艾奥瓦州: "Austria (abbr.)"
    - 纳 in 艾纳香: "to accept / take in"
    - 生 in 艾迪生: "to give birth / be born"
  - 络 in 联络人 and 脉络: tagged "net-like object".
  - 脱 in 脱口秀: tagged "to escape".
  - 演 in 军事演习: tagged "to perform / act". There is no "drill" sense.
  - 气 in 乡下习气: tagged "air / gas". There is no "manner" sense.
  - 艾 in 防艾: tagged phonetic "ai", standing for AIDS.
- **Breakdown elaboration:**
  - 10 notes were written and the validator accepted all of them:
    - sound: 脱口秀, 艾奥瓦州, 艾迪生.
    - image: 脉络, 艾条, 苦艾酒, 见习生, 解严, 转义序列, 防艾.
  - The other 14 words got no note.

## Usage
- weekly_all was 37% at the start and 38% at round end. The session window was not open.
