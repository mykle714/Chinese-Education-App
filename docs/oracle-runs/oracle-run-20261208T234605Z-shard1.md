# Oracle run 20261208T234605Z — shard 1/4, zh NEW

- **Role / scope:** NEW worker, zh only, `--shard=1/4`; `--discoverable` not run (another worker owns it).
- **Backup:** `server/backups/det-20261208T231712Z-shard1-r2317d8.sql.gz`. The shard-2/4 backup has since pruned it (KEEP=1 is shared across shards).
- **Batch (24):** 大犬座, 大饼, 天琴星座, 太阳饼, 失欢, 威化饼干, 富贵寿考, 小提琴手, 小犬, 工业旅游, 巨大影响, 巴哥犬, 影响, 影响面, 徒步旅行, 快闪族, 爱犬, 手风琴, 打响鼻儿, 承欢, 抗核加固, 拜寿, 提琴, 放闪
- **Result:** the full manifest was enriched. Planner re-run over the batch: **0 prompts across 0 scripts**. `promote-discoverable.js --apply`: **24/24 promoted**, 0 not ready.
- **Usage at close:** weekly_all 52% (resets 2026-12-14T01:00Z); five_hour returned null.

## §5 verification
- 24/24 discoverable, and 0 are missing partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier or difficulty.
- Discoverable rows without a valid level: **0**.
- Validator-reviewed fields touched this round: **0**.
- Corpus-wide orphaned breakdown senses: **0**.

## Step notes
- **Example sentences:** the reviewer rejected 2 sentences, both retries were accepted:
  - 拜寿 #1 used a New Year setting, which misuses the word.
  - 提琴 #1 only showed the word inside 大提琴.
  - Seg-audit split 7 segments across 66 sentences (家的 ×2, 马累, 新政, 还是, 成了, 完了).
- **Classifier:** 9 words got a classifier:
  - 大饼: 张/块/个
  - 太阳饼: 块/个
  - 威化饼干: 块/片/包
  - 小提琴手: 位/名/个
  - 小犬, 巴哥犬, 爱犬: 只/条
  - 手风琴: 架/台
  - 提琴: 把
- **Breakdown senses:** 4 nearest-fit picks raised review flags:
  - 提 in 提琴 and 小提琴手: a fixed instrument name.
  - 巴 in 巴哥犬: a phonetic loan.
  - 承 in 承欢: 承 means "to serve", but the nearest candidate was "to undertake".
  - Unflagged, also nearest-fit:
    - 考 in 富贵寿考 was tagged "deceased father"; the true sense is "aged", which has no cluster.
    - 化 in 威化饼干: a sound loan.
    - 太 in 太阳饼.
- **Breakdown elaboration:** 15 notes were written and the validator accepted all 15. 9 words got no note. Two are sound notes: 威化 = wafer and 巴哥 = pug.
- **Long-def citations:** nothing to translate.
- **Superposition groups:** 0 prompts; all 49 characters were already current.

## Flags for human review
- 富贵寿考 and 拜寿 store the cedict tone typo `shoù` in their pinyin. Not fixed.
- 提琴's dd is "violin family".
- CLUSTER REVIEW flags: 失欢, 小犬, 影响.
- 放闪's long definition contains "roll their eyes"; the reviewer accepted it.
- 考 lacks an "aged / old age" sense cluster, and 巴, 化 and 提 lack a transliteration sense.
- No content-policy drops.
