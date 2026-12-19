# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1847

**Batch (25; 24 promoted):** 扣扣, 树突, 比哈尔邦, 无往不利, 烟花厂, 热电厂, 异军突起, 病句, 发电厂, 直来直往, 石化厂, 突, 突尼斯市, 突击步枪, 突发事件, 突破性, 突显, 笔供, 纳瓦霍, 纳霍德卡, 翻供, 联邦州, 苗, 苗子, 苗期

**Backup:** `server/backups/det-20261209T174711Z-shard3-r1847.sql.gz`. Another shard's KEEP=1 backup has pruned this file. To restore, use the newest `det-*` file.

**Concerns check:** none. Nothing was dropped and nothing was added to `oracle-excluded-words.json`.

**A1.5 pinyin fix:** 苗 (id 92563). `numberedPinyin` was set to `miao2` and the definitions were revised.

**Scripts run (oracle export/apply), in planner order:**
- numbered-pinyin, dictionary-breakdown, PDA, POS, word-forms.
- HSK: 9 rows at HSK5 and 15 at HSK6.
- frequency-score:
  - score 1: 笔供, 纳霍德卡
  - score 3: 9 words
  - score 2: the rest
- Short-gloss review flags: 翻供 (id 87583) and 突显 (id 81495).
- cluster-definitions:
  - 突 has 3 clusters. Its reviewNote mentions the Taiwan pronunciation.
  - 苗 has 3 clusters and 苗子 has 2.
  - 突显 also has a reviewNote.
- long-definitions: Updated 24. longdef-citations: `[]` for all 24.
- example-sentences: converged (23 + 1).
  - 突 #0 (突了出去) was rejected as unnatural. The retry sentence 他瘦得厉害，眼睛都往外【突】着 was accepted.
  - Seg-audit splits: 得了 (取得了), 都会 (×2), 得罪人 (罪人), 昨天气温 (天气), 推迟了 (迟了), 画得很 (得很), 仔细看 (细看).
- classifier: 11 rows with a classifier and 13 with none.
- breakdown-senses: 22 updated. 扣扣 is skipped (stall). Review notes:
  - 比/哈/尔 (比哈尔邦), 突 (突尼斯市), 纳 (纳瓦霍) and 纳/德/卡 (纳霍德卡) are phonetic, but no transliteration candidate exists.
  - 往 means "to go", not "towards", in 无往不利 and 直来直往. This is a cluster gap.
- breakdown-elaboration: converged.
  - The validator rejected 2 of my notes. Both were rewritten and the rewrites were accepted:
    - 热电厂 restated the definition. The new note covers combined heat and power.
    - 石化厂 had a wrong literal translation ("stone-ize"). The new note says 石化 = 石油化工.
  - 7 words have no note: 烟花厂, 发电厂, 突发事件, 突破性, 联邦州, 苗子, 苗期.
- superposition-groups: 0 prompts. Applied: 22 of 22 complete.

**Data gaps seen (not fixed):**
- 厂 is still glossed as the "cliff" radical in the -厂 words. This affects 4 words this batch.
- 供 is glossed as "offerings" in 笔供 and 翻供 (gòng = testimony).
- 往 has no "to go" cluster.

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promotion: "Considered: 25 | Promoted: 24 | Not ready: 1 (扣扣 — breakdown-senses)". 扣扣 has now headed **four** consecutive shard-3 batches, using a slot each time. It is the known all-unclustered stall. Adding it to the planner's exclusion list (or fixing the stall) is recommended.

**Verification:**
- All 24 rows have pos, longDefinition, 3 example sentences, frequencyScore, breakdown, classifier and difficulty, and are discoverable.
- Validations on batch rows = 0.
- discoverable_without_level = 0.
- Cross-row drift = 0.
- weekly_all was 73.3% at the end. Corpus discoverable count: 47434 (a moving subset).
