# Oracle run 2026-12-09T16:17Z: shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only. The `--discoverable` scope was not run; another worker owns it.
- **Backup:** `server/backups/det-20261209T161710Z-shard1-r1617d9.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune it.
- **Batch (24):** 触目, 触处, 议付, 采地, 闭上嘴巴, 闭卷考试, 闭嘴, 闭子集, 闭会, 闭源, 闭经, 闭门思过, 闭门造车, 闭麦, 陈厚, 隆中, 隆德, 隆胸, 隆阳区, 双腿, 鸡腿, 难以应付, 难免, 电吉他
  - 监禁 was excluded from the batch: its component characters have no clusters, which is the known breakdown-senses unclustered stall.
- **Result:** converged. The planner re-run returned 0 prompts across 0 scripts. `promote-discoverable.js --apply` promoted **24/24** and left 0 not ready.
- **§5 verification:**
  - All 24 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore and definitionClusters set, and all 24 are discoverable.
  - Discoverable rows with a NULL difficulty: 0.
  - Validations created after 16:17Z: 0.
  - Orphaned breakdown senses: none were reported by the planner (0 before the round).
- **Budget:** weekly_all 72% (71.6) at the end, which is under the 85% cap. five_hour was null.
- **Content policy (§3c):** nothing was dropped. 隆胸 and 闭经 were treated as clinical or medical terms and kept.

## Flags for human review
- **Data quirks:**
  - 陈厚's `pronunciation` carries the cedict tone-mark typo "chén hoù" (should be hòu).
  - 采地 is read cài dì (the fief reading).
- **Cluster review:**
  - 闭门造车: the "lit." gloss was kept.
  - 难免: "will inevitably" was kept.
  - 闭麦 was split into two clusters, "to mute one's mic" and "to go silent".
- **Example sentences:**
  - 24 updated, 0 failed, 0 flagged.
  - Bad multi-character segments reported to the seg-audit as straddles:
    - 有的 (所有的)
    - 在下 (在下周五)
    - 起来 (一起来)
    - 一说 (他一说错话)
    - 很多 (山很多)
    - 个人 (两个人)
  - Place names were split by the segmenter: 宁/夏, 襄/阳, 固/原, 云/南. This is a dictionary-coverage gap, not a straddle. The tagger had no place-name sense to offer, so the nearest literal senses were chosen.
- **Breakdown-senses review notes** (the nearest label was picked where none fit):
  - 采 in 采地 (really the fief sense, as in 采邑)
  - 集 in 闭子集 (really the math "set" sense)
  - 过 in 闭门思过 (really "fault")
  - 付 and 以 in 难以应付
  - 中, 德 and 阳 in the place names 隆中, 隆德 and 隆阳区
  - 吉 and 他 in 电吉他 (phonetic)
- **Breakdown elaboration:**
  - 12 notes were drafted. The validator rejected 难免's draft as restates_definition, and its retry was answered null.
  - 11 notes were accepted: 触目, 触处, 采地, 闭卷考试, 闭源, 闭经, 闭门思过, 闭门造车, 闭麦, 隆胸, 电吉他 [sound, guitar].
  - The other 13 words have no note.

## Classifiers
采地 块/处 · 闭卷考试 场/次 · 闭子集 个 · 鸡腿 只/个 · 电吉他 把. The other 19 have none.
