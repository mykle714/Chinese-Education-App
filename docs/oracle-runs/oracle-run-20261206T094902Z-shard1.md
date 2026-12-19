# Oracle run 20261206T094902Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 09:17Z → 09:49Z | 78% → 79% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T091718Z-shard1-r0917.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
工艺品 (36209, gōng yì pǐn, L5); 年终 (37701, nián zhōng, L5); 床位 (37945, chuáng wèi, L5); 张艺谋 (39053, zhāng yì móu, L6); 从一而终 (39989, cóng yī ér zhōng, L6); 从艺 (40049, cóng yì, L6); 恩同再造 (41573, ēn tóng zài zào, L6); 技艺 (44953, jì yì, L6); 扬名 (47977, yáng míng, L6); 扬谷 (47993, yáng gǔ, L6); 扬起 (47997, yáng qǐ, L5); 扬雄 (48001, yáng xióng, L6); 文艺 (51033, wén yì, L5); 文艺演出 (51037, wén yì yǎn chū, L5); 时不再来 (52977, shí bù zài lái, L6); 普普艺术 (53241, pǔ pǔ yì shù, L6); 曲艺 (53897, qǔ yì, L6); 棕喉雀鹛 (57669, zōng hóu què méi, L6); 棕尾伯劳 (57673, zōng wěi bó láo, L6); 棕编 (57697, zōng biān, L6); 棕背雪雀 (57705, zōng bèi xuě què, L6); 棕胸竹鸡 (57709, zōng xiōng zhú jī, L6); 棕腹柳莺 (57717, zōng fù liǔ yīng, L6); 棕草鹛 (57725, zōng cǎo méi, L6); 棕黑 (57745, zōng hēi, L6)

Corpus after the round: 40,841 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None.

## Verification (§5)
| Check | Result |
|---|---|
| Validations rows on batch entries | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, clusters or a level in 1–6 | 0 |
| Batch rows carrying the oracle mark in enrichmentLog | 25/25 |

## Per script
- **Before example-sentences:** word-forms, hsk-level, frequency-score, cluster-definitions (27 clusters; 扬名 and 扬起 split into two senses), long-definitions (25) and longdef-citations (0 prompts, apply-stamped) all applied.
- **example-sentences:** 25 words done.
  - The reviewer rejected 3 sentences, and all 3 were rewritten:
    - 恩同再造 s2
    - 扬起 s1, rewritten with the sense "to perk up"
    - 棕黑 s2
  - The segment audit flagged 有空, 大学 (inside 大学者), 完了 (×2), 多年, 真是, 只是 (inside 这只是) and 阵风.
  - **Segmenter gap:** 云南, 西藏, 四川 and 新疆 are split into single characters. These place-name headwords seem to be missing from the segmenter's dictionary, and it has now happened in several rounds.
- **classifier:** 25 updated.
  - With a classifier (12): 工艺品 件, 床位 张/个, 技艺 门/种, 文艺演出 场/台, 曲艺 种, 棕编 件, and 只 for the six birds.
  - The other 13 got none.
- **breakdown-senses:** 22/22.
  - Proper names (张艺谋, 扬雄) used the nearest literal sense, because no surname sense is offered for 张.
  - 伯劳 (shrike) carries no literal meaning; it was given "count (noble rank)" / "to toil / labor".
  - 出 in 文艺演出 only offered a classifier sense, "classifier for plays and operas", so that was used.
- **breakdown-elaboration:** 25 rows; 9 notes, 16 null.
  - I rejected 工艺品's note as restates_definition, and it was repaired to null.
  - 普普艺术 got a note of kind sound ("pop").
- **superposition-groups:** 棕 [[0,1,2,3],[4,5,6],[7,8],[9,10,11]] (木 / 宀 / 二 / 小).

Usage at end: weekly_all 79% (resets 2026-12-07T01:00Z). No resume note written.
