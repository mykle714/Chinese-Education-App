# Oracle run 2026-12-09T09:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T093216Z-shard2-new.sql.gz`. It is no longer on disk at the end of the round: a later shard's backup pruned it (KEEP=1 is shared across shards).
- **Batch (25):** 拼命, 拼图, 拼字, 拼房, 拼板游戏, 拼杀, 拼争, 拼音, 拼斗, 文昌鱼, 文责自负, 昌, 昌图县, 昌平区, 昌乐县, 昌江县, 昌都市, 朝鲜, 朝鲜战争, 朝鲜核谈, 木本植物, 李宗盛, 李会昌, 杜冷丁, 杜威
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready). Difficulty 5–6 for the multi-char tail.

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 (no batch row has a `validations` row) |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column (POS, longDefinition, exampleSentences, definitionClusters, difficulty, frequencyScore) | 0 |
| Orphaned breakdown senses | none reported by the planner |
| zh discoverable rows (moving subset) | 46,651 |
| Weekly usage at end of round | 65% (resets 2026-12-14T01:00Z) |

## Content policy (§3c)
- No slurs or explicit content. 朝鲜战争, 朝鲜核谈 and 杜冷丁 (pethidine, an opioid analgesic) are factual vocabulary and were kept.

## Scripts
- **cluster-definitions:** flagged for review: 拼音, 文责自负, 朝鲜. Short-gloss review: 杜威, 朝鲜.
- **long-definitions:** one adjudicator prompt was answered `{"accept":true}` instead of `{"winner":…}`. The chooser fell back to the opus draft, which was the correct text, so nothing harmful was stored.
- **longdef-citations:** stamped with nothing to translate for all 25.
- **process-definitions:** prompts were lost to a mid-chain re-export and restored by re-running apply (see Lessons).
- **example-sentences:** 25/25. Reviewer rejections, rewritten:
  - 拼字 #2 ("这个单词你会拼字吗") → "你会用英文拼字吗？"
  - 文责自负 #0 → rewritten as a disclaimer sentence.
  - Seg-audit flagged these segments: 代表作 (本文仅代表作者), 族人 (黎族人), 国都 (各国都), 在场 (在场上), 个人 (这个人). Re-segmentation worked: the next taggers saw 代表/作者, 黎族/人, 在/场/上, 这个/人.
  - 西藏 → 西/藏 and 申花 → 申/花 are single-character splits, so they cannot be reported.
- **classifier:** 6 of 25 words got a classifier: 拼图 幅, 文昌鱼 条, 木本植物 株/种, 朝鲜战争 场, 朝鲜核谈 轮, 杜冷丁 支.
- **breakdown-senses:** 24/24. Name and transliteration characters fall back to the nearest label, with review notes: 文昌鱼's 文, 昌图's 图, 昌平's 平, 昌乐's 乐, 昌都's 都, 朝鲜's 朝/鲜, 李宗盛, 李会昌, 杜冷丁, 杜威. 游/戏 in 拼板游戏 have no "game" sense.
- **breakdown-elaboration:**
  - 13 words got no note.
  - 8 got an "image" note: 拼命, 拼图, 拼房, 拼板游戏, 拼杀, 拼音, 文责自负, 木本植物.
  - 3 got a "sound" note: 昌都市 (Chamdo), 杜冷丁 (Dolantin), 杜威 (Dewey).
  - The validator accepted all 11.
- **superposition:** 0 prompts. 42 characters were already current. Apply ran for 24/24.

## Review items
- **Malformed pinyin:** 拼斗's stored pinyin is "pīn doù"; it should be "pīn dòu".
- **Sense gaps:** 游 and 戏 have no "game" cluster, which matters for any word built on 游戏. 杜 has no surname or transliteration cluster.
- **Clusters to review:** 拼音, 文责自负 and 朝鲜. Short glosses to review: 杜威 and 朝鲜.

## Lessons
- `acc.py` only writes `x.json`. Follow it with `add.py`, or apply just re-captures the same prompts.
