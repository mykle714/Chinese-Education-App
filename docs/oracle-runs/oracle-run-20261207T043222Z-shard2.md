# Oracle run 2026-12-07T04:32:22Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T043222Z-shard2-new.sql.gz`. It was taken successfully and then **pruned** by a later shard's backup (the shared KEEP=1 rotation). The newest dump on disk is now `det-20261207T050219Z-shard04-refresh.sql.gz`.
- **Batch (25):** 数据总线, 根据地, 树挂, 永磁, 法则, 减掉, 汤姆, 准则, 然则, 父子, 父母, 父系, 父亲节, 理据, 异父, 当掉, 当断则断, 白蛇传, 硬磁盘, 磁, 磁力线, 磁化, 磁单极子, 磁带, 磁条
- **Usage:** weekly_all was 4% at the end of the round, against an 85% cap. The five-hour window reading was null.

## Steps run (planner order)
Full manifest, ending with longdef-citations (0 prompts), example-sentences, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply stamped 24/24) and classifier. Classifier became applicable only on the convergence re-run.

## Convergence and promotion
- The planner re-run over the batch returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: **25 promoted**, 0 not ready. Difficulty ranged from 4 to 6.

## §5 verification
- All 25 rows are discoverable, and none is missing POS, longDefinition, exampleSentences, frequencyScore or breakdown.
- Reviewed fields touched this round: **0**.
- Discoverable rows without a level: **0**.
- Corpus-wide orphaned breakdown senses: **0** (flat).
- Classifier: 11 of 25 got one. Elaborations: 7 notes and 17 null.

## Flags for human review
- **CLUSTER REVIEW:**
  - 理据: the "(linguistic) motivation" sense was kept as its own cluster.
  - 当掉: the senses are Taiwan colloquial; "to pawn" is the literal sense.
  - 磁: has a "porcelain" sense (a variant of 瓷).
- **BREAKDOWN SENSE REVIEW** (the nearest available label was used):
  - 汤 in 汤姆 (a transliteration)
  - 准
  - 据
  - 系
  - 亲
  - 断
  - 子
- **Breakdown elaboration, 当掉:** the draft tied the "crash" slang to pawning. It was rejected as a factual error, because the crash sense comes from 当机, which echoes English "down". The word was stored with no note (NULL).
- **Example sentences:**
  - 磁 sentence "冰箱门上贴着一个磁贴" was rejected and rewritten as "这个笔帽是【磁】的，一盖就吸住了。"
  - Seg-audit splits:
    - 的姐 (异父)
    - 都会 (父亲节)
    - 才能 (磁化)
    - 不用 (磁条)
    - 不要 (硬磁盘). After this split the segmenter re-cut 要不要 as 要不 + 要; it was tagged as given.
  - Forced name-split tags:
    - 许 in 许仙 got the "to allow" sense.
    - 吉 in 吉林 got the "surname Ji" sense.
  - The 父系 tagger chained a retry when 典型 gained candidate senses. It was answered adj:1.
- **Long definitions:** over-length drafts were trimmed, and a risky idiom citation was dropped.

No slurs or explicit content were found, and nothing was added to the exclusion list.
