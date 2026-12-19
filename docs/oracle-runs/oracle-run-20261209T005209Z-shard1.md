# Oracle run 20261209T005209Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261209T001711Z-shard1-r0017d9.sql.gz`. The shard-3/4 backup has since pruned it (KEEP=1 is shared across shards).
- **Batch (24):** 文旅, 断灭, 旅, 旅平险, 旅程, 旅行团, 旅游客, 旅游者, 旅顺口, 时空胶囊, 时间囊, 智囊团, 未受影响, 末伏, 东方寿带, 柳琴, 欢势, 欢容, 欢快, 欢乐时光, 欢欢喜喜, 欢声, 毛小囊, 永寿县
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 53% (resets 2026-12-14T01:00Z); five_hour returned null.

## §5 verification
- 24/24 discoverable, and 0 are missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier or difficulty.
- Discoverable rows without a valid level: **0**.
- Validator-reviewed fields in the batch: **0**.
- Corpus-wide orphaned breakdown senses: **0**.

## Step notes
- **Cluster definitions:** `SENSE RENAMED` on 旅:
  - "trip; travel" → "to travel / trip"
  - "brigade (army)" → "brigade"
  - The clusterer carried both renames forward.
- **HSK levels:**
  - HSK4: 旅, 旅程, 旅行团.
  - HSK5: 文旅, 旅游客, 旅游者, 未受影响, 欢快, 欢乐时光, 欢欢喜喜.
  - HSK6: the other 14 words.
- **Long definitions:** 24 updated; 8 retries won adjudication.
- **Example sentences:**
  - The reviewer rejected 3 sentences, and all 3 retries were accepted:
    - 旅 #0 and #2 used the word only inside 旅居 and 旅途. The retries use 旅 on its own: 旅美 (to travel / live abroad) and 一个旅 (a brigade).
    - 欢声 #1 used the word only inside 欢声笑语.
  - 4 sentences were rewritten before review, because gsa splits proper nouns that have no det row into single characters:
    - 云南 → 云南省 and 大连 → 大连市.
    - 西藏 and the numeral 2050 were avoided.
  - Seg-audit split 5 segments: 造成, 火烧, 上都, 坏了, 个人.
- **Classifier:** 13 words got a classifier:
  - 旅, 旅行团, 时空胶囊, 时间囊, 智囊团, 毛小囊: 个
  - 旅平险: 份
  - 旅程: 段
  - 旅游客, 旅游者: 位/名
  - 东方寿带: 只
  - 柳琴: 把
  - 欢声: 阵/片
- **Breakdown senses:** 23 updated. 10 nearest-fit picks raised review flags:
  - 灭 in 断灭.
  - 平 and 险 in 旅平险: abbreviations of 平安 and 保险, and no insurance sense exists.
  - 行 in 旅行团.
  - 旅 and 顺 in 旅顺口: a toponym.
  - 胶 in 时空胶囊: no capsule sense.
  - 间 in 时间囊.
  - 影 in 未受影响.
  - 带 in 东方寿带.
  - 势 in 欢势.
  - 光 in 欢乐时光.
- **Breakdown elaboration:**
  - 14 notes were kept and 9 words got no note.
  - The validator rejected 2 drafts, and both repairs were accepted:
    - 东方寿带: an unsupported "suggests long life" story.
    - 欢乐时光: an invented "daylight" image for 时光.
  - 旅顺口 has an origin note: a Ming-era naming for a smooth voyage.
- **Long-def citations / superposition groups:** both stamped; superposition had 0 prompts, and all 44 characters were already current.

## Flags for human review
- 东方寿带, 未受影响 and 永寿县 store the cedict tone typo `shoù` in their pinyin. Not fixed.
- CLUSTER REVIEW flags:
  - 断灭: a Buddhist term.
  - 欢势: a neutral-tone `shi`.
  - 欢容: may be a noun.
  - 欢乐时光: the literal "happy time" sense may be more common than "happy hour".
- det has no headword rows for 大连, 云南 or 西藏 (only 大连市 and 云南省 exist), so gsa splits them in any sentence that uses them.
- 监禁 is excluded as an unclustered breakdown-senses stall (it was carried over from an earlier round).
- No content-policy drops.
