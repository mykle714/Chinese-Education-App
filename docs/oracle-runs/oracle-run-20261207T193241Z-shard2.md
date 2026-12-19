# Oracle run 2026-12-07T19:32:41Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T193241Z-20261207T193241Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup, because KEEP=1 is shared across shards.
- **Batch (25):** 革命家, 革兰氏, 革兰阳性, 革面洗心, 显示器, 显赫人物, 马赫数, 体操, 高峰会, 鼠胆, 三湾乡, 三脚猫, 不停, 二重唱, 停下, 停工, 停手, 停放, 停业, 停产, 停盘, 停航, 停车, 停车格, 停电
- **Budget at the end:** `weekly_all` 18% (17.9% precise); there is no five_hour window.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - Required columns: 0 nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` and `difficulty`.
  - discoverable_without_level = 0.
  - validator overwrites since 19:32Z = 0.
  - rows_with_orphaned_sense (breakdown) = 0 corpus-wide.
  - The corpus-wide discoverable zh count is 42,930. That figure describes a moving subset.
- **Drift:** the `--words` convergence run printed no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, POS, word-forms, hsk-level | 25 (as applicable) |
| frequency-score, cluster-definitions | 25. 停放 and 停车 each got 2 clusters: 停车 is park [5] and machine stops [2]. No SENSE RENAMED or SPLIT lines |
| long-definitions / longdef-citations | 25, all accepted |
| example-sentences | 25, over the reviewer, rewrite, seg-audit and tagger links |
| classifier | 9 with a classifier: 二重唱 首,段; 革命家 位,个; 显示器 台,个; 显赫人物 位; 体操 套,节; 高峰会 次,届; 鼠胆 副; 三脚猫 个; 停车格 个 |
| breakdown-senses | 25. 革兰 (Gram) and 马赫 (Mach) are tagged as transliteration placeholders |
| breakdown-elaboration | 12 notes and 13 null. The reviewer accepted all 12 notes. There were 3 sound notes: 革兰氏, 革兰阳性 and 马赫数. 革命家 got an origin note (the Mandate of Heaven sense of 革命) |
| superposition-groups | 0 prompts (46 characters current); apply stamped 25/25 |

## Review notes / flags for a human
- **Cluster-review flags:**
  - 三脚猫: the source gloss "jack of no trades" is a nonstandard English phrase.
  - 革兰氏: the source definition has wrong dates (1953-1938) and misspells "Jaochim" (Hans Christian Gram). Worth a manual source fix.
- **Example sentences rejected and rewritten:**
  - 马赫数 → "这架飞机的最高【马赫数】是2。"
  - 鼠胆 → "别看他个子大，其实天生一副【鼠胆】。"
- **Seg-audit flags:** 下个, 有的 (in 所有的), 书写 (in 这本书写的), 真是, and 人们 (in 工人们).
- **Classifier:** the 个 given for 三脚猫 and 停车格 is arguably just the generic fallback.
- No content-policy drops.
