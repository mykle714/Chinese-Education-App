# Oracle run 20261210T034712Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261210T034712Z-shard3-r0347.sql.gz. **It has since been pruned:** the shared KEEP=1 policy deleted it. The newest det dump on disk is `det-20261210T041712Z-shard1-4-new.sql.gz`.
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,母丧,毛泽东,没劲,沙堡,沙朗,海德尔堡,清风劲节,满福堡,汉堡包,汉尼拔,泽,泽普县,泽西,犯劲,玩物丧志,生抽,生物链,产业链,白日做梦,白秋沙鸭,知更鸟,神魔小说,福泽,科朗

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655). It is blocked on backfill-breakdown-senses by the known all-unclustered stall.
- Final planner re-run: 1 prompt / 1 script (breakdown-senses, 扣扣 only), which counts as converged (stall residue only).

## ⚠ Incident
- At 03:48:29Z a helper-script typo ran `chinese/backfill-numbered-pinyin` with an **empty** `--words=` (export mode; deterministic, no AI call). It recomputed and stamped **66,335 non-discoverable** zh rows (0 discoverable).
- A diff against the round's backup showed: 56,412 values unchanged, 9,922 lost a leading capital (Mao2 → mao2), and 1 spacing fix (niu2bi1 → niu2 bi1).
- That is the same output each row would get when its own batch runs, so the change was left in place.
- Fix: `run.r0347s3.sh` now aborts when the word list is empty.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 |
| discoverable_without_level (corpus) | 0 |
| reviewed-field moves since run start | 0 |
| sense-orphan drift (corpus-wide, §5 SQL) | 0 |
| corpus discoverable (zh, moving subset) | 48379 |
| weekly_all at end | 84% (resets 2026-12-14T01:00Z) |

## Review flags
- **CLUSTER REVIEW:** 泽 (id=67803). 泽 is mostly a bound form in modern usage, and the "damp/moist" sense is tagged adjective although the row's POS is noun only.
- **Example sentences:**
  - Segmentation gaps: these headwords have no det row, so the segmenter split them: 湖南, 新疆, 哥斯达黎加, 光泽, 恩泽.
  - In the 泽 sentences the target 泽 sits inside a compound (光泽 / 恩泽).
  - In 哥斯达黎加, 加 is tagged "Canada (abbr.)" as the closest place-name option.
  - Seg-audit split: 只是 in 「你能看出哪只是白秋沙鸭吗？」 was re-split into 只 (classifier) + 是.
- **Classifiers:** 沙堡 [座,个], 沙朗 [块,份], 满福堡 [个], 汉堡包 [个], 泽 [片], 生抽 [瓶], 生物链 [条], 产业链 [条], 白秋沙鸭 [只], 知更鸟 [只], 神魔小说 [部,本]. 13 have none.
- **Breakdown-senses closest picks (with reviewNotes):**
  - Transliterations: 沙朗/沙, 海德尔堡/海德尔, 满福堡/满福, 汉堡包/汉包, 汉尼拔/汉拔, 泽普县/泽, 泽西, 科朗/科.
  - Names: 毛泽东.
  - Other closest picks: 犯劲/犯 = "recurrence" (in this word it means "a fit of"); 白日做梦/白 = "blank" (in this word it means "broad daylight"); 白秋沙鸭/秋沙 (merganser); 神魔小说/小说.
- **Breakdown elaboration:**
  - Sound notes: 沙朗, 海德尔堡, 满福堡, 汉堡包, 汉尼拔, 泽普县, 泽西, 科朗.
  - Image notes: 没劲, 清风劲节, 犯劲, 玩物丧志, 生抽, 生物链, 产业链, 白日做梦, 白秋沙鸭, 神魔小说, 福泽.
  - Null: 母丧, 毛泽东, 沙堡, 知更鸟. 知更鸟 is null on purpose: the "knows the night watch" origin story is uncertain.
  - The validator rejected 犯劲's draft for invented_imagery. The repair "Have a bout of zest" was accepted.
- **Superposition:** 0 prompts (all 48 characters already current). Ran apply to stamp: 23/23.
