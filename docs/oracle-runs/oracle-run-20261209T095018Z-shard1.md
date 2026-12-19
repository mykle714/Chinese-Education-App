# Oracle run 2026-12-09T09:50Z — shard 1/4 (zh, role NEW)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only (no `--discoverable` scope — owned by another worker).
- **Backup:** `server/backups/det-20261209T091713Z-shard1-r0917d9.sql.gz`
- **Batch (24):** 炸土豆条, 炸子鸡, 炸掉, 炸物, 炸药奖, 炸锅, 炸鱼, 爆炸物, 王炸, 生鲜, 病危, 盛世, 盛典, 盛大, 盛情, 盛极一时, 盛举, 盛装, 盛开, 票汇, 种子植物, 种植业, 红色炸弹, 索谢
- **Result:** converged (planner re-run: 0 prompts across 0 scripts); `promote-discoverable.js --apply` promoted **24/24**, 0 not ready.
- **§5 verification:** 0 approved/flagged fields overwritten; `discoverable_without_level` = 0; orphaned breakdown senses corpus-wide = 0 (no rise); 24/24 batch rows discoverable with partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, difficulty all set.
- **Budget at end:** weekly_all 65% (resets 2026-12-14T01:00Z); five_hour null.
- **Content policy (§3c):** nothing dropped. 监禁 remains on the exclusion list (all-unclustered breakdown-senses stall).

## A1.5 reading / data fixes
- **盛装** (id 76721): reading set to shèng (cedict most-popular reading; not chéng).
- **炸土豆条** (id 68737): pinyin typo doù → dòu.
- **炸锅**: mixed reading. The row is zhá (fryer, first cluster); the figurative "be in an uproar" and "burst out of the pot" senses are colloquially zhà. Both are kept in the clusters.

## Flags for human review
- **CLUSTER REVIEW 炸土豆条:** "chips" merged with "french fries".
- **CLUSTER REVIEW 炸锅:** heteronym readings (see above).
- **CLUSTER REVIEW 王炸:** the literal "both jokers" sense is split from the figurative "game-changer" sense.
- **SHORT GLOSS REVIEW:** 炸锅 → "to burst in the pan"; 王炸 → "pair of jokers".
- **Long definitions:** the validator rejected 炸药奖 and 红色炸弹 for `restates_gloss`; the Opus retries won.
- **Example sentences:** one 炸土豆条 sentence was rejected and rewritten ("这份【炸土豆条】刚出锅…"); 1 Opus repair. Segment exceptions stored: 人们, 得很, 花都, 吃的, 知道了.
- **Breakdown-senses review notes:** 王炸 王 = king (the jokers 大王/小王), 炸 = card-game "bomb"; 盛开 开 = "to open" (no "bloom" cluster); 票汇 票 = ticket/voucher (no "bank draft/bill" cluster); 红色炸弹 弹 = bullet/ball/pellet (no "bomb" cluster for 弹).
- **Breakdown elaboration:** 7 notes (炸土豆条, 炸药奖, 炸锅, 王炸, 票汇, 红色炸弹, 索谢). The first drafts for 盛情, 盛极一时 and 盛开 were rejected as `restates_definition` and repaired to no note. That leaves 17 with no note.

## Classifiers
炸土豆条 份/根 · 炸子鸡 只 · 炸物 份 · 炸锅 个/口 · 炸鱼 条/份 · 爆炸物 件 · 盛典 场/届 · 盛举 件/次 · 盛装 身/套 · 票汇 笔 · 种子植物 种/株 · 红色炸弹 张/个; others none.

## Other steps
word-forms, hsk-level (mostly HSK5/6; 炸土豆条 and 炸鱼 HSK4), frequency-score (生鲜 4, 索谢 1, seven words 2, the rest 3), longdef-citations (0 prompts, applied to stamp) and superposition-groups (0 prompts, all 39 characters already current, applied to stamp).
