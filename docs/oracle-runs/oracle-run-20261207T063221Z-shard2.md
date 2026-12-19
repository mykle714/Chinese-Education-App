# Oracle run 2026-12-07T06:32:21Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T063221Z-shard2-new.sql.gz`. It was taken successfully and then **pruned** by a later shard's backup (the shared KEEP=1 rotation). The newest dump on disk is now `det-20261207T064720Z-20261207T0647Z-shard3-new.sql.gz`.
- **Batch (25):** 透视画, 透过, 透顶, 达姆弹, 长蛇座, 开挂, 间接证据, 电磁力, 电磁铁, 非预谋, 预, 预告, 预定, 预想, 预提, 预料, 预演, 预知, 预算, 预装, 预计, 预谋, 预警系统, 预配, 预防接种
- **Usage:** weekly_all was ~6% at the start and 7% at the end, against an 85% cap. The five-hour window reading was null.

## Steps run (planner order)
The full manifest ran, export → author → apply for each step:
- numbered-pinyin
- breakdown
- process-definitions-array
- parts-of-speech. The POS adjudicator fell back to opus; 透顶 ended up as `["adjective"]`.
- word-forms
- HSK level
- frequency-score
- cluster-definitions
- long-definitions
- longdef-citations
- example-sentences. All 25 were updated. 6 segment exceptions were stored on 5 of the 72 audited sentences.
- classifier. Updated 25. 10 words got a classifier:
  - 透视画 幅/张
  - 达姆弹 颗/发
  - 间接证据 条/项
  - 电磁铁 块/个
  - 预告 个/则
  - 预提 笔
  - 预演 次/场
  - 预算 笔/项
  - 预警系统 套/个
  - 预防接种 次/针
- breakdown-senses. Updated 24; 预 is a single character, so it has no breakdown.
- breakdown-elaboration. 6 notes and 18 null, all accepted by the validator:
  - image: 透视画, 透顶, 长蛇座, 开挂, 预防接种
  - sound: 达姆弹
- superposition-groups. It exported 0 prompts; apply then stamped 24 of 24.

## Convergence and promotion
- The planner re-run over the batch (`--shard=2/4 --words=<batch>`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js`: the dry run would promote 25 with 0 not ready. `--apply` then **promoted 25**, with 0 not ready. Difficulty ranged from 4 to 6 (透过 and 预计 are 4).

## §5 verification
- All 25 rows are discoverable. Each has non-null `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `classifier`, `definitionClusters` and `difficulty`, and every multi-character row has a `breakdown`.
- Validator-protected fields touched since the run started: **0**.
- Discoverable rows without a level: **0**.
- Corpus-wide orphaned breakdown senses: **0** (flat).

## Flags for human review
- **Pronunciation:** the source reading of 透 carried the malformed diacritic "toù", which should be "tòu". It shows up across all the 透 words; check that the stored pinyin is "tòu".
- **BREAKDOWN SENSE REVIEW** (no correct cluster existed, so the nearest label was used):
  - 挂 in 开挂: there is no "cheat plug-in" sense.
  - 据 in 间接证据: there is no "evidence" sense.
  - 提 in 预提: there is no "withdraw" sense.
  - 种 in 预防接种: the literal "to plant" sense was used.
- **Clusters:**
  - 预: the "to advance" gloss is cryptic.
  - 预告: the noun and verb senses are merged into one cluster.
  - 预配: the definition mixes "prewired" and "pre-allocated".
- **Example sentences:**
  - Seg-audit splits: 空中 (in the 长蛇座 sentence), 有人 (预知), 都会 (预提), 在下 (预定), 要说 and 的话 (预演).
  - Tagger: 到 used as a result complement was re-tagged from adv to v.pa. For 有了, neither candidate sense ("I've got it!" / "to be pregnant") fit, so the sense was omitted.
  - The 废品站用 sentence first got a tagger spec with the wrong length (9 segments against 8 tokens). It had already been applied when I caught it, and was re-answered and re-applied with a corrected spec.

No content-policy drops. Nothing was added to the exclusion list.
