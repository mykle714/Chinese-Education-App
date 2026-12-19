# Oracle run 20261205T164719Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (24) | 门把, 开脑洞, 关紧, 防空洞, 杂盐, 电刑, 风寒, 香泡树, 斗智, 鱼泡, 盐成土, 盐湖城, 黄原酸盐, 黑洞, 鼻祖, 不甘, 不甘心, 不负, 九章算术, 备降, 公章, 出口成章, 分至点, 及至 |
| Backup | `server/backups/det-20261205T164719Z-20261205T164719Z-shard3-new.sql.gz`. Shared KEEP=1 later pruned this file, but a copy survives at `/tmp/s34/det-20261205T164719Z-20261205T164719Z-shard3-new.sql.gz` |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | **24/24 promoted**, 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 63% (62.5%), resets 2026-12-07 01:00 UTC |

## Steps run
The full zh manifest, through example-sentences (all 24, through the validator → repair → seg-audit → tagger links), classifier (24 prompts, though the planner had said 16; 9 words got a classifier), breakdown-senses, breakdown-elaboration, and superposition-groups (3 characters: 章, 至, 降).

## §5 verification
- discoverable_without_level: **0**
- Validations touched since run start: **0**
- Corpus-wide breakdown-sense orphan drift: **0**
- Batch rows missing POS / longDef / examples / frequency / breakdown, or not discoverable: **0**
- Corpus: 39,352 zh rows discoverable (a moving subset)

## Classifiers
- 九章算术: 部, 本
- 公章: 枚, 个
- 分至点: 个
- 门把: 个
- 防空洞: 个, 座
- 香泡树: 棵
- 鱼泡: 个
- 黑洞: 个
- 鼻祖: 位

## Breakdown elaboration
- **Notes written (10):**
  - Image: 出口成章, 分至点, 开脑洞, 防空洞, 风寒, 香泡树, 鱼泡.
  - Origin: 九章算术, 黄原酸盐 (calque of xanth-), 鼻祖 (the nose was thought to form first in the womb).
- **No note (14):** the literal reading is the definition, or the word is a function word.
- **Validator rejection:** the 公章 draft was rejected for sense_correction. The repair is no note, because "public seal" just restates the definition.

## Items for human review
- **分至点:** one gloss, "point of divergence", may belong to 分歧点.
- **门把:** the "also pr." pronunciation note is kept as a gloss.
- **香泡树:** treated as the grapefruit/pomelo tree. Sentence 1 was rejected for translation_mismatch and repaired to "在我们老家，大家把柚子树叫作【香泡树】。"
- **Segmentation audit exceptions:**
  - 个人, in 两个人想法
  - 不觉, in 不觉得
  - 集会, in 下一集会发生
- **Breakdown-senses review notes:** 备降, 分至点, 香泡树, 鱼泡, 黄原酸盐 (technical / lexicalized character senses).
