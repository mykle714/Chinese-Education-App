# Oracle run 20261208T191737Z — shard 1/4 (zh, NEW)

- **Scope:** `--new`, zh only, shard 1/4. Worker role NEW (no `--discoverable` refresh).
- **Backup:** `server/backups/det-20261208T191737Z-shard1-r1917d8.sql.gz`. It is no longer on disk: a later shard's backup pruned it under the shared KEEP=1 (known issue).
- **Batch (24):** 宿舍楼, 宿诺, 宝丰县, 尖刻, 师徒, 张国荣, 徒, 徒劳无功, 徒有其名, 徒长, 从优, 拳套, 拳击手套, 拳棒, 拳脚相向, 星宿海, 时刻准备, 时时刻刻, 有期徒刑, 板梁桥, 梁, 梁子湖区, 梁山市, 梁架
- **Result:** 24/24 promoted (dry run: 24 would promote; apply: 24 promoted; 0 not ready). Re-running the planner over the batch gives **0 prompts across 0 scripts**.
- **Drops/exclusions:** none.
- **Usage at end:** weekly_all 48% (47.3 precise; resets 2026-12-14T01:00Z); five_hour n/a.

## Verification (§5)
- Batch: 24 total, 24 discoverable.
  - 0 rows are missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, difficulty or breakdown (multi-char).
  - classifier is non-null on all 24.
- 0 validations created since the run started.
- Corpus `discoverable AND difficulty outside 1–6` → 0.
- Total zh discoverable: 45,250. This is a moving subset of the corpus.

## Notes for review
- **Difficulty:**
  - 4: 宿舍楼
  - 5: 时时刻刻, 梁, 拳套, 时刻准备, 师徒, 拳击手套
  - 6: the remaining 17
- **frequency-score:**
  - 4: 宿舍楼, 时时刻刻, 梁
  - 3: 拳套, 时刻准备, 师徒, 拳击手套, 徒, 徒劳无功, 尖刻, 有期徒刑, 拳脚相向, 张国荣
  - 2: 从优, 宝丰县, 徒有其名, 拳棒, 梁山市
  - 1: 徒长, 板梁桥, 宿诺, 梁子湖区, 梁架, 星宿海
- **cluster-definitions (worth a look):**
  - 尖刻 keeps cedict's "piquant", which is a flavor sense and a poor fit here.
  - 从优's glosses are noun-like ("preferential terms"), but the word is mostly used as a verb or adverbial ("on favorable terms").
  - 徒 has a "believer" sense (宗教徒) alongside apprentice and wrongdoer.
  - 梁 has a "bridge" sense and dynasty senses.
  - 有期徒刑's gloss is "fixed-term prison" (it should say "fixed-term imprisonment").
- **long-definitions:**
  - The reviewer's rejections of 梁 and 时时刻刻 had never been recorded. Both were re-drafted with `--force` and accepted.
  - The new drafts drop the regional "southern China/Guangdong" claim and the "stronger than saying always" comparison.
- **example-sentences:**
  - The segment audit split 的话, 个人 (两个人), 真是, 年前 (二十年前), 算了 (总算了却), 都会, 人们 (工人们), 经过 (已经过了), 知道了, 在场 (在场外), 要看 and 一点 (十一点).
  - 徒 needed a 4th sentence (the wrongdoer sense: 贪财之徒).
  - In 徒's sentence "光说不做，徒增烦恼", the English is slightly awkward.
  - In the tagger, 徒 inside 徒's own sentences listed no candidate senses.
- **classifier:** 宿舍楼 [栋, 座]; 师徒 [对]; 徒 [个, 名]; 拳套/拳击手套 [副, 只]; 板梁桥 [座]; 梁 [根, 道]; 梁架 [副]. The rest are [].
- **breakdown-senses (nearest fits, all with reviewNotes):**
  - 张国荣 张: the surname has no sense, so "to open up / spread" was used.
  - 宝丰县 宝: place name.
  - 尖刻 刻: "oppressive" for "harsh".
  - 时刻准备 准: there is no "prepare" sense, so "accurate" was used.
  - 梁子湖区 and 梁山市 梁: place names, so "beam" was used.
  - **Data gaps:** 张 has no surname sense, and 准 has no "prepare" sense (as in 准备).
- **breakdown-elaboration:**
  - 7 notes kept, all accepted by the validator: 尖刻, 徒有其名, 徒长, 从优, 拳棒, 拳脚相向, 星宿海.
  - 有期徒刑's note was rejected as restates_definition and repaired to null.
  - The other 14 are null.
- **superposition-groups:** all 47 characters were already current; 0 prompts. Apply stamped 22/22.
