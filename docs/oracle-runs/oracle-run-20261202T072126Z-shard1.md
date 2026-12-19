# Oracle run 20261202T072126Z — shard 1/2, NEW (zh)

- **Scope:** §3b `--new`, `--shard=1/2`, zh only (refresh scope owned by another worker).
- **Backup:** `server/backups/det-20261202T064711Z-shard1-new.sql.gz` (may already be rotated out by later dumps)
- **Usage at end:** 43% session / 59% weekly
- **Result:** 25/25 promoted; planner re-run over the batch → 0 prompts across 0 scripts.

## Batch
专横, 专款, 专用网路, 专科, 专科院校, 专管, 专美于前, 专长, 专门人员, 专门化, 导演, 就职演说, 排演, 推演, 时装表演, 核装置, 历史重演, 归置, 演, 演出地点, 演剧, 演化支, 演技, 演歌, 演活

## Review flags
- CLUSTER REVIEW: 专美于前 ("to rank highest" kept with the glory/limelight cluster); 推演 ("an implication" kept with deduce/infer).
- No SENSE RENAMED / SENSE SPLIT lines.
- Drops (§3c): none.

## Example sentences
- Earlier fixes in this round: 历史重演 targetPos corrected; a 演 sentence that contained 演练 was rewritten.
- Segmentation exceptions stored: 一个人 (专管 sentence), 出戏 (排演), 上当 (时装表演), 个人 + 得很 (吵得很凶), 学分 (医学分科), 事由, 都会.
- Imperfect tagger output: after the 一个人 flag, the re-segmenter again produced 一 + 个人, and 个人 was tagged "individual / personal". This is a segmenter limitation.

## Breakdown senses
24 updated (single-char 演 not applicable). Picks worth a glance: 门 = "category / class" in 专门人员/专门化; 时 = "time; a period" in 时装 (fashion of the moment); 出 = verb complement in 演出地点; 演 = "to develop / evolve" in 推演/演化支 and "to play out" in 历史重演.

## Breakdown elaboration
- 7 notes written, 17 null. The validator accepted all 7.
- Notes: 专横, 专美于前, 推演, 时装表演, 演化支, 演活, and 演歌 (origin: borrowed from Japanese “enka”, which is written with the same characters).

## Classifiers
专款 笔/项; 专用网路 条/个; 专科 所/个; 专科院校 所; 专长 项/门; 专门人员 名/位; 导演 位/名; 就职演说 篇/场/次; 时装表演 场; 核装置 个/枚; 演出地点 个/处; 演化支 个/支; 演歌 首; all others [].

## Superposition groups
All 42 characters were already current. 0 prompts; apply stamped 24/24.

## Verification (§5)
- Reviewed fields moved since run start: 0
- discoverable_without_level: 0
- Required-field check: 1 hit, 演. Its `breakdown` is NULL because dictionary-breakdown applies only to multi-character words. The single character is not missing anything; the check's SQL is broader than the manifest.
- Breakdown sense drift (corpus-wide): 0
- Planner's `sentenceSenseOrphan` corpus-wide count: 176 → 126 during the round. That count belongs to the refresh worker's `--reconcile` scope, not this round.
- Discoverable zh rows after promotion: 32,767. This is a moving subset while the backfill continues.
