# Oracle run 20261210T024718Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261210T024718Z-shard3-r0247.sql.gz. **It has since been pruned:** the shared KEEP=1 policy deleted it. The newest det dump on disk is `det-20261210T031713Z-shard1-r0317d10.sql.gz`.
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 乐华梅兰,扣扣,拔丝,拔示巴,拔群,拔除,故我,日本豆腐,普朗克,更,更夫,更换,更新换代,更深,更生,更鼓,朗姆酒,梅县区,梅子,梅核气,梅氏,梅萨林,梅里斯,梅里雪山,森喜朗

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655). It is blocked on backfill-breakdown-senses by the known all-unclustered stall.
- Final planner re-run: 1 prompt / 1 script (breakdown-senses, 扣扣 only), which counts as converged (stall residue only).

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 (更 has no breakdown: single char, not applicable) |
| discoverable_without_level (corpus) | 0 |
| reviewed-field moves since run start | 0 |
| sense-orphan drift (planner) | none reported |
| corpus discoverable (zh, moving subset) | 48282 |
| weekly_all at end | 83% (resets 2026-12-14T01:00Z) |

## Review flags
- **CLUSTER REVIEW:**
  - 拔丝 (id 45955): "wire drawing" is kept as a technical sense.
  - 更鼓 (id 53963): the drum and the clapper are split as distinct objects.
  - 更: the gēng senses (night watch, to change) sit beside the gèng adverb. Check that the reading fix holds on the surfaces.
- **Example sentences:**
  - 更 needed a "to change" regenerate: 「这条街前几年【更】过名。」.
  - Rejected and rewritten: 拔群 ×1, 故我 ×2, 更深 ×2, 更生 ×1 (all unnatural phrasing).
  - Seg-audit splits: 里加, 表里, 得了 ×2, 画画 (这幅画画的), 要不 (也要不断), 真是, 族人 (达斡尔族人).
  - Tag note: 有人 in 还没有人登上去过 is tagged as the pronoun "someone". The boundary straddles 没有.
- **Classifiers:** 更夫 [个,名], 更鼓 [面,个], 朗姆酒 [瓶,杯], 梅子 [颗,个], 梅萨林 [块,匹], 梅里雪山 [座], 乐华梅兰 [家], 日本豆腐 [块,盘]. 16 have none.
- **Breakdown-senses closest picks (with reviewNotes):**
  - Transliterations: 拔示巴/巴, 普朗克/克, 朗姆酒/姆, 梅萨林/林, 梅里斯/里, 梅里雪山/里, 乐华梅兰.
  - Names: 森喜朗, 日本豆腐/日本.
  - 更生/更 is tagged "to change / replace"; the in-word sense is "anew".
- **Breakdown elaboration:**
  - Sound notes: 拔示巴, 普朗克, 朗姆酒, 梅氏, 梅萨林, 梅里斯, 梅里雪山 (part), 乐华梅兰.
  - Image notes: 拔丝, 拔群, 日本豆腐, 更夫, 更深, 梅核气.
  - Null: 9.
  - Validator accepted all 14.
