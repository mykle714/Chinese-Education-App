# Oracle run 20261205T214722Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (25) | 初探, 战国七雄, 投影仪, 撒, 撒手不管, 撒拉, 撒种, 撒脚, 撒马尔干, 服仪, 板壁, 横结肠, 民族英雄, 民雄乡, 水族馆, 海肠子, 清史馆, 争雄, 球馆, 生活馆, 直肠, 破壁机, 空肠, 细胞壁, 结肠炎 |
| Backup | `det-20261205T214727Z-20261205T214722Z-shard3-new.sql.gz`. The server/backups copy was already pruned by the shared KEEP=1; a copy is kept in `/tmp/s34/`. |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** (one classifier step was needed after the first re-plan) |
| Promotion | **25/25 promoted**, 0 not ready |
| Content-policy drops | none |
| Usage | weekly_all 68% at the last check |

## Steps run
- the early manifest steps (pinyin, breakdown, definitions array, POS, word-forms)
- hsk-level (24)
- frequency-score (24)
- cluster-definitions (25): 撒 got 4 clusters. Its two CLUSTER REVIEW lines are expected: an intentional sǎ/sā heteronym split, and "possible tone mix-up sa3/sa1". One SHORT GLOSS REVIEW: "to give expression to" was shortened to "to vent".
- long-definitions (25): 撒's draft carried "to pee" register commentary, which was rejected and rewritten.
- longdef-citations (0 prompts; applied)
- example-sentences (24 words, 72 sentences): 10 segment-exception tokens were stored on 9 sentences (在地, 带孩子, 得了, 海里, 族人, 才能, 长得, 都会, 年前, 看清). 初探 needed no new prompt; its sentences pass §5.
- breakdown-senses (23)
- breakdown-elaboration: 13 notes, all accepted by the validator, 0 repaired
- superposition-groups (0 prompts; applied to stamp)
- classifier (9 got a classifier, 15 got none)

## §5 verification
- discoverable_without_level: **0**
- Validations touched since the run started: **0**
- Batch rows incomplete or not discoverable: **0**
- Orphaned breakdown senses (corpus-wide): **0**
- Corpus: 39,820 zh rows discoverable. This is a moving subset.

## Classifiers
- 投影仪: 台, 个
- 板壁: 块, 道
- 民族英雄: 位, 个
- 水族馆: 座, 家, 个
- 球馆: 座, 个, 家
- 生活馆: 座, 家
- 破壁机: 台
- 细胞壁: 层
- 海肠子: 条
- The other 15 words got none.

## Breakdown elaboration
- **Image notes:** 战国七雄, 投影仪, 撒手不管, 撒脚, 水族馆, 海肠子, 争雄, 破壁机, 细胞壁
- **Calque notes (image kind):** 直肠 (Latin *rectum*), 空肠 (Latin *jejunum*)
- **Sound notes:** 撒拉 (Salar), 撒马尔干 (Samarkand)
- **No note (10):** 撒种, 服仪, 板壁, 横结肠, 民族英雄, 民雄乡, 清史馆, 球馆, 生活馆, 结肠炎

## Items for human review
- **Breakdown-senses closest-label picks** (each has a reviewNote):
  - 撒拉, 撒马尔干: these are transliterations, so each character got a best-guess sense
  - 横结肠: the 结 sense is opaque
  - 水族馆: 族 is read as "category"
  - 细胞壁: a calque
  - 结肠炎: also flagged by BREAKDOWN SENSE REVIEW
- **撒 clusters:** check the sǎ/sā split and the tone-mix-up warning.
