# Oracle run 20261209T043214Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-09 04:32Z → ~05:50Z | 56% → 57% (56.9) | not reported | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261209T043216Z-shard2-r0432.sql.gz`. It was already gone at report time: another shard's later backup pruned it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
灭门#66770 L6 · 汉寿县#67322 L6 · 烧饼#70350 L4 · 牛头犬#71010 L5 · 犬伤#71414 L6 · 犬子#71418 L6 · 犬科#71422 L6 · 犬马之劳#71426 L6 · 狂欢#71510 L5 · 玉米饼#72278 L4 · 琴手#72962 L5 · 琴通尼#72970 L6 · 琴鸟#72974 L6 · 生灭#73754 L6 · 生还者#73886 L5 · 皮囊#76518 L6 · 皮萨饼#76570 L4 · 炮响#78734 L6 · 福寿#80094 L6 · 管风琴#82606 L5 · 组合音响#84654 L5 · 结欢#84754 L6 · 绝灭#84854 L6 · 脑充血#89982 L6 · 胶囊酒店#90334 L5

- Rejected by the promoter: none.
- Content policy (§3c): no words dropped. 灭门 and 绝灭 are crime and biology vocabulary, not slurs.
- Corpus zh discoverable: **46,162** after this round. This is a moving subset, and the other shards promote in parallel.

## Per script
- **Upstream steps** (numbered-pinyin, dictionary-breakdown, PDA, POS, word-forms, HSK, frequency, clusters, long definitions, citations): all done.
  - Clusters: 炮响 has 2 (sound of gunfire / momentous news). 狂欢 has 2 (to carouse / revelry); the merriment split could arguably be merged.
  - 汉寿县 and 福寿 store their pinyin as "shoù", the known où malformation. It is flagged here and was not fixed.
  - 犬马之劳's glosses are redundant ("faithful service; fig. faithful service").
- **example-sentences:** done, with 3 sentences for each of the 25 words.
  - Seg-audit re-splits: 奶奶的, 家养, 上去 (马上去), 上万 (世上万物), 里带, 坏了 (吓坏了), 着花 and 开花 (看着花开花落), 小学 (从小学小提琴), 小的, 那是, 人们 (老人们).
  - Taggers: 效 in 效犬马之劳 has no fitting sense among its candidates ("effect" / "to imitate"); "to imitate" was the least-bad pick. The segmenter split 湖南 into 湖 / 南 in one sentence.
  - 炮响's sentence-2 translation ("momentous blast of news") is awkward.
- **classifier:** 25 updated (14 with a classifier, 11 with none).
- **breakdown-senses:** 25 updated. The characters in 汉寿县, 琴通尼 (琴/通) and 皮萨饼 (皮) are used for their name or sound, and no phonetic sense was offered, so these got best-guess senses. 玉米饼 米 = "rice" (part of 玉米, "corn").
- **breakdown-elaboration:**
  - 16 notes, all accepted by the reviewer:
    - **sound:** 琴通尼, 皮萨饼
    - **image:** the other 14
  - 9 words got no note.
- **superposition-groups:** 0 prompts (all 47 characters were already current); apply ran, 25/25 rows complete.

## Verification (§5)
- Difficulty 4–6 on all 25 rows. 25/25 have exampleSentences and longDefinition.
- Validations rows on the batch: 0, so there was nothing validator-protected to overwrite.
- **Process note:** a read-only `oracle-plan.js --discoverable --limit=1` was run once to read the drift counter, against this round's NEW-role instruction. It wrote nothing, its output was discarded, and no drift number came from it, so drift was not measured this round.
