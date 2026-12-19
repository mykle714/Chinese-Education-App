# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1447

**Batch (24; 24 promoted):** 闭, 闭包, 闭口不谈, 闭塞, 闭目塞听, 闭起, 闭门, 闭音节, 开采, 限免, 隆乳手术, 隆情, 隆重, 隆隆声, 预付, 马尔他人, 点触, 一句话, 一如往常, 以往, 供佛花, 供应, 供应者, 供水

**Backup:** `server/backups/det-20261209T144713Z-shard3-r1447.sql.gz`. Another shard's KEEP=1 backup has probably pruned this file. To restore, use the newest `det-*` file in `server/backups/`.

**Concerns check:** 隆乳手术 ("breast augmentation") is a clinical term, so it was kept. Nothing was dropped and nothing was added to `oracle-excluded-words.json`.

**Scripts run (oracle export/apply), in planner order:**
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions
- long-definitions: 24 accepted.
- longdef-citations: no prompts.
- example-sentences: Updated 24.
  - Retries:
    - 一句话 needed a noun-use sentence: 用【一句话】来说，就是我们没钱了.
    - 隆重 needed a "prosperous"-sense sentence: 唐朝的时候国力【隆重】…
    - My first 闭 sentence 1 (血管被闭住了) was rejected for unnatural phrasing. The replacement is 闭住气潜到了水下 ("to block up").
  - Seg-audit flags: 都会 (twice), 得直 (震得直响), 点水 (存点水), 完了 (用完了), and 不能 (能不能, A-not-A).
- classifier: Updated 24. Five have classifiers: 供佛花 [朵,束], 供应者 [家], 隆乳手术 [台,次], 隆隆声 [阵], 马尔他人 [个,位,名]. The other 19 got [].
- breakdown-senses: Updated 23. 闭 is a single character, so it was not applicable.
- breakdown-elaboration: 7 notes and 16 nulls.
  - Notes: 供佛花, 闭包, 闭目塞听, 开采 and 隆隆声 are image notes, 限免 is an origin note, and 马尔他人 is a sound note.
  - 限免's first draft was over the cap, and the rewrite (80 characters) was accepted.
  - 隆隆声's "Long-long sound" was rejected as wrong_literal_translation and the repair was nulled.
- superposition-groups: 2 prompts (供 and 句). 5 of 5 rows are complete.

**Convergence:** the planner over the batch (`--shard=3/4`) reported 0 prompts across 0 scripts. Promotion: "Considered: 24 | Promoted: 24 | Not ready: 0".

**Verification:**
- validations touched: 0.
- discoverable_without_level: 0.
- Null enrichment fields: 0. 闭's breakdown is NULL, which is correct because the step does not apply to single characters. classifier is non-null on all 24 rows.
- Orphan drift: 0.
- weekly_all was 71% at the end.
- Corpus discoverable count: 47140. This is a moving subset.

**For human review:**
- 隆重 sentence: the "prosperous" sense (国力隆重) is archaic and weak, but it is what the cluster required.
- The 换一家 tagger had no fitting candidate sense, so 一家 was tagged with "a school or group". This is a weak tag.
- ⚠ BREAKDOWN SENSE REVIEW 马尔他人: 马, 尔 and 他 are transliteration placeholders.
- ⚠ BREAKDOWN SENSE REVIEW 闭音节: 节 was mapped to "classifier for segments", the nearest available sense.
- 以往 以 → "at (a time or place)", 供应 应 → "to deal with / comply" and 闭起 起 → "to get up / rise" are each the nearest available candidate.
