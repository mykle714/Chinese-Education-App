# Oracle run 20261202T052000Z — shard 1/2, NEW (zh)

- **Scope:** §3b `--new`, `--shard=1/2`, zh only (refresh scope owned by another worker).
- **Backup:** `server/backups/det-20261202T044716Z-shard1-new.sql.gz`
- **Usage at end:** 29% session / 58% weekly
- **Result:** 25/25 promoted; planner re-run over the batch → 0 prompts across 0 scripts.

## Batch
自由市场, 自由式, 自由派, 自由职业, 自由落体, 自由软件, 自私, 万丹乡, 万应灵丹, 藏私, 走私, 走私货, 路由器, 银丹, 铁面无私, 阴私, 隐私, 鬼由心生, 一笑置之, 一党专制, 上演, 不可置信, 主演, 公演, 出演

## Review flags
- CLUSTER REVIEW: 自由职业 (source gloss "profession" is vague); 鬼由心生 (idiom, tagged pos verb).
- SHORT GLOSS REVIEW: 走私 "to have an affair".
- No SENSE RENAMED / SENSE SPLIT lines.
- Drops (§3c): none.

## Example-sentence validator rejections (all repaired, re-validation accepted)
| Word | Sentence | Rules | Fix |
|---|---|---|---|
| 主演 | s0 「她在这部电影里主演一位老师」 | unnatural_phrasing, target_word_misused | 这部电影由她主演，很受欢迎。 |
| 自由落体 | s1 | unnatural_phrasing | 跳伞的人打开降落伞以前，处于自由落体状态。 |
| 隐私 | s0 | translation_mismatch | English → "Will this app leak my private information?" |

Segmentation exceptions stored: 完了, 真是, 的话, 在台, 有人, 网上, 家的, 不觉, 出戏, 有一些, 这不, 要看.

## Breakdown elaboration
- 14 notes accepted, 3 rejected as restates_definition and repaired to no note (自由市场, 自由式, 自由落体); 8 words authored null from the start (一党专制, 主演, 公演, 自私, 万丹乡, 走私货, 阴私, 隐私).
- Breakdown-sense picks worth a glance: 走私/走私货 走 → "to go via / through" (closest of the candidates); 万丹乡 characters nominal (place name).

## Classifiers
自由市场 个; 自由软件 款/个; 走私货 批/件; 路由器 台/个; 银丹 支; 万应灵丹 剂; all others [].

## Verification (§5)
- Reviewed fields moved since run start: 0
- discoverable_without_level: 0
- Required fields missing on the 25 rows: 0
- Breakdown sense drift (corpus-wide): 0 (started ≤ 4)
- Planner's `sentenceSenseOrphan` corpus-wide count was 276 at the classifier re-plan. That count belongs to the refresh worker's scope (`--reconcile`), not this round.
- Discoverable zh rows after promotion: 32,717. This is a moving subset while the backfill continues.

## Sample
- 隐私 longDefinition: "The right to keep your personal life and information away from others. It comes up often with phones, apps and personal data."
- 路由器 longDefinition: "The box that connects your home or office devices to the internet and sends data between networks. Most homes have one for their Wi-Fi."
- 路由器 breakdown note: “Road via device”: a box that picks the road each piece of data travels through.
