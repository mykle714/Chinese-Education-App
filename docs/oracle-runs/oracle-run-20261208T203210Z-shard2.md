# Oracle run 20261208T203210Z — shard 2/4, NEW, zh

- **Scope:** `oracle-plan.js --new --limit=25 --shard=2/4` (zh only; the refresh scope belongs to another worker).
- **Backup:** `server/backups/det-20261208T203210Z-20261208T203210Z-shard-2-4.sql.gz` (may since have been pruned by another shard's backup — KEEP=1 is shared).
- **Result:** 25/25 promoted via `promote-discoverable.js --apply`. The planner re-run over the batch with `--shard=2/4` returned **0 prompts across 0 scripts**.
- **Batch:** 猪流感, 猪狗不如, 猪舍, 猪头, 路径, 路税, 遗产税, 野径, 野猪, 丁字梁, 三头肌, 不随意肌, 五祖拳, 五谷丰登, 佛教徒, 信徒, 优势, 优待票, 优于, 优步, 优异, 优等, 优衣库, 优质, 优选
- **Verification (§5):**
  - All 25 batch rows are `discoverable`, with 0 required-field NULLs.
  - Discoverable rows without a level = 0.
  - Approved/flagged validator fields touched since round start = 0.
  - Corpus-wide drift: breakdownSenseOrphan = 0, sentenceSenseOrphan = 0.
  - Corpus discoverable zh count after the round: 45,374 (all shards; a moving subset).
- **Usage at end:** weekly_all 49%, five_hour window not open.

## Steps run
Every zh manifest step ran in manifest order, through cluster-definitions (3 multi-sense splits, 1 tiebreak), long definitions, example sentences (25/25, three audit/tag links, one per sentence position), classifier (25 captured, 12 got a classifier), breakdown-senses (25), breakdown-elaboration (25: 9 notes, all validator-accepted; 16 null) and superposition-groups (0 prompts, apply stamped 25/25).

## Items for human review
- **⚠ CLUSTER REVIEW:**
  - 优选 (id 10222): split into "preferred" (adj) and "to optimize" (verb). These may really be one idea.
  - 猪头 (id 101874): the literal "pig's head" sense is split from the insult "fool / jerk". The tiebreak ranks the literal sense first.
  - 路径: split into "path / route" and "method / means".
- **Breakdown senses with no fitting candidate (best guess + reviewNote):** 丁字梁's 丁 → "adult man" (it is really the T-shaped glyph); 优步's 步 → "a step / pace" (transliteration); 优衣库's 衣/库 (brand name); 猪流感's 感 (part of 流感).
- **Example sentences:** seg-exception tokens stored on 3 of 75 sentences: 人们 (in 工人们), 大笔 (in 一大笔钱), and one from an earlier link.
- **§3c drops:** none.

## Samples
- **Classifiers:** 丁字梁 根 · 三头肌 块 · 五祖拳 套 · 佛教徒/信徒 个/位/名 · 优待票 张 · 优衣库 家 · 猪舍 个/间 · 猪头 个 · 路径/野径 条 · 野猪 头/只. The rest take none (taxes, diseases, abstract nouns, non-nouns).
- **Elaborations:** 丁字梁 (T-shaped glyph), 三头肌 (calque of Latin triceps), 五祖拳 (origin), 五谷丰登, 优步 (sound), 优衣库 (sound plus "clothes warehouse" ← Unique Clothing Warehouse), 猪流感, 猪狗不如, 猪头.
