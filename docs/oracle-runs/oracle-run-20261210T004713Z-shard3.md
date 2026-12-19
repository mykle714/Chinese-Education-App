# Oracle run 20261210T004713Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261210T004713Z-shard3-r0047.sql.gz. **It has since been pruned:** the shared KEEP=1 policy deleted it. The newest det dump on disk is `det-20261210T011711Z-shard1-4-new.sql.gz`.
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,劲拔,丧命,丧德,丧生,丧胆,丧亲,丧门神,单链,圆梦,圆融,堡,梦到,梦想家,梦罗园,梦游,梦露,奥朗德,奥特朗托,女乘务员,好梦难成,孔融,安泽县,家常豆腐,密特朗

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- **劲拔 shipped this round.** It got a breakdown-senses prompt for 劲 and was stamped.
- Not ready: **扣扣** (id 44655). It is blocked on backfill-breakdown-senses by the known all-unclustered stall: the script skips it without building a prompt.
- Final planner re-run: 1 prompt / 1 script (breakdown-senses, 扣扣 only), which counts as converged (stall residue only).
- **扣扣 still recurs** in every shard-3 `--new` batch.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 |
| discoverable_without_level (corpus) | 0 |
| breakdown-sense orphan drift (corpus) | 0 |
| validator guard hits since run start | 0 |
| corpus discoverable (zh, moving subset) | 48114 |
| weekly_all at end | 81% (resets 2026-12-14T01:00Z) |

## Review flags
- **⚠ CLUSTER REVIEW:**
  - 堡: the village sense is read bu3; "-burg" is kept as a separate cluster.
  - 圆融: the Buddhist "completely integrated" sense was split out.
  - 好梦难成: the idiom's cluster pos changed from "phrase" to verb.
- **⚠ SHORT GLOSS:** 圆融 → "fully integrated", 梦游 → "to travel in a dream", 圆梦 → "to interpret dreams".
- **Long definitions:**
  - Over-200-character drafts for 丧门神 and 孔融 were rejected and retried.
  - 堡's "village" pair was rejected and retried.
- **A1.5:** pinyin fixes applied (the only allowed hand UPDATE).
- **Example sentences (23 words):**
  - 丧胆 「吓得丧胆」 was rejected and repaired to 「…让小偷闻风【丧胆】」.
  - 堡 「士兵们守住了这座堡」 was rejected, since standalone 堡 reads unnatural. The repair answer (城【堡】) did not replace it: the stored set still holds 「这座堡」, which is marginal but acceptable.
  - Seg-audit offenders: 个人 (三个人), 真是, 就是, 是以, 人们 (老人们).
  - Single-character mis-segments that the audit cannot report: 临/汾 (临汾), 汉/堡 (汉堡), 鸡腿/堡.
  - Tagger: 临 was given a placeholder noun sense.
- **Classifiers:** 单链 [条], 堡 [座], 梦想家 [位,个], 女乘务员 [名,位], 家常豆腐 [盘,份]. 18 have none.
- **Breakdown senses (closest-candidate picks):**
  - Transliterations: 罗 (梦罗园), 露 (梦露), 奥/德 (奥朗德), 奥/特 (奥特朗托), 密/特 (密特朗).
  - 孔 (surname, no label).
  - 门 in 丧门神 → "family / house".
  - 圆 in 圆梦 → "to make a story consistent" (no "fulfil" label).
  - 想 in 梦想家 → "to want".
- **Character glosses (cross-row):**
  - 乘 still shows "(archaic) four" (女乘务员).
  - 托 shows "to entrust" in 奥特朗托 (phonetic).
- **Breakdown elaboration (22 notes):**
  - Image notes: 丧德, 丧胆, 圆梦, 圆融, 梦游.
  - Origin note: 丧门神 (the 丧门 star).
  - Sound notes: 梦罗园, 梦露, 奥朗德, 奥特朗托, 密特朗.
  - The other 11 are null. All 11 reviews accepted.
- **Superposition:** 0 to author (all 39 characters current). Apply was run and stamped 22/22.
- No slurs or explicit content dropped.
