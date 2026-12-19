# Oracle run 2026-12-05T03:47:18Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1 with the known structural residual. I re-ran the planner over this batch with `--shard=3/4`. It still reports `1 prompt(s) total across 1 script(s)`: `backfill-breakdown-senses --words=初探`. **Neither 初 nor 探 has `definitionClusters`.** The script therefore skips 初探 without stamping it. A fresh export showed `Skipped: 1` and 0 prompts. This is the same block as 皇恩 / 食品 / 苦苦 / 功率 / 隐隐 in earlier rounds. Every other script reports nothing left. The run is not parked.
- **Budget:** weekly_all was 48% at the start and 49% (48.5%) at the end; it resets 2026-12-07T01:00Z. The endpoint returned no five_hour/session window. I completed one round.
- **Backup:** `server/backups/det-20261205T034720Z-shard3-4.sql.gz`. Restore: `gunzip -c <file> | psql …` (see `backup-det.sh`).
- **§5:**
  - 24 of 25 rows were promoted. 初探 is not ready (blocked on breakdown-senses).
  - Discoverable rows without a level: 0.
  - Validations rows on batch ids: 0.
  - The planner printed no cross-row drift.
  - Corpus count is 38,106 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops.
- **A1.5:** 龙凤 kept its common reading (lóng fèng). No reading changed.

## Promoted (24): id, difficulty

| Word | id | Diff. | Word | id | Diff. |
|---|---|---|---|---|---|
| 初一 | 13783 | 4 | 天行赤眼 | 28759 | 6 |
| 初二 | 13787 | 4 | 打赤脚 | 44495 | 6 |
| 初具规模 | 13791 | 6 | 术赤 | 55355 | 6 |
| 初婚 | 13803 | 6 | 海外赤子 | 64731 | 6 |
| 初年 | 13807 | 6 | 当初 | 74743 | 5 |
| 初次 | 13815 | 5 | 白眉赤眼 | 75943 | 6 |
| 初犯 | 13819 | 6 | 脸薄 | 90511 | 6 |
| 初等代数 | 13827 | 6 | 薄利多销 | 94967 | 6 |
| 初级小学 | 13831 | 6 | 凤头百灵 | 121787 | 6 |
| 初设 | 13835 | 6 | 黄喉雀鹛 | 122579 | 6 |
| 初选 | 13839 | 6 | 龙凤 | 123911 | 5 |
| 初露头角 | 13843 | 6 | | | |
| 原初 | 17787 | 6 | | | |

**Not promoted:** 初探 (13811), blocked on `backfill-breakdown-senses` because no component character is clustered. It will clear once 初 and 探 themselves are enriched. The fix suggestion from `oracle-run-20261204T061709Z-shard1.md` still applies: either stamp the row on the "no clustered component chars" skip, or gate the manifest `when` on at least one clustered component.

## Steps
| Step | Outcome |
|---|---|
| frequency-score | Converged |
| cluster-definitions | Updated 25 (4 review flags, below) |
| long-definitions | Updated 25 |
| longdef-citations | 0 prompts |
| example-sentences | Converged after the seg-audit and tagger links. 1 sentence was flagged and repaired: 龙凤 became 门上刻着一对【龙凤】，看起来很喜庆。 Seg-audit stored 9 exceptions on 9 of 72 sentences |
| classifier | Updated 25. 7 got a classifier: 初级小学 所, 初犯 名, 初选 次, 海外赤子 位, 凤头百灵 只, 黄喉雀鹛 只, 龙凤 对 |
| breakdown senses | 21 answers, 21 updated. 初探 was skipped (no clustered component) |
| breakdown elaboration | 25 drafts went to the validator. It accepted 8 and rejected 3 (初具规模 restates_definition; 打赤脚 sense_correction + folk_etymology; 白眉赤眼 invented_imagery), which were all repaired to null. Accepted notes: image 天行赤眼, 海外赤子, 初等代数, 初露头角, 脸薄, 薄利多销, 凤头百灵; sound 术赤 |
| superposition | 3 prompts (初, 薄, 赤). 薄 was split as 艹 / 氵 / the 甫 cross with its dot / the 冂 frame / 寸. Stamped 25/25 |

## Cluster review flags (paraphrased; not the verbatim ⚠ lines)
- 初婚: "newly married" was split from "first marriage".
- 初犯: offense vs offender.
- 初露头角: "budding genius" reads noun-like.
- 原初: the adjective and adverb readings were kept as one idea.

## Flags for a human
- **Seg-audit exceptions:**
  - 只读 in 只读完了初级小学
  - 地上 in 草地上
  - 个人 in 两个人
  - 个展 in 两个展厅
  - 岁时 in 十五岁时
  - 上鞋 in 穿上鞋
  - 理会 in 物理会
  - 多大 in 很多大作家
  - 可就 in 可就不会
- **得了 in 得了天行赤眼:** no candidate sense fits "contract (a disease)". I tagged it verb/past with no sense. It should have been flagged in the seg-audit. The cluster set for 得了 is missing that sense.
- **术赤:** 术 is zhú here, a transliteration. The breakdown-senses tag "technique, method" is only nominal, and the review note says so. The elaboration is kind sound.
- **初级小学:** 学 was tagged "field of study", which shows as "science". In 小学 it means school. No closer label exists.

## Sample content
- **当初, long definition:** noun "The time when something first began, used as a point to look back to, often with regret about a past choice." / adverb "Describes what someone did or thought in the past, usually to contrast it with how things turned out later."
- **薄利多销:** "A selling plan where goods are priced low so each sale earns little, but many more sales make up the difference."
- **龙凤:** "The pair of the dragon and the phoenix, a symbol of the emperor and empress and of a happy married couple. The pair is often seen at weddings, and it can also praise unusually gifted people."
- **当初, sentence:** 早知道今天，何必当初？ "If I'd known it would come to this, why did I do it back then?"
- **Elaboration, 海外赤子:** “Overseas newborn”: a baby's pure, loyal heart, used for emigrants who still love their homeland.
