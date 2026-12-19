# Oracle run 2026-12-09T15:17Z: shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only. The `--discoverable` scope was not run; another worker owns it.
- **Backup:** `server/backups/det-20261209T151713Z-shard1-r1517d9.sql.gz`. KEEP=1 is shared across shards, so a later shard's backup may prune it.
- **Batch (24):** 神采, 科隆群岛, 积累性, 穷于应付, 童女, 童子军, 童年, 童模, 童真, 童装, 童军, 管他的, 累加器, 累死累活, 累累, 紧扣, 美人腿, 腿脚, 兴隆台, 花童, 触地得分, 触手可得, 触控点, 触发
- **Result:** converged. The planner re-run returned 0 prompts across 0 scripts. `promote-discoverable.js --apply` promoted **24/24** and left 0 not ready.
- **§5 verification:**
  - All 24 rows have partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier and difficulty set.
  - `discoverable_without_level` is 0.
  - 0 approved or flagged validations are on rows whose sentences ran after 15:17Z.
  - Orphaned breakdown senses, corpus-wide: 0, unchanged.
- **Budget:** weekly_all 70% at preflight and 71% (70.7) at the end. five_hour was null.
- **Content policy (§3c):** nothing was dropped.

## Flags for human review
- **Data quirks:**
  - 紧扣's `pronunciation` carries the cedict tone-mark typo "jǐn koù" (should be kòu). It is the same typo as the other 扣 headwords.
  - 累累 is stored as léi léi (the "gaunt / in strings" reading). Its sentences cover both the "repeatedly" and the "gaunt" senses.
- **Long definitions:**
  - The reviewer rejected the first drafts for 累累 (the gaunt sense) and 穷于应付.
  - In both cases the adjudicator picked the revised version.
- **Example sentences:**
  - Rejected and rewritten:
    - 神采 s0, as unnatural. Replaced with 她今天【神采】飞扬….
    - 积累性 s1, because the drug sentence wants 蓄积性. Replaced with 压力对健康的影响是【积累性】的….
    - 腿脚 s1, for a translation mismatch.
  - 科隆群岛 s0 (…大海…) was rejected after the segmentation audit split 大海 and the segmenter re-glued it into 多大. It was rewritten as 【科隆群岛】上住着很多海龟。
  - Bad multi-character segments reported to the seg-audit, then re-segmented cleanly:
    - 就是 (童军)
    - 说中 (童女)
    - 除了 (累累)
    - 我去 (腿脚)
    - 吃的 (触手可得, now 好吃/的)
    - 什么事 (触发, now 什么/事情)
  - 童真 has 4 sentences; the extra one is an adjective use, 她的笑容很【童真】.
  - The tagger prompt 368330a412d6d6ca belongs to the superseded 科隆群岛 sentence and was left unanswered on purpose.
- **Breakdown-senses review notes:**
  - 科 in 科隆群岛 is phonetic; no candidate sense applies.
  - 兴/台 in 兴隆台 are part of a place name, so their senses were chosen literally.
  - For the following, the nearest label was picked:
    - 采 in 神采 (really 彩, "radiance")
    - 穷 in 穷于应付 ("to use up")
    - 活 in 累死累活 ("work / a job")
- **Breakdown elaboration:**
  - 15 notes were drafted. The validator rejected 触控点's draft as restates_definition, and its retry was answered null.
  - 14 notes were accepted: 神采, 科隆群岛 [sound, Colón], 穷于应付, 童子军, 童真, 童军, 管他的, 累死累活, 累累, 紧扣, 美人腿, 触地得分, 触手可得, 触发.
  - The other 10 words have no note.
- **Ops:** a stale `/tmp/el.json`, probably written by a parallel worker, was appended to this shard's answers file by mistake. Its prompt IDs match nothing in this round, so it had no effect. From then on, temp files used the `/tmp/r1517d9.*` prefix.

## Classifiers
童女 个/位 · 童子军 名/个 · 童模 个/名/位 · 童装 件/套 · 童军 名/个 · 累加器 个 · 美人腿 根/支 · 花童 个/位/名 · 触控点 个. The other 15 have none.
