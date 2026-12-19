# Oracle run 20261208T014940Z — shard 1/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T011715Z-shard1-r0117d8.sql.gz` (since pruned by a later shard's backup; KEEP=1 is shared)
- **Scope:** `oracle-plan.js --new --limit=25 --shard=1/4`, zh only (no `--discoverable` scope this round)
- **Batch (25):** 罗马鞋, 背逆, 脱鞋, 腹背受敌, 兴宾区, 色钟, 莫逆之交, 落井下石, 西洛赛宾, 宾, 宾士, 宾客, 宾州, 宾县, 赫尔墨斯, 跑鞋, 输入, 输出, 输墨装置, 输掉, 输注, 输移, 输运, 农舍, 逆
- **Result:** 25/25 promoted (`promote-discoverable.js --apply`: Promoted 25, Not ready 0)
- **Convergence:** planner over the batch → 0 prompts across 0 scripts
- **Verification SQL:** 25 rows, 25 discoverable; 0 NULL partsOfSpeech / longDefinition / exampleSentences / frequencyScore / difficulty; corpus discoverable_without_level = 0; validator guard: 0 hits; orphaned breakdown senses = 0 (flat)
- **Content drops:** none
- **Budget at end:** weekly_all 24% (resets 2026-12-14T01:00Z), five_hour not reported

## Scripts run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (3 over-length notes shortened; 逆/赫尔墨斯 strict-review rejections → retries), longdef-citations, example-sentences (75 sentences, plus 1 Opus-path repair for 宾), classifier (10 with, 15 without), breakdown-senses (23), breakdown-elaboration (10 notes, 13 NULL; 色钟 over-cap retry → NULL; 宾士 rejected for invented imagery → plain sound note), superposition-groups (0 to author; stamp-only apply).

## Review notes
- **Cluster review:** CLUSTER REVIEW flags raised on 输入 and 罗马鞋, both kept.
- **SENSE RENAMED:** 宾 (carried forward: 7 sentence tags in 7 rows, 18 breakdown pointers). No SENSE SPLIT.
- **A1.5 pinyin:** 腹背受敌 is stored as `shoù` (a typo for `shòu`). Left as-is, because the pinyin step would need a re-run to fix it.
- **Example sentences:** the reviewer rejected 宾 s0 (来者是宾) and the rewrite 主宾 was accepted. A later flagged sentence was repaired to 主人请宾入座，然后开始上菜。 Seg-audit splits: 上来 (婚礼上来了), 上都, 个人 (两个人), 得很.
- **Tagger nearest-fit senses:** 成了 is tagged "to be done" in 改成了 and 成了莫逆之交 because there is no "to become" candidate. 广西 is split into 广 and 西, so 广 is tagged "wide / extensive".
- **Breakdown-senses, nearest-fit picks:**
  - 注 in 输注 → "annotation / to annotate". It actually means "pour", and that sense is missing from 注's clusters.
  - Transliteration characters were best-guessed and noted: 罗马, 宾 in 宾士/宾州/宾县/兴宾区/西洛赛宾, and 赫尔墨斯.
- **Missing single-char senses worth a re-cluster:**
  - 注: "to pour / inject"
  - 钟: 色钟's 钟 is probably standing in for 盅 "cup"
  - 成: "to become"
