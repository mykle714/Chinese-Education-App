# Oracle run 2026-12-08T10:17Z → 10:52Z (shard 1/4, zh, NEW worker)

**Scope:** zh only. This was the NEW worker, so it ran `oracle-plan.js --new --shard=1/4`. The `--discoverable` scope was skipped as instructed. The round covered one batch of 24 words.

**Backup:** `server/backups/det-20261208T101715Z-shard1-r1017d8.sql.gz`

**Batch (24 words):** 玩器, 玩家角色, 玩乐, 玩牌, 玩笑, 玩兴, 玩话, 玩阴的, 理性认识, 玛律, 白云矿区, 直升机, 矿主, 矿区, 矿山, 矿机, 矿物学, 矿产资源, 矿藏, 矿盐, 节律, 习俗移性, 自认, 冲浪板

**Steps run** (all answered in oracle export/apply mode; every apply finished with Failed 0):
1. numbered-pinyin
2. dictionary-breakdown
3. process-definitions-array
4. parts-of-speech
5. word-forms
6. hsk-level
7. frequency-score
8. cluster-definitions
9. long-definitions
10. longdef-citations
11. example-sentences, with its seg-audit, tagger, validator and rewrite chains
12. classifier: 11 words got a classifier and 13 got none
13. breakdown-senses: 23 rows
14. breakdown-elaboration: 10 notes, of which 9 were accepted and 1 was repaired to no note; 14 words have no note
15. superposition-groups: no prompts were needed and all 24 rows were complete

**Convergence:** re-running the planner on this batch's word list with `--shard=1/4` reported 0 prompts across 0 scripts.

**Promotion:** `promote-discoverable.js`, dry run then `--apply`. 24 promoted, 0 not ready.

**Verification (§5):**

| Check | Result |
|---|---|
| Batch rows that are discoverable and have example sentences, a long definition, clusters and a 1–6 difficulty | 24 of 24 |
| Validations created since 10:17Z | 0 |
| Discoverable rows without a 1–6 difficulty | 0 |
| Cross-row drift | The batch planner printed no drift lines. `--discoverable` was not run, as this round's instructions required. |

**Budget:** weekly_all was 38% at both the start and the end of the round. The five-hour window was not open.

**Content policy:** no words were dropped.

**Notes for review:**
- ⚠ CLUSTER REVIEW 白云矿区: the cedict gloss "Baiyukuang district" is a romanization error; it should read "Baiyun Kuangqu".
- ⚠ SHORT GLOSS REVIEW 习俗移性: an obscure four-character idiom.
- 自认 was clustered into 2 senses: "regard oneself as" and "resign oneself to".
- Example sentences the validator rejected, all of which were repaired: 玩笑 #1, 习俗移性 #0 and 习俗移性 #2.
- Segment exceptions accepted in seg-audit:
  - 在内 (in the 白云矿区 sentence)
  - 人们 (in 工人们找矿主要工资)
  - 个人 (in 这个人太玩阴的了)
  - 这就 (in 这就叫习俗移性)
- These breakdown-senses assignments are only the closest candidate:
  - 节律: 节 should be the "beat / rhythm" sense; "joint, node" was used.
  - 玩家角色: 色 is part of 角色 "role"; "look, appearance" was used.
  - 矿机: 矿 is the metaphorical crypto "mine".
- The 节律 elaboration ("beat rule … like the joints of bamboo") was rejected as invented imagery and repaired to no note.
- 玛律 got a sound note: its characters spell out "Malé".
- Sample notes:
  - 直升机: “Straight rise machine”: an aircraft that lifts straight up, with no runway needed.
  - 习俗移性: “Custom moves nature”: living among a custom long enough slowly reshapes your character.
