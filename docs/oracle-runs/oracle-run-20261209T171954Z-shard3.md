# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1747

**Batch (25; 24 promoted):** 扣扣, 地区冲突, 埃因霍温, 城邦, 子供向, 子句, 密访, 察访, 工厂, 厂商, 厂工, 厂礼拜, 往事, 往古, 往年, 往复运动, 从此往后, 拜访, 提供, 断供, 杜邦, 核发电厂, 核电厂, 条件句, 乐句

**Backup:** `server/backups/det-20261209T164711Z-shard3-r1647b.sql.gz`. Another shard's KEEP=1 backup may have pruned this file. To restore, use the newest `det-*` file.

**Concerns check:** none. Nothing was dropped and nothing was added to `oracle-excluded-words.json`.

**A1.5 pinyin fixes:** 埃因霍温, 从此往后 (hòu), 扣扣 (kòu).

**Scripts run (oracle export/apply), in planner order:**
- numbered-pinyin, dictionary-breakdown, PDA, POS, word-forms, HSK, frequency-score.
- cluster-definitions:
  - ⚠ CLUSTER REVIEW: 厂工 split into "factory worker" / "factory". The "factory" sense is rare.
  - 断供 split into "default on loan" / "cut off supply".
- long-definitions: 7 revised. The adjudicator picked opus.
- longdef-citations: done.
- example-sentences: converged (22 + 2 on the final applies).
  - The audit rewrites of 厂工 #1 and 密访 #2 were accepted.
  - Seg-audit splits: 都会 (拜访), 个人 (厂工), 就是 (飞利浦…就是…成立的).
  - ⚠ The 就是 split left 最/早就/是. 早就 is a mis-segment the tagger cannot change; it is tagged as an adverb.
- classifier: 11 rows with a classifier and 13 with none.
- breakdown-senses: 24 updated. 扣扣 is skipped (stall).
  - Review: 因 and 温 (埃因霍温) and 杜 (杜邦) are phonetic, but no phonetic candidate exists.
  - Review: 乐 in 乐句 has no "music" cluster. This is a cluster gap.
- breakdown-elaboration: converged. 14 notes were accepted by the validator on the first pass. 10 are no-note: 地区冲突, 密访, 工厂, 厂工, 往事, 往古, 往年, 从此往后, 核电厂, 条件句.
- superposition-groups: 1 prompt (霍, ⿱雨隹, 7 tiles). 24 of 24 rows are complete.

**Data gaps seen (not fixed):**
- 厂 is still glossed as the "cliff" radical (Kangxi 27) in the 厂 = factory words.
- 乐 has no music cluster.

**Convergence:** the planner over the batch (`--shard=3/4`) left only `backfill-breakdown-senses --words=扣扣`. This is the known all-unclustered stall and was not looped on. 扣扣 has now headed three consecutive shard-3 batches, using a slot each time. Excluding it is worth considering. Promotion: "Considered: 25 | Promoted: 24 | Not ready: 1 (扣扣)".

**Verification:**
- discoverable_without_level = 0.
- Validations on batch rows = 0.
- Cross-row drift = 0.
- weekly_all was 73% at the end. Corpus discoverable count: 47336 (a moving subset).
