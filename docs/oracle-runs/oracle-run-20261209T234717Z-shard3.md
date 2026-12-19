# Oracle run 20261209T234717Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261209T234717Z-shard3-r2347.sql.gz. **It has since been pruned:** the shared KEEP=1 policy deleted it when the next shard took its backup. The newest det dump on disk is `det-20261210T001711Z-shard1-4-new.sql.gz`.
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 五更,人生如梦,人链,伊斯坦堡,伊斯兰堡,佛朗机,停更,元朗,光泽县,克朗代克,再融资,切齿腐心,劲射,劲拔,劲草,包乘,卡梅伦,古堡,古登堡,可劲,吃豆腐,吃鸭蛋,哥尼斯堡,丧,扣扣

## Result
- Promoted **23/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655) and **劲拔** (id 15363). Both are blocked on backfill-breakdown-senses because none of their components has clusters. This is the known all-unclustered stall: the script skips both rows without building a prompt.
- Final planner re-run: 2 prompts / 1 script (`--words=劲拔,扣扣`), which counts as converged (stall residue only).
- **扣扣 recurs:** the planner has put it in every shard-3 `--new` batch this session. It takes one slot per round and can never ship until 扣 has clusters.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 23 / 0 (丧 has a null `breakdown` because it is a single character, so the step does not apply) |
| discoverable_without_level (corpus) | 0 |
| breakdown-sense orphan drift (corpus) | 0 |
| validator guard hits since run start | 0 |
| corpus discoverable (zh, moving subset) | 48017 |
| weekly_all at end | 79.8% (resets 2026-12-14T01:00Z) |

## Review flags
- **Cluster short gloss:** 丧 "to lose (heart, life)" was rejected for its parenthetical. It was repaired to "to lose".
- **Example sentences:** split-form targets were rewritten. 吃豆腐 sentence 1 was rejected, then retried and accepted.
- **Seg-audit offenders:**
  - 个人 (几百个人)
  - 上来 (海上来的)
  - 吃的 (好吃的小吃)
  - 得很 (写得很劲拔)
  - 谁知道 and 国人 (the 佛朗机 sentence)
  - 里人 (村里人)
- **Classifiers:** 人链 [条], 古堡 [座], 劲射 [脚], 劲草 [株]. 20 have none.
- **Breakdown senses (closest-candidate picks):**
  - Transliterations got best-guess glosses: 伊/坦/兰 (伊斯坦堡, 伊斯兰堡), 佛/机 (佛朗机), 代/克 (克朗代克), 伦/卡 (卡梅伦) and 登 (古登堡).
  - 元 in 元朗 is a place-name character.
  - 可 in 可劲 was tagged "can, may, -able". It means "to the full extent" (可着), and the "emphatic really" cluster would have been closer.
- **Character glosses (cross-row):**
  - 劲 shows "Taiwan pr. [jing4]".
  - 更 shows "even more" in 五更/停更. The real sense is gēng: watch / update.
  - 乘 shows "(archaic) four" in 包乘.
  - 堡 shows "(bound form) burger" in 古堡 and every 堡 place name.
  - The single-character lead glosses need a look.
- **Breakdown elaboration (23 notes):**
  - Null: 人生如梦, 人链, 元朗, 光泽县, 古堡.
  - Sound notes for the transliterations. The first drafts that glossed 堡 as "fort" were rejected and repaired to plain sound notes.
  - 停更 was rejected for sense_correction and repaired.
  - Rejected and repaired to null: 劲射 (restates_definition), 可劲 (wrong literal) and 吃豆腐 (folk_etymology; the tofu-slang origin is disputed).
- **Superposition:** 7 characters authored (丧, 堡, 拔, 梦, 泽, 融, 鸭).
  - 拔 leaves stroke 5 as a forced lone tile.
  - 融's 鬲 was split into top and bottom.
- No slurs or explicit content dropped. 吃豆腐 ("to take liberties / sexually harass") is a standard idiom and was kept.
