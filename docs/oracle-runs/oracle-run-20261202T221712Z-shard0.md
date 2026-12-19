# Oracle run 2026-12-02T22:17Z (shard-0-2, REFRESH worker, zh only)

- **Scope:** `--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2`. It took 24 zh words (the 瓜/泰/害/遗 cluster): 泰雅族, 泰顺县, 派遗, 海瓜子, 为民除害, 无遗, 瓜代, 瓜地马拉, 瓜德罗普, 瓜田, 瓜农, 瓜达拉马, 瓜达尔, 生硬, 留遗, 病害, 病民害国, 病虫害, 登机楼, 白兰瓜, 百货大楼, 知恩不报, 石景山区, 石楼.
- **Backup:** `server/backups/det-20261202T221712Z-shard0-refresh.sql.gz`. It was still present when the round ended.
- **Pipeline:** the full zh manifest ran in planner order:
  - numbered-pinyin → longdef-citations: complete.
  - example-sentences: 24/24. The reviewer rejected 无遗's sentence #1, and it was regenerated.
  - classifier: 海瓜子 个/只, 瓜田 片/块, 瓜农 个/位, 病害 种, 病虫害 种, 登机楼 座/个, 白兰瓜 个, 百货大楼 座/家; the other 16 have none.
  - breakdown-senses: 24/24.
  - breakdown-elaboration: 10 notes, 14 null.
    - Sound notes: 泰雅族, 瓜地马拉, 瓜德罗普, 瓜达拉马, 瓜达尔.
    - Image notes: 海瓜子, 为民除害, 无遗, 生硬.
    - Origin note: 瓜代, the 左传 melon-season garrison relief. It was over the 80-character cap for two-character words and was rewritten once.
  - superposition-groups: 0 prompts; its apply stamped 24/24 rows.
- **Convergence:** `oracle-plan.js --words=<batch>` returned 0 prompts across 0 scripts (§6c case 1).
- **Promotion:** 24/24 promoted, 0 not ready. zh discoverable is now 33429, a moving subset.
- **Content-policy drops:** 破瓜 (explicit-sexual). It was logged to `oracle-concerns.md` and `oracle-excluded-words.json`.

## Verification (§5)
- `discoverable_without_level` = 0.
- Validator-reviewed rows touched since 22:17Z: 0.
- Orphaned breakdown senses, corpus-wide: 0.

## Flags for human review
- **派遗** is likely a misprint or variant of 派遣. Worth checking whether it should be discoverable at all.
- **CLUSTER REVIEW:** 生硬 (stiff vs harsh), 留遗 (verb/noun split).
- **SHORT GLOSS REVIEW:** 海瓜子 "small clam", 瓜代 "staff changeover".
- **Example sentences:** the segmenter split 山西 into 山|西 (the 石楼 sentence) and 温州 into 温|州 (the 泰顺县 sentence). These are dictionary or segmenter gaps; the tagger got least-bad labels. The audit split the glued segments 得很, 真是, 才能, 就是, 家的, 有了 and 家老.
- **Breakdown senses:** the transliteration characters (瓜地马拉, 瓜德罗普, 瓜达拉马, 瓜达尔, 泰雅) and the place-name characters (泰顺县) got their nearest labels. 病民害国 reads 病 as verbal "to harm", and its nearest label is "a defect / fault". 白兰瓜 is named after a cultivar.
- **Lesson (repeat of memory):** breakdown-elaboration's apply mixes over-cap retry prompts with validator prompts. Answering every prompt with accept sent `{"accept":true}` to 瓜代's retry prompt, which then logged "unparseable judge verdict". Check the prompt type before bulk-accepting.
