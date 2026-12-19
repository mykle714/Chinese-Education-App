# Oracle run 20261205T103226Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T103230Z-20261205T103226Z-shard2-new.sql.gz` (taken at round start; may already be pruned by the shared KEEP=1 by report time) |
| Batch | 第三纪, 节略, 纪, 纪元, 纪年, 约略, 紫, 紫外, 紫外线光, 紫微斗数, 紫石英, 紫竹, 紫罗兰色, 紫花地丁, 紫苏, 紫质症, 紫金牛, 声名大震, 脱略, 补救, 语境, 身临其境, 运算环境, 远略, 录像 |
| A1.5 reading check | 纪 was fixed to jì (the most popular cedict reading) |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,746 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 56% at end of round, no override |

## Promoted (id → difficulty)
第三纪 82198→6 · 节略 82670→6 · 纪 83630→5 · 纪元 83634→6 · 纪年 83638→6 · 约略 83702→6 · 紫 84382→4 · 紫外 84390→6 · 紫外线光 84394→6 · 紫微斗数 84398→6 · 紫石英 84410→6 · 紫竹 84414→6 · 紫罗兰色 84418→5 · 紫花地丁 84426→6 · 紫苏 84438→6 · 紫质症 84442→6 · 紫金牛 84446→6 · 声名大震 88690→6 · 脱略 89814→6 · 补救 97826→5 · 语境 100250→5 · 身临其境 104626→5 · 运算环境 107430→6 · 远略 107938→6 · 录像 111030→4

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level | done for every applicable row |
| frequency-score, cluster-definitions, long-definitions, longdef-citations | 25/25 each; citations had 0 prompts and were applied to stamp them. 紫's long definition first cited 紫气东来, which contains the headword, so it was rewritten. |
| example-sentences | 25/25: 75 sentences, each seg-audited and then tagged. **Seg-audit fixes** (straddling segments, 9 tokens on 9 sentences): 小的, 成了, 后附, 支队, 别的 ×2, 上装, 上月, 年前. |
| breakdown-senses | 23 updated (the 2 single-character words have no breakdown) |
| breakdown-elaboration | 14 notes, all accepted by the validator: 第三纪, 节略, 纪元, 紫外, 紫外线光, 紫微斗数 (origin), 紫石英, 紫竹, 紫质症, 声名大震, 脱略, 补救, 语境, 身临其境. The validator rejected 3 drafts as restating the definition (纪年, 远略, 录像); the repair pass rewrote all three as no note. 6 more words got no note in the first pass. |
| superposition-groups | 0 prompts; apply was run and 23/23 word rows are complete |
| classifier | The planner's convergence re-run named it. 7 got a classifier: 节略 份, 紫石英 块/颗, 紫竹 株/根, 紫花地丁 株/棵, 紫苏 株/棵, 紫金牛 株/棵, 录像 段/盘. The other 18 got `[]`. |

## For a human to double-check
- **SHORT GLOSS REVIEW:**
  - 运算环境 (id=107430): "operating environment" → "runtime environment"
  - 身临其境 (id=104626): "(idiom) to experience it for oneself" → "be there in person"
- **CLUSTER REVIEW:** 脱略 (id=89814), 纪年 (id=83638), and probably 纪.
- **SENSE SPLIT:** 纪 (id=83630) split off "surname Ji". Suggested follow-up: `reconcile-sentence-senses.js --segments=纪`, then watch the `sentenceSenseOrphan` corpus-wide count.
- **ANOMALY — 纪 frequencyScore:** the "era / period" cluster has frequencyScore **5** in the DB, but the authored answer was 2. The likely cause is a stale answer reused through a prompt-hash match from another worker's answers. It was not hand-corrected, because a direct UPDATE is forbidden. Re-run cluster-definitions on 纪 with `--force` (or have the refresh worker do it).
- **BREAKDOWN SENSE REVIEW** (no exact candidate existed, so the closest was used):
  - 紫微斗数: 微 (star name), 斗 (the Dipper; no Dipper sense, tagged "to fit together"), 数 ("reckoning")
  - 紫罗兰色: 罗 is a transliteration; 兰 means violet, not orchid
  - 紫花地丁: 丁 tagged "small cube (of food)"
  - 紫石英: 英 tagged "flower (literary)"
  - 紫质症: 质 means porphyrin substance
  - 紫金牛: plant name, literal senses used
  - 声名大震: 名 means fame
  - 脱略: 略 tagged "to omit"
  - 运算环境: 运 tagged "to use / apply"
  - 节略: 节 means "to abridge"
  - 纪元: 元 means the starting year
  - 纪年: 纪 tagged "to chronicle"
- **SEGMENTATION:** in 紫金牛 sentence 2, 果子 was split into 果 / 子. The audit judges only multi-character segments, so it could not catch this.
