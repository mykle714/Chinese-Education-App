# Oracle run 20261208T061717Z (shard 1/4, zh, NEW)

**Scope:** `--new --shard=1/4`, zh only. The batch had 24 words: 习得性, 习气, 习习, 习题, 联络, 脱序, 艾伯塔, 艾奥瓦, 艾德蒙顿, 艾老, 艾叶油, 艾迪卡拉, 花生秀, 苦艾, 见习员, 角钢, 设计程序, 语序, 变装秀, 赤潮, 走钢丝, 越秀区, 退潮, 通信网络.

**Backup:** `server/backups/det-20261208T061717Z-shard1-r0617d8.sql.gz`. A later shard's backup may prune it, because KEEP=1 is shared across shards.

**Scripts run (oracle export/apply):**
- numbered-pinyin, dictionary-breakdown, parts-of-speech, process-definitions-array
- word-forms, hsk-level, frequency-score, cluster-definitions
- long-definitions, longdef-citations
- example-sentences: 72 sentences across 24 words, all tagged.
  - The segment audit stored 7 exception tokens: 完了, 坏了, 人们, 再改, 什么样, 成了, 好多.
  - The segmenter split 广州 into 广/州. The pieces were tagged as nouns with the nearest sense. This is an upstream segmentation gap.
- classifier: 12 words got a classifier and 12 got `[]`.
  - 习气: 种
  - 习题: 道/个
  - 艾老: 位
  - 艾叶油: 瓶
  - 花生秀: 场
  - 苦艾: 棵/株
  - 见习员: 名/个/位
  - 角钢: 根/条
  - 设计程序: 个/套
  - 变装秀: 场
  - 赤潮: 场/次
  - 通信网络: 个/张
- breakdown-senses: 24 of 24 updated.
  - The transliteration words (艾伯塔, 艾奥瓦, 艾德蒙顿, 艾迪卡拉, 花生秀) carry best-guess senses plus reviewNotes, because no candidate sense applies.
  - 络 in 联络 maps to "to twist; to wind", the closest candidate. There is no "connect" sense for 络.
- breakdown-elaboration: 14 notes kept and 10 null.
  - 联络: rejected because "Join wind" misread 络 and used an invented simile. It was repaired to "Join net".
  - 脱序: rejected as restates_definition and repaired to no note.
- superposition-groups: 0 prompts. Apply still ran, and all 24 of 24 are complete.

**Convergence:** the planner over the batch (`--shard=1/4`) returned 0 prompts across 0 scripts. Promote: 24/24, with 0 not ready.

**Verification (§5):**

| Check | Result |
|---|---|
| Validations touched | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Rows with an orphaned breakdown sense (corpus-wide) | 0 |

**Notes for review:**
- 习气: the definition list mixes the neutral "custom" with the pejorative glosses.
- 习习 and 艾老 are classical or literary words.
  - 习习's sentences for senses 2 and 3 are meta-linguistic ("in Classical Chinese, 习习 can also describe…").
- 艾老's origin note cites the 礼记 line 五十曰艾 (grey hair likened to mugwort).
- 花生秀's definition is "fashion show" (a sound loan). The note says it is unrelated to peanuts.
