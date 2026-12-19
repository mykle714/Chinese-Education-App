# Oracle run 20261208T133245Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T133247Z-20261208T133245Z-shard-2-4.sql.gz`. A later shard's backup has since pruned it (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--full --shard=2/4` returned **0 prompts across 0 scripts**.
- **Batch:** 矿井, 矿工, 矿水, 矿石, 矿车, 禁欲, 私欲, 约定俗成, 结合律, 脱俗, 旧俗, 冲浪者, 言多必失, 认同, 认床, 认准, 认知, 认证, 认负, 认领, 调升, 赤脚律师, 金科玉律, 随俗, 音律
- **Usage at end:** weekly_all 42% (resets 2026-12-14). The five-hour window is not open.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; applied anyway), classifier (surfaced on the planner re-run).

## Items for human review
- **A1.5 reading change:** 调升 was set to the cedict most-popular reading, tiáo shēng.
- **认床:** carries a short gloss ("picky about beds").
- **冲浪者:** the first long-definition draft was rejected by the reviewer and then re-authored.
- **⚠ CLUSTER REVIEW (8 flags):**

  | Word | Flag |
  |---|---|
  | 约定俗成 | noun-like glosses kept with the adjective sense |
  | 脱俗 | "outstanding" split into its own sense |
  | 认同 | "recognize/acknowledge" overlaps with "approve of" |
  | 认准 | boundary of the "believe firmly" sense |
  | 认知 | the noun and verb senses could be one idea |
  | 认证 | "to approve" kept with "authenticate" |
  | 调升 | "(price) hike" gloss |
  | 音律 | "music" is a broad gloss |

- **⚠ BREAKDOWN SENSE REVIEW:**
  - 约定俗成 约 → "to make an appointment / invite". The intended sense is "agree on", and no candidate covers it.
  - 脱俗 俗 → "vulgar / tacky".
  - 言多必失 失 → "to lose".
- **Seg-audit splits stored (7):** 得很 in 穿得很简单, 的话 in 老板的话, 就要 in 我们就要随俗, 人们 in 工人们, 总有 in 总有自己的想法, 多年 in 关了很多年, 个人 in 就是这个人.
- **Tagger:** 下 in 下到一半 (meaning "to play chess") has no fitting cluster, so its sense was omitted.

## Samples
- **Classifiers:**

  | Word | Classifier |
  |---|---|
  | 矿井 | 口 / 座 |
  | 矿车 | 辆 / 节 |
  | 矿石 | 块 |
  | 金科玉律 | 条 |
  | 冲浪者, 矿工, 赤脚律师 | 名 / 个 |

  The other 17 words take no classifier.
- **Elaborations:** 8 were written, and the validator accepted all 8. Examples:
  - 赤脚律师: “Bare-foot lawyer”: modeled on Mao-era barefoot doctors, the self-taught village medics.
  - 约定俗成: “Agreed, fixed, custom-made”: Xunzi said names fit only because people agreed and custom set them.
- **Example sentences:** 3 per word, 75 total, all accepted by the reviewer. Examples: 这个学位在国外也被认同吗？ / 你出差的时候会认床吗？
