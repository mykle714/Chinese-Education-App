# Oracle run 20261209T013216Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-09 01:32Z → ~02:35Z | 54% → 54% | not reported | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261209T013209Z-shard2-new.sql.gz`. Another shard's later backup may prune it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
伏击#6822 L6 · 伏法#6826 L6 · 伏尔泰#6830 L6 · 伏特计#6834 L6 · 低音提琴#7206 L6 · 倒伏#8594 L6 · 伦琴#8870 L6 · 充#10370 L5 · 充值卡#10374 L4 · 充分就业#10378 L6 · 充气#10390 L5 · 充发#10398 L6 · 充军#10406 L6 · 充电站#10410 L4 · 刺丝囊#14190 L6 · 反响#18382 L5 · 可乐饼#19126 L5 · 合家欢#19626 L6 · 商旅#22058 L6 · 囊空如洗#23526 L6 · 四国犬#23586 L6 · 回充#23738 L5 · 固化#23990 L6 · 固定收入#24002 L5 · 固定点#24006 L6

- Rejected by the promoter: none.
- Corpus zh discoverable: **45,869** after this round. This is a moving subset, and the other shards promote in parallel.

## Per script
- process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score: done.
- **clusters:** 25 updated.
  - 充 printed `SENSE RENAMED`; the carry-forward handled it, and the end-of-round drift was 0.
  - Review notes:
    - 伦琴's cedict gloss says "mechanical engineer". Röntgen was a physicist.
    - 充值卡 carries a verb gloss ("to recharge a card").
- **long definitions:** done. **longdef-citations:** 0 prompts; apply was run anyway.
- **example-sentences:** 25 updated. Seg-audit flags: 里拉, 街上, 光是, 坏了, 新政, 一家.
  - 一家 in 我们订了一家市中心的商旅 had no fitting sense. It was resegmented as 一 / 家 and re-tagged. The stale tagger prompt `19a14db3f2185f7e` was left unanswered on purpose.
- **classifier:** 25 updated: 11 got a classifier and 14 got none.
- **breakdown-senses:** 24 updated. Transliterations got the closest label plus a reviewNote: 伏尔泰, 伏特计 (特), 伦琴, 可乐饼.
- **breakdown-elaboration:**
  - 14 notes, all accepted by the reviewer:
    - **sound:** 伏尔泰, 伦琴, 伏特计, 可乐饼
    - **image:** the rest
  - 10 words got no note: 倒伏, 充值卡, 充分就业, 充气, 充电站, 商旅, 回充, 固化, 固定收入, 固定点.
- **superposition-groups:** 0 prompts (all 50 characters were already current); apply was run and stamped 24/24.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows with no level (corpus) | 0 |
| Validator overwrites | 0 |
| breakdownSenseOrphan (corpus) | 0 |
| Batch rows missing enrichment | 0 (充 has no breakdown, which is correct for a single character) |
