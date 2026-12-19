# Oracle run 2026-12-07T18:32:20Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. No `--discoverable` invocation of any kind.
- **Backup:** `server/backups/det-20261207T183220Z-20261207T183220Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup, because KEEP=1 is shared across shards.
- **Batch (25):** 赫章县, 赫赫, 连锅端, 过度关怀, 过奖, 遗害无穷, 重操旧业, 金球奖, 金马奖, 锅, 锅巴, 锅盖头, 铁峰区, 铁锅, 开示, 开锅, 关怀, 雅怀, 电影奖, 电视广播, 电锅, 电饭锅, 非峰值, 革, 革吉
- **Budget at the end:** `weekly_all` 18% (17.3% precise); there is no five_hour window.
- **Convergence:** re-running the planner over the batch returned **0 prompts across 0 scripts**.
- **Promotion:** Promoted: 25 | Not ready: 0.
- **§5 verification:**
  - 25/25 discoverable.
  - Required nulls: only `breakdown` on the single-character words 锅 and 革. This is expected, because dictionary-breakdown applies only to multi-character words.
  - discoverable_without_level = 0.
  - validator overwrites = 0.
  - freq drift = 0.
  - The corpus-wide discoverable zh count is 42,880. That figure describes a moving subset.
- **Drift:** the `--words` convergence run printed no cross-row drift lines for this batch.

## Scripts run (planner order, export → author → apply)
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, POS, word-forms, hsk-level | 25 (as applicable) |
| frequency-score, cluster-definitions | 25. 锅: `SENSE RENAMED`, carried forward by senseCarryForward |
| long-definitions / longdef-citations | 25 / 25 |
| example-sentences | 25, over several reviewer, rewrite, seg-audit and tagger links |
| breakdown-senses | 22, the multi-character words that have clustered components |
| breakdown-elaboration | 13 notes and 10 null. The reviewer rejected 过奖 (restates_definition), and the repair was null |
| superposition-groups | 0 prompts (41 characters current); apply stamped 23/23 |
| classifier | 25 stamped: 9 with a classifier, 16 without. 金球奖/电影奖 个,项; 金马奖 届; 锅/铁锅 口,个; 锅巴 块,片; 锅盖头 个; 电锅/电饭锅 个,台 |

## Review notes / flags for a human
- **I overrode the example-sentence reviewer to reject segmentation errors:**
  - 革吉: 拉萨 was split into single characters. It was rewritten as "去【革吉】的路很远，要开好几天的车。"
  - 电锅: "搬 家的" was mis-segmented. It was rewritten as "这个【电锅】你还要吗？不要的话我就送人了。"
  - 赫章县 and 铁峰区: reviewer overrides on their place-name sentences.
- **Multi-sense duplicates rejected:** 开示 and 革 each had duplicate sentences, which were rejected.
- **Seg-audit flags:** 一家, and 得了 twice (one was 居然得了电影奖).
- **Stale prompts left unanswered on purpose** (they are superseded by rewrites): the taggers for the 赫章县 / 重操旧业 / 铁峰区 original sentences, and the 搬家 audit.
- **Elaboration:** the first 赫赫 note was over the 100-character cap for 2-character words. The assert blocked the write, and the shortened note was accepted.
