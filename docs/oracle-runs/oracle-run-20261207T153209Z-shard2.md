# Oracle run 2026-12-07T15:32:09Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. `--discoverable` was not run (another worker owns it).
- **Backup:** `server/backups/det-20261207T153215Z-20261207T153209Z-shard2-new.sql.gz` — already pruned by a later shard's backup (KEEP=1 is shared).
- **Batch (25):** 染上, 染病, 染色体, 染发, 格莱美奖, 标示, 比手划脚, 民主革命, 油锅, 演示, 无穷, 无穷远点, 热播, 狗胆包天, 奖状, 奖金, 王益区, 珠峰, 产妇, 登峰造极, 登革病毒, 发奖, 百花奖, 皮革, 益州
- **Budget at the end:** `seven_day` 15% (resets 2026-12-14T01:00Z). `five_hour` returned null.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** `promote-discoverable.js --apply` reported Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 rows are discoverable, and none has a null POS, long-def, example, frequency, breakdown or difficulty.
  - discoverable-without-a-valid-difficulty = 0 corpus-wide.
  - Approved or flagged validations touched since the run start = 0.
  - There are 0 validations rows on the batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin … HSK, frequency-score | 25 |
| cluster-definitions | 25. There were no SENSE SPLIT or SENSE RENAMED lines. |
| long-definitions / citations | 25. The opus retry ran for 民主革命 (Marxist sense) and 珠峰. Citations were stamped by apply. |
| example-sentences | 25. 产妇 needed one extra seg-audit and tagger cycle. |
| classifier | 11 got a classifier and 14 did not. |
| breakdown-senses | 25/25 |
| breakdown-elaboration | 13 notes and 12 null. |
| superposition-groups | Export captured 0 prompts (50 characters were already current), then apply stamped 25/25. |

**Breakdown-elaboration detail:**
- 11 notes were accepted at the first review.
- 比手划脚 was rejected as invented_imagery and rewritten.
- 演示 was rejected as restates_definition and repaired to no note.
- 无穷 was rejected as sense_correction and repaired to no note.

**Classifiers assigned:**
- 染色体: 条
- 格莱美奖: 项/座
- 民主革命: 场/次
- 油锅: 口
- 奖状: 张
- 奖金: 笔
- 产妇: 名/位/个
- 登革病毒: 种
- 皮革: 块/张
- 无穷远点: 个
- 演示: 次 (⚠ a verbal classifier; questionable)

## Review notes / flags for a human
- **CLUSTER REVIEW:**
  - 染发: "tint" and "rinse" are noun-like glosses.
  - 比手划脚: the variant-spelling gloss was kept.
  - 民主革命: the Marxist "bourgeois revolution" split is debatable, and the headline gloss reads "democratic revolt".
  - 演示: the "presentation" cluster could be merged.
- **BREAKDOWN SENSE REVIEW:**
  - Transliteration characters were given their nearest literal sense:
    - 格莱美奖 格/美
    - 登革病毒 登
    - 珠峰 珠
  - Proper-name characters (王益区 王/益, 益州 益) got their literal senses.
  - 民主革命 主 → "main / primary" and 命 → "order / command". 革命's "mandate" sense is missing.
  - 染上 染 → the disease sense. The word also covers picking up habits.
- **Segmenter gaps that seg-audit cannot fix:**
  - 铜川 was split 铜/川 in the 王益区 sentence.
  - 四川 was split 四/川 in the 益州 sentence.
- **Seg-audit splits given:**
  - 体细胞
  - 十六
  - 得了 ×2
  - 真是 ×2
  - 都会 ×2
  - 清真
  - 有了
  - 说说
  - 就是
- **Quality concern:** the 王益区 example claims it is Tongchuan's oldest urban area. This is unverified.
- **Drift:** sentenceSenseOrphan went from 166 at round start to **116** corpus-wide. The refresh worker's reconcile is running.
- **Concerns / exclusions:** none added.
