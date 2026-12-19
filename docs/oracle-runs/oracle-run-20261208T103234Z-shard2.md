# Oracle run 20261208T103234Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T103234Z-20261208T103234Z-shard-2-4.sql.gz`
- **Batch (25):** 降序, 静候, 风潮, 高低潮, 高速网络, 上升, 不俗, 不必要, 事务律师, 低俗化, 何必, 俗世奇人, 俗套, 俗语, 俗随时变, 入境问俗, 公认, 势在必得, 升任, 升压, 升官, 升序, 升旗, 升温, 升结肠
- **Scripts run, in planner order:** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts; apply run to stamp), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply run to stamp).
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`). On re-run over the batch, the planner returned 0 prompts across 0 scripts.

## Verification (§5)
- Enrichment fields (`partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier`, `difficulty`) are non-null on all 25 rows.
- The validations guard check returned no hits.
- `discoverable_without_level` = 0.
- Breakdown sense orphans (corpus-wide) = 0.
- Discoverable zh total is now 44417. This counts a moving subset, because the backfill is still running.

## Flags for review
- **Clusters (CLUSTER REVIEW):**
  - 俗世奇人: a proper noun (Feng Jicai's book title).
  - 俗语: the split could arguably be merged.
  - 风潮: the craze and wave senses are close.
- **SHORT GLOSS REVIEW:** 升压 "to boost the pressure" → "to boost pressure".
- **SENSE SPLIT / SENSE RENAMED:** none.
- **Long-defs:**
  - Three drafts were over the 200-character limit (事务律师, 升官, 升旗) and were shortened.
  - The 升官 long-def cited the idiom 升官发财, which contains the headword. The citation was removed.
- **Malformed pinyin (reported, not fixed):** 静候 `jìng hoù`, the known ou-placement bug.
- **Content policy (§3c):** nothing was dropped.
- **Example sentences:**
  - All 25 words got 3 sentences each (75 total), with 7 segment exceptions.
  - The seg audit reported these splits: 在读, 有一点儿, 真是, 目的 (节目|的), 老天 (老|天津), 得了 (取得|了), 细看 (仔细|看).
  - The tagger left these senses unset because no candidate fit: 中 (as in 猜中), 成了, 有了.
- **Classifiers:** 4 words got a classifier: 事务律师 位/名, 俗世奇人 本, 俗语 句, 风潮 股/场. The other 21 got `[]`.
- **Breakdown senses (review notes):**
  - 要 in 不必要
  - 师 in 事务律师
  - 俗 and 奇 in 俗世奇人
  - 套 in 俗套
  - 境 in 入境问俗
  - 势 and 在 in 势在必得
  - 压 in 升压
  - 结 in 升结肠: no fitting sense.
  - 风潮
- **Breakdown elaboration:**
  - 10 notes were written and the validator accepted all of them:
    - image: 不俗, 事务律师, 俗世奇人, 俗套, 俗语, 势在必得, 升官, 升结肠, 风潮.
    - origin: 入境问俗 (from the Book of Rites).
  - The other 15 words got no note.

## Usage
- weekly_all was 38% at the start and 38% at round end (resets 2026-12-14). The session window was not open.
