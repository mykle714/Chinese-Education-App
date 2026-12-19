# Oracle run 20261206T053212Z — shard 2/4, zh NEW

- **Scope:** zh `--new`, shard 2/4, one round. Batch r0532 (25): 空拍机, 笔杆子, 联合政府, 胸无城府, 腰, 腰封, 腰果, 腰金衣紫, 腰鼓, 自拍器, 自拍神器, 舌, 舌战, 莫利森, 华府, 借由, 军政府, 转腰子, 近零, 过激, 金腰燕, 钱学森, 铁杆粉丝, 长舌, 开创性
- **Backup:** `server/backups/det-20261206T053215Z-20261206T053212Z-shard2-new.sql.gz`. It has since been pruned by another shard's backup (KEEP=1 is shared across shards).
- **Outcome:** CONVERGED. Planner re-run returned 0 prompts across 0 scripts. Promoted 25/25; corpus discoverable count is 40,470 / 114,701, which includes rows promoted by other shards.
- **Usage at end:** weekly_all 74.8% (cap 85%).

## Script notes
- **cluster-definitions:** CLUSTER REVIEW flagged 笔杆子, 腰, 转腰子, 长舌. SHORT GLOSS REVIEW flagged 4 entries.
- **long-definitions:** three drafts revised. 舌战, 长舌 and 华府 were rejected for citing an idiom containing the headword or for mentioning English.
- **example-sentences:** 75/75. The reviewer rejected two 近零 sentences (一直近零 and 近零的温度). They were repaired as 近零排放 and 近零能耗的建筑, and both repairs were accepted. Segment flags: 他用, 个人×2, 有人, 不觉 (不觉得 split as 不 + 觉得). In the sentence tagger, no candidate sense fit 有了, so sense was omitted. For review: 腰 #2 uses 炒腰花, and the 舌 sentences use 舌头/舌尖, so the headword sits inside a compound.
- **classifier:** 13 of 25 have a classifier. Examples: 空拍机 架/台, 腰鼓 面/个, 金腰燕 只, 舌战 场, 铁杆粉丝 个/位/名.
- **breakdown-senses:** 22 updated. Review notes:
  - Phonetic, no meaning applies: 莫利森 (transliteration), 华 in 华府 (short for 华盛顿), 粉丝 (transliteration of "fans").
  - 钱学森: 钱 is a surname.
  - 腰果 and 转腰子: tagged "kidney (as food)" for the kidney shape and for 腰子.
- **breakdown-elaboration:** 16 notes drafted and 15 accepted. 空拍机 was rejected for restating the definition, and its rewrite is null. 莫利森 is a "sound" note. 腰金衣紫, 华府 and 铁杆粉丝 are "origin" notes.
- **superposition-groups:** 0 prompts. All 47 characters were already current, and the apply stamped 23/23.

## Checks
- §5: no validations were touched by this round. discoverable_without_level = 0. The batch null check is clean, except breakdown on the single characters 腰 and 舌, which is expected. Orphaned breakdown senses: 0.
- No content-policy drops.
