# Oracle run 20261209T191710Z — shard 1/4, zh NEW

- **Scope:** zh `--new` only (`--shard=1/4`). §3 `--discoverable` skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T191710Z-shard1-r1917d9.sql.gz` (may since be pruned by another shard's backup; KEEP=1 is shared).
- **Batch (24):** 往还, 采访记者, 提供者, 明察暗访, 暗察明访, 东突, 查访, 植苗, 树苗, 火苗, 乌托邦, 烟突, 物资供应, 独来独往, 玩具厂, 短句, 神经突, 突出, 突如其来, 突击, 突击队员, 突然间, 突破, 突破点. No §3c drops.
- **Result:** the whole manifest ran, and the planner re-run over the batch returned **0 prompts across 0 scripts**. `promote-discoverable.js --apply` promoted **24/24** (0 not ready).
- **§5 verification:**
  - 24/24 discoverable, with 0 null enrichment columns.
  - Difficulty 4–6 on every row.
  - 0 discoverable rows with a difficulty outside 1–6.
  - The 0/0 planner run printed no drift lines.
- **Usage:** weekly_all 75% at the end (gate 85%).

## Flags for human review
- **⚠ CLUSTER REVIEW:** 暗察明访, 东突, 突破.
- **SHORT GLOSS REVIEW:** 突出, 突击.
- **东突** is a politically sensitive term (East Turkestan / ETLO). It is not a slur or explicit content, so it was not dropped. Its content was kept neutral and definitional.
- **Example sentences:**
  - Duplicate generations were rejected and regenerated: 突击 index 2 (a copy of index 0) and 突出 index 3 (a copy of index 1).
  - Seg-audit splits: 实情, 还有, 他用, 长得, 得了, 成了, 个人 (三个人), 到头 (碰到头).
  - Imperfect tag: 一家 in 我爸爸在一家玩具厂工作 was tagged with the closest available candidate, "a school or group".
  - The final apply reported `Flagged sentences : 1`.
- **Classifier:** 12 of 24 words were given a classifier.
- **Breakdown-senses, review notes (a character with no clean fit):**
  - 乌托邦 乌: phonetic.
  - 烟突 突: chimney.
  - 物资供应 应: supply.
  - 神经突 经: nerve.
  - 突如其来 如: an adverbial suffix.
  - 突然间 间: no clean fit.
  - 东突 突: from 突厥; noted in the reply, not surfaced by the script.
- **Breakdown-elaboration:**
  - 15 notes, all accepted by the validator, including 东突 (origin) and 乌托邦 (sound).
  - The other 9 words got null.
  - 玩具厂's breakdown again glosses 厂 as the "cliff" radical, a recurring defect in the gloss source.
