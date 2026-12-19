# Oracle run 20261202T082915Z — shard 1/2, NEW (zh)

- **Scope:** §3b `--new`, `--shard=1/2`, zh only (refresh scope owned by another worker).
- **Backup:** the round-start shard-1 dump (~07:47Z). It had already been rotated out of `server/backups/` by later dumps when this report was written.
- **Usage at end:** 2% session (new window) / 60% weekly
- **Result:** 25/25 promoted; planner re-run over the batch → 0 prompts across 0 scripts.

## Batch
演算法, 演义, 演说, 演变, 独断专行, 留置, 相对位置, 空置, 置, 置之不问, 置之度外, 置之脑后, 置信系数, 置信水平, 置入, 置放, 置气, 置身事外, 群众演员, 义演, 联合军演, 临演, 自专, 自导自演, 行动装置

## Review flags
- ⚠ SHORT GLOSS REVIEW: 自导自演 ("to stage it oneself" / "to direct and star").
- ⚠ CLUSTER REVIEW:
  - 演变: has a noun POS but no noun gloss.
  - 置: "to buy" is split off from "to place / install".
  - 自导自演: the literal (film) sense is ordered second.
- Cluster splits: 演义 (2 senses), 留置 (3 senses, incl. "indwelling (medical)"), 置 (to place / install · to buy), 自导自演 (2 senses).
- SENSE RENAMED: 置. The old labels were carried forward to "to place / install" and "to buy". No SENSE SPLIT.
- Long-def register rejections for 置 and 置放 were re-authored.
- Source quirk: 置之脑后 pinyin reads "nǎo hoù".
- Drops (§3c): none.

## Example sentences
- 演义 s0 cited 《三国演义》 (target_word_misused). It was replaced with a generic historical-novel sentence, and the chain then generated a further 演义 sentence.
- Segmentation splits stored: 得很, 完了, 在台, 上标, 的话, 天后, 较好.
- Quality note: one 置 sentence demonstrates the compound 内置 ("这款新车内置了很多智能功能"), which is weak evidence for bare 置.

## Classifiers
演义 部; 演说 篇/场; 群众演员 名; 义演 场; 联合军演 场/次; 临演 名; 行动装置 台/部; all others [].

## Breakdown senses
24 updated. There are 13 ⚠ BREAKDOWN SENSE REVIEW notes:
- 演: 演算法, 演义, 演说, 联合军演
- 置: 相对位置, 空置, 置信系数, 置信水平, 置气
- 度: 置之度外
- 系: 置信系数
- 义: 义演
- 临: 临演. Its true sense is "temporary" (临时), and no such cluster label exists.

## Breakdown elaboration
- 10 notes written, 14 null. The validator accepted all 10.
- Notes: 演义, 演说, 独断专行, 置之不问, 置之度外, 置之脑后, 置身事外, 义演, 临演, 自导自演.

## Longdef citations / superposition groups
- Longdef citations: 0 prompts; apply stamped 25/25.
- Superposition groups: all 44 characters were already current. 0 prompts; apply stamped 24/24.

## Verification (§5)
- Reviewed fields moved since run start: 0
- discoverable_without_level: 0
- Required-field check: 0 hits
- Breakdown sense drift (corpus-wide): 0
- Planner's `sentenceSenseOrphan` corpus-wide count: 126 → 76. That count belongs to the refresh worker's `--reconcile` scope, not this round.
- Discoverable zh rows after promotion: 32,792. This is a moving subset while the backfill continues.
