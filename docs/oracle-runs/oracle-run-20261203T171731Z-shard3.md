# Oracle run 2026-12-03T17:17Z — shard 3/4, zh, worker role NEW

- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). The §3 `--discoverable` refresh was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261203T164712Z-shard3-new.sql.gz`
- **Batch (25):** 九价, 九天, 九如乡, 九层塔, 九成, 九连环, 九香虫, 九龙县, 五七干校, 五劳七伤, 交九, 个展, 冠, 冠心病, 冠状动脉, 冠礼, 冠鱼狗, 前冠, 原核细胞, 同案犯, 吸入剂, 吸取, 吸地, 吸奶器, 吸收剂量
- **Result:** converged, with the planner re-run reporting 0 prompts across 0 scripts. Promoted **25/25** (`promote-discoverable.js --apply`).

## Scripts run (in planner order)
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions
- long-definitions
- longdef-citations
- example-sentences: 24 + 1 rewrite
- breakdown-senses: 24
- breakdown-elaboration: 10 notes, 14 null
- superposition-groups: 3 characters (吸 犯 胞)
- classifier: 25, of which 14 got a classifier

## Flags for human review
- **CLUSTER REVIEW:**
  - 冠 is a heteronym (guān crown / guàn to cap, to be first) whose clusters mix both readings.
  - 前冠 and 吸取 were also flagged by the clusterer.
- **Example sentences:**
  - 前冠 sentence 2 was rejected because it misused the word for a phone prefix. It was rewritten as 在这个词前面加上【前冠】“非”…
  - Segmentation-audit repairs were made in 冠鱼狗 (×2), 冠心病, 九天, 九成, 前冠 and 吸入剂.
- **Breakdown elaboration:**
  - 九如乡's origin note (the Shijing “nine 如” blessings) was rejected as possible folk etymology and written as no note.
- **Breakdown senses, closest fit only:**
  - 交九: 交 tagged “to intersect” (meaning: enter a period).
  - 原核细胞: 原 tagged “original / former” (meaning: proto-).

## Not done
- No content-policy drops.
- The orphan-drift probes were not checked. They are only printed under the `--discoverable` scope, which this worker is barred from running.
- The usage endpoint returned no `five_hour`/`seven_day` fields at the end of the round. At the start, `weekly_all` was about 10%.

## Verification (§5)
- discoverable without a level: **0**
- validator rows on batch entries: **0**

## Housekeeping
- `server/backups` holds 3 dumps (46 MB). There is nothing to prune yet.
