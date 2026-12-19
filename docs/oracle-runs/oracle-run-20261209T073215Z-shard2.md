# Oracle run 2026-12-09T07:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T073215Z-20261209T073215Z-shard2-new.sql.gz`. The next shard's backup may prune it (KEEP=1 is shared across shards).
- **Batch (25):** 全盛, 公开指责, 汇划, 汇款, 汇流环, 汇编, 汇丰, 南昌起义, 南朝鲜, 危及, 危害, 危径, 危房, 危机感, 危若朝露, 危险, 反杜林论, 君主, 君主政体, 君子, 君子兰, 君长, 问责, 善言辞, 基本词汇
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready). Difficulty 3–6.

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| zh discoverable rows (moving subset) | 46,456 |
| Weekly usage at end of round | 62% (resets 2026-12-14T01:00Z) |

## Content policy (§3c)
- 君子兰: the "scarlet kafir lily" gloss was dropped because it contains a racial slur. The word was kept with its Clivia senses. Logged to `oracle-concerns.md`; not added to excluded words.

## Scripts
- **cluster-definitions:** 君子 and 君长 have several senses each. ⚠ CLUSTER REVIEW was flagged for 汇编, 危及, 君主政体, 问责, 君子 and 君长. No SENSE RENAMED or SENSE SPLIT lines.
- **long-definitions:** 南昌起义 needed a retry for going over the 200-character cap. 南朝鲜 also needed a retry.
- **example-sentences:** 25/25.
  - The reviewer rejected one 南朝鲜 sentence. It was rewritten as "我在【南朝鲜】的首尔住过两年。"
  - 君子 had 2 sentences repaired: a comma fix, and a new sentence for the "rank" sense.
  - Segment exceptions were stored for 天才, 经过, 有办法, 才能 (in the 君长 sentence), 要不 and 不觉.
- **breakdown-senses:** 25/25. ⚠ BREAKDOWN SENSE REVIEW:
  - 杜 and 林 in 反杜林论 are only a transliteration of Dühring.
  - 朝 in 南朝鲜 comes from the country name 朝鲜.
  - 子 in 君子 and 君子兰 is an honorific, but only "noun suffix" was offered.
  - 汇丰 is a brand name.
- **breakdown-elaboration:**
  - 14 words got no note (13 answered null, plus 危机感 after its repair). 11 have a note.
  - The validator accepted 10 notes and rejected 2:
    - 危机感: rejected as restates_definition, then repaired to no note.
    - 君子兰: rejected as folk_etymology (the naming motive is not established). It was repaired to a plain "Gentleman orchid" note, which was accepted.
  - 反杜林论 is a "sound" note, because 杜林 transliterates Dühring.
- **superposition:** 0 prompts. 47 characters were already current. Apply ran for 25/25.
- **classifier:** appeared at the planner re-run. 10 words got a classifier:
  - 笔 for 汇划 and 汇款; 本/部 for 汇编; 条 for 危径; 间/栋/座 for 危房.
  - 位/个 for 君主 and 君子; 盆/株 for 君子兰; 位 for 君长; 个 for 汇流环.

## Review items
- **Sentence segmentation:** in the 汇划 sentence "这笔汇划要两天才能到…", re-segmentation left 才能 as one segment (it should be 才 + 能). It is tagged verb/future because the tagger cannot re-split.
- **Missing sense:** 子 has no "honorific for a man" cluster (as in 君子 and 夫子), so breakdowns fall back to "noun suffix".
- **Definition:** 基本词汇 has the lead gloss "basic word". "Basic vocabulary" would be more accurate.

## Lessons
- Running `export` mid-chain overwrites the prompts file, because it restarts from generation. A plain `apply` restores the current link.
