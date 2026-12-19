# Oracle run 20261206T043223Z — shard 2/4, zh NEW

- **Scope:** zh `--new`, shard 2/4, one round. Batch r0432 (25): 森森, 森罗, 枪杆儿, 横拍, 归零地, 油亮, 流拍, 清亮, 清零, 汤普森, 满清政府, 汉森, 激光笔, 激战, 激活, 激素, 激起, 无任感激, 独创性, 王府, 球拍, 瓦亮, 田亮, 发明创造, 真亮
- **Backup:** `server/backups/det-20261206T043223Z-shard2-new.sql.gz`. It was pruned by the next shard's backup (KEEP=1 is shared across shards).
- **Outcome:** CONVERGED. Planner re-run returned 0 prompts across 0 scripts. Promoted 25/25; corpus discoverable count is 40,395, which includes rows promoted by other shards.
- **Usage at end:** weekly_all 74%.

## Script notes
- **cluster-definitions / long-definitions / longdef-citations:** complete. Six long-defs went over the cap, and the retry won in each case.
- **example-sentences:** 25/25. The reviewer rejected three sentences, and each was repaired: 森森 became a standalone 森森的松林, 王府 became the common noun, 真亮 became 听得真亮. Nine segment exceptions: 一二, 的话, 看不过, 家的, 得很, 空中, 十分, 多细胞, and 就是 (split into 就 + 是 in 森森's sentence). In the sentence tagger, 得了 and 成了 had no fitting candidate sense, so sense was omitted. Sentence drift corpus-wide is 37 (flat).
- **classifier:** 7/25 have a classifier: 枪杆儿 支/杆, 激光笔 支/个, 激战 场, 激素 种, 王府 座, 球拍 副/把/支, 发明创造 项.
- **breakdown-senses:** 24 updated. Review notes:
  - 流拍: 拍 has no auction sense. It was tagged "to pat / clap" (recurring gap).
  - 汤普森 and 汉森: phonetic transliterations.
  - 田亮: personal name.
  - 无任感激: literary 无任.
  - 发明创造: lexicalized 发明.
- **breakdown-elaboration:** 16 notes drafted and 14 accepted. 激光笔 was rejected for restating the definition, and its rewrite is null. 归零地 was rejected and rewritten as a calque of "Ground Zero", then accepted. 汤普森 and 汉森 are "sound" notes.
- **superposition-groups:** 0 prompts. All 41 characters were already current, and the apply stamped 25/25.

## Checks
- §5: validations count 42 (none created by this round). discoverable_without_level = 0. Null check on discoverable zh (POS / longDef / sentences / clusters) = 0.
- Cluster review: 森罗.
- No content-policy drops.
- Gaps: 拍 still has no auction sense, so 流拍 and 土拍 fall back to "to pat / clap".
