# Oracle run 2026-12-07T03:32:18Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T033218Z-shard2-new.sql.gz`
- **Batch (25):** 干预, 引蛇出洞, 张挂, 心尖, 打尖, 打掉, 指尖, 掉, 掉举, 掉线, 掉转, 掉队, 挂图, 挂失, 挂心, 挂旗, 挂科, 挂号, 挂起, 挂马, 据报导, 据实以告, 据统计, 据点, 数据流
- **Usage:** weekly went from 2.3% to 3.0%, against an 85% cap. The five-hour window reading was null.

## Steps run (planner order)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (0 prompts), example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts; apply stamped 24/24).

## Convergence and promotion
- The planner re-run over the batch returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: **25 promoted**, 0 not ready.

## §5 verification
- All 25 rows are discoverable, with POS, longDefinition, exampleSentences (3 each; 掉 has 5), frequencyScore, breakdown, classifier and difficulty 3–6.
- Reviewed fields touched this round: **0**.
- Discoverable rows without a level: **0**.
- Corpus-wide orphaned breakdown senses: **0**.

## Flags for human review
- **CLUSTER REVIEW, 心尖:** the 心尖儿 / 心尖子 variants (the "my darling" sense).
- **SHORT GLOSS:** 心尖 and 挂号.
- **BREAKDOWN SENSE REVIEW** (the nearest available label was used):
  - 打尖 尖
  - 掉举 掉/举
  - 挂失 挂 (register)
  - 挂起 起
  - 挂马 马 (the 木马 abbreviation)
  - 据报导 导
  - 数据流 据
- **Breakdown elaboration, 挂科:** the draft note tied the slang 挂 "fail" to "hung = dead". It was rejected as folk etymology and stored as no note (NULL).
- **Long definitions:**
  - 掉's draft cited 掉书袋, a chengyu containing the headword. It was removed.
  - 引蛇出洞's long definition was trimmed to fit the cap.
- **Example sentences:**
  - 心尖 sentence 1 was rejected and regenerated as "这首歌唱到了我的心尖上…".
  - Seg-audit reported: 人们 (工人们), 上去, 再处理, 奶奶的, 想要, 不复, 红灯, 有人 (没有人), 歌唱 (歌 + 唱到).

## Incidents
- Early in the round, headline and frequency answers shared one answer map, which nulled 掉's cluster frequencies. They were restored with a `--rescore-only` apply.

No slurs or explicit content were found, and nothing was added to the exclusion list.
