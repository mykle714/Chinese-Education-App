# Oracle run 20261208T181713Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T181713Z-shard1-r1817d8.sql.gz`. A later shard's backup has already pruned it under the shared KEEP=1 (known issue).
- **Batch (24):** 优格, 优生学, 优秀, 优良, 优诺牌, 优游自得, 光刻胶, 光荣革命, 八极拳, 八法拳, 刻, 刻印, 刻度盘, 刻板印象, 刻录, 南丰县, 名宿, 夜不归宿, 好色之徒, 学徒, 宗教徒, 宿务语, 宿将, 宿营地
- **Result:** 24/24 promoted (dry run: 24 would promote; apply: 24 promoted; 0 not ready). Re-running the planner over the batch gives **0 prompts across 0 scripts**. The first plan was 328 prompts across 14 scripts.
- **Drops/exclusions:** None. 好色之徒 ("womanizer") was reviewed and kept: it is a pejorative, not a slur and not explicit.
- **Usage at end:** weekly_all 47% (46.2 precise; resets 2026-12-14T01:00Z); five_hour n/a.

## Verification (§5)
- Batch: 24 total, 24 discoverable, 0 rows missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, difficulty or breakdown. classifier is non-null on all 24.
- 0 approved or flagged validations touched since the run started.
- Corpus `discoverable AND difficulty outside 1–6` → 0.
- Total zh discoverable: 45,152. This is a moving subset of the corpus.

## Notes for review
- **Difficulty:**
  - 3: 优秀, 刻
  - 4: 优格
  - 5: 宿营地, 优良, 刻录, 刻板印象, 夜不归宿, 学徒
  - 6: the remaining 15
- **frequency-score:**
  - 5: 优秀, 刻
  - 4: 刻板印象, 学徒
  - 3: 优格, 优良, 刻录, 夜不归宿, 好色之徒, 宿营地
  - 2: 优游自得, 优生学, 优诺牌, 光荣革命, 八极拳, 八法拳, 刻印, 刻度盘, 南丰县, 名宿, 宗教徒, 宿务语
  - 1: 光刻胶, 宿将
- **cluster-definitions (CLUSTER REVIEW):**
  - 刻 (id 14209): "classifier for short time intervals" is grouped with "moment"; "quarter (hour)" stays its own noun+classifier cluster.
  - 刻印 (id 14213): "stamp mark" is grouped with "to engrave a seal".
- **SHORT GLOSS REVIEW** (刻印, id 14213):
  - "to leave a deep impression" → "to leave a mark"
  - "to print with carved type" → "to print from blocks"
- **example-sentences:**
  - The segment audit split 十八 (九十八), 奶奶的, 的话 (说的话 / 妈妈的话), 人才 (什么样的人才算), 请看 and 都会.
  - Taggers: 在 in 刻印 sentence 2 was tagged as a preposition. In the 刻印 sentence 3 (…用木板刻印的), 是 was tagged emphatic and 的 sentence-final.
- **breakdown-senses (nearest-fit; transliterations have no sound sense):**
  - Transliterations: 优格 格 (standard/style), 优诺牌 诺 (to promise), 宿务语 宿/务.
  - Other nearest fits: 光荣革命 命 (fate, for "mandate"), 刻度盘 刻 (carve, for "graduation mark").
  - **Data gap:** the character clusters have no "phonetic/transliteration" sense, so loanwords always get a misleading component gloss.
- **breakdown-elaboration:**
  - Validator results: 17 kept, all accepted; 6 null (优秀, 优良, 南丰县, 夜不归宿, 宗教徒, 宿营地).
  - Sound notes: 优格, 优诺牌, 宿务语.
  - 八极拳's first note claimed a contested style legend and was rejected as folk_etymology. The repair keeps only the classical meaning of 八极.
- **classifier:**
  - 优格 [杯, 盒, 瓶]; 优诺牌 [副, 张]; 光荣革命 [场]; 八极拳/八法拳 [套]; 刻度盘 [个]; 刻板印象 [种]
  - 名宿 [位]; 好色之徒 [个]; 学徒 [个, 名]; 宗教徒 [位, 个]; 宿将 [位, 员]; 宿营地 [个, 处]
  - The rest are [].
- **superposition-groups:** all 46 characters were already current; 0 prompts. Apply stamped 23/23.
