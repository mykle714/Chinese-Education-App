# Oracle run 2026-12-09T08:32Z (shard 2/4, NEW, zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T083218Z-shard2-new.sql.gz`. It is no longer on disk at the end of the round: a later shard's backup pruned it (KEEP=1 is shared across shards).
- **Batch (25):** 外汇, 大李杜, 套汇, 子母炸弹, 安危, 定时炸弹, 小鸟依人, 居安思危, 常绿植物, 平昌, 年轻气盛, 强盛, 汇总, 技术潜水, 拖住, 拖动力, 拖地板, 拖带, 拖拉, 拖斗, 拖泥带水, 拖行, 拖轮, 拖雷, 拼刺刀
- **Result:** Converged: the planner re-run over the batch returned 0 prompts across 0 scripts. Promoted 25 of 25 (0 not ready). Difficulty 4–6.

## Verification (§5)
| Check | Result |
|---|---|
| Validator-approved/flagged fields overwritten | 0 |
| Discoverable rows without a level (difficulty 1–6) | 0 |
| Batch rows missing an enrichment column | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| zh discoverable rows (moving subset) | 46,554 |
| Weekly usage at end of round | 64% (resets 2026-12-14T01:00Z) |

## Content policy (§3c)
- No slurs or explicit content. 子母炸弹, 定时炸弹 and 拼刺刀 are weapons vocabulary and were kept.

## Scripts
- **cluster-definitions:** 拖拉 has 4 clusters and 拖泥带水 has 2. Clusters flagged for review:
  - 套汇: "illegal exchange" is merged into the arbitrage cluster.
  - 平昌: cedict says Panzhihua; Pingchang County is actually in Bazhong.
  - 年轻气盛: the hot-headed nuance is missing.
- **long-definitions:** one adjudicator prompt was answered `{"accept":true}` instead of `{"winner":…}`. It was harmless: the retry text won, and the stored text was checked in the DB.
- **longdef-citations:** 0 prompts.
- **example-sentences:** 25/25. Seg-audit flagged these segments:
  - 车把, in 那辆车把自行车拖行了十几米
  - 就要 and 重视教育, in 一个国家要强盛，就要重视教育
  - 地上, in 雪地上轮子的拖动力会变小 (it should be 雪地 + 上)
  - 的话, in 别人的话
  - 四川 is split into 四 + 川. Single-character segments cannot be flagged, so it stays split.
- **Tagger:** the sense was omitted where no cluster fit: 打光 (used up ammunition), 下 (rain falling), 收 (harvest).
- **breakdown-senses:** 25/25. These fall back because no cluster fits:
  - 杜 in 大李杜 is a surname.
  - 斗 in 拖斗 is dǒu, a hopper.
  - 拖雷 is a transliteration of Tolui.
  - 平昌 is a place name.
  - 母 in 子母炸弹 means the carrier bomb.
- **breakdown-elaboration:**
  - 9 words got no note: 外汇, 安危, 定时炸弹, 常绿植物, 强盛, 拖带, 拖行, 拖动力, 拖拉. 16 got a note.
  - The validator accepted 13 and rejected 3, and all 3 repairs were then accepted:
    - 大李杜: sense_correction.
    - 拖斗: sense_correction.
    - 平昌: wrong_kind (it was a "sound" note, but the name is native).
  - 拖雷 is a "sound" note.
- **superposition:** 0 prompts. 52 characters were already current. Apply ran for 25/25.
- **classifier:** appeared at the planner re-run. 5 words got a classifier:
  - 枚/颗 for 子母炸弹 and 定时炸弹.
  - 种/株/棵 for 常绿植物.
  - 个/辆 for 拖斗.
  - 艘/条 for 拖轮.

## Review items
- **Sense gaps:** 斗 has no dǒu "hopper" cluster, 杜 has no surname cluster, and 母 has no "carrier" cluster.
- **Wrong place:** 平昌's cedict gloss (Panzhihua) is wrong; it should be Bazhong.
- **Sentence segmentation:** 雪地上 and 四川 are mis-segmented (see example-sentences above).

## Lessons
- `pda_auto.py` only writes a file. Follow it with `add.py`.
- "prefix" and "suffix" are not allowed tagger POS values. Use numeral for 第 and particle for 们.
