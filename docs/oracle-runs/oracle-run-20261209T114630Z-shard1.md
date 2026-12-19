# Oracle run 2026-12-09T11:17Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope; another worker owns it).
- **Backup:** `server/backups/det-20261209T111710Z-shard1-4-new.sql.gz` (since pruned by the next shard's backup; KEEP=1 is shared)
- **Batch (24):** 责问, 赤贫如洗, 辞令, 辞去, 辞书, 辞行, 通用拼音, 连拖带拉, 道谢, 重责, 金昌市, 针叶植物, 开盘汇率, 开脱罪责, 阿拖品化, 非常感谢, 顶谢, 高危, 鲜亮, 鲜味, 鲜少, 鲜活, 鲜红, 黄色炸药
- **Excluded on purpose:** 监禁. Its breakdown-senses step stalls because none of its components have clusters (known planner residue).
- **Result:** converged (planner re-run: 0 prompts across 0 scripts). `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:** 0 approved/flagged fields overwritten. `discoverable_without_level` = 0. The corpus-wide orphaned breakdown-sense count is 0. All 24/24 batch rows are discoverable, with partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown and difficulty all set.
- **Budget at end:** weekly_all 67%; five_hour null.
- **Content policy (§3c):** nothing dropped.

## Flags for human review
- **CLUSTER REVIEW:**
  - 鲜少: "rarely" and "very few" were kept as one cluster.
  - 重责: split on purpose into "heavy responsibility" and "serious criticism".
  - Two other words also got two clusters: 辞令 (diplomatic language / rhetoric) and 鲜活 (vivid / live fresh food).
- **辞令:** 令 was first tagged "honorific (your esteemed)", which was poor. It was re-run with `--force` and now reads "to order / an order".
- **Example sentences:** 24 written. The reviewer rejected 鲜少 and 鲜红, and both were rewritten. 7 segment exceptions were stored across 63 audited sentences. 辞去's sentence first had 有了 as one segment; it was corrected to 有 / 了, with the tagger giving 有 = verb and 了 = particle.
- **Breakdown-senses review notes:** no candidate sense fit exactly for these, so the nearest was picked:
  - 令 in 辞令
  - 行 in 辞行 (it could also be "to go")
  - 通 in 通用拼音
  - 连/带 in the 连X带Y pattern of 连拖带拉
  - 责 in 重责 (it could also be "to blame")
  - 金 in 金昌市 (place name)
  - 开 in 开脱罪责 (the "away/off" complement)
  - 拖/品 in 阿拖品化 (sound only)
  - 非/常 in 非常感谢
  - 顶 in 顶谢 (bowing the head)
- **Breakdown elaboration:**
  - 12 notes written: 责问, 赤贫如洗, 辞书, 辞行, 通用拼音, 连拖带拉, 针叶植物, 开脱罪责, 阿拖品化 [sound], 顶谢, 鲜味, 黄色炸药.
  - The validator rejected 开盘汇率 as `restates_definition`, and it was repaired to no note.
  - It rejected 鲜味 as `factual_error` (鲜 here means delicious, not fresh). The repair was accepted.
  - The other 12 words have no note.

## Classifiers
辞书 部/本 · 针叶植物 棵/株; the other 22 have none.

## Other steps
- Also ran: clusters, long-defs (24), citations (0 prompts, applied to stamp), word-forms and frequency-score.
- Frequency scores: 非常感谢 5; 道谢 and 高危 4; 阿拖品化 and 顶谢 1; the rest 2–3.
- superposition-groups: 0 prompts, all 54 characters already current, applied to stamp.
