# Oracle run 20261208T193218Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T193218Z-20261208T193218Z-shard-2-4.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4 --full` returned **0 prompts across 0 scripts**.
- **Batch:** 毛猪, 消费税, 测径器, 物业税, 环评, 田径运动, 直情径行, 税前, 税后, 税款, 税费, 统一口径, 美团点评, 行不从径, 评事, 评价分类, 评卷, 评审团, 评书, 评理, 评话, 评论区, 评议, 评头论足, 猪柳
- **Verification (§5):**
  - All 25 batch rows are `discoverable`, with 0 required-field NULLs.
  - Discoverable rows without a level = 0.
  - Validator rows created since the round started = 0.
  - The planner's `--full` re-run printed no cross-row drift.
  - Corpus discoverable zh count after the round: 45,275 (all shards).
- **Usage at end:** weekly_all 47.5%.

## Steps run
Every zh manifest step ran in manifest order, from numbered-pinyin through superposition-groups, including example-sentences (25/25), breakdown-senses (25), breakdown-elaboration (25). The planner re-run then surfaced classifier (14 nouns), and after that apply the planner re-run returned 0.

## Items for human review
- **⚠ Malformed pronunciation (reported, not fixed):** 税后 (id 80818) stores `shuì hoù`; `numberedPinyin` is fine.
- **CLUSTER / SHORT GLOSS REVIEW:**
  - 评头论足: "to remark upon a person's appearance" got the short gloss "to judge looks".
  - 评书 "pingshu storytelling", 评话 "storytelling", 评议 "to appraise".
- **Example sentences:** seg-exception tokens stored on 8 of 75 sentences: 别说, 百年, 个数, 罪人, 事由, 较好, 别看, 得很, 个人. A split report on the target word 田径运动 was correctly not applied.
- **§3c drops:** none.

## Samples
- **Classifiers:** 毛猪 头/只 · 测径器 把/个 · 环评 次/份 · 税款 笔 · 评审团 个 · 评书 段/部 · 评话 段/部 · 猪柳 块/份 · 美团点评 家. The others take none (tax names, 评论区, 田径运动, non-nouns).
- **Elaborations:** 11 were written and all were accepted by the validator (毛猪, 环评, 田径运动, 直情径行, 统一口径, 美团点评, 评书, 评理, 评话, 评头论足, 猪柳). The other 14 are transparent compounds. The 评书 note was trimmed under the 100-char cap.
