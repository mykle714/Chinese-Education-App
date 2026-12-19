# Oracle run 20261210T014712Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261210T014712Z-shard3.sql.gz. **It has since been pruned:** the shared KEEP=1 policy deleted it. The newest det dump on disk is `det-20261210T021713Z-shard1-4-new.sql.gz`.
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,小额融资,岛链,布朗士,布朗运动,干劲,张成泽,强劲,恶梦,爱丁堡,我人,我行我素,抽中,抽动症,抽斗,抽检,抽税,抽纸,抽烟,抽调,抽象思维,抽离,抽验,拉格朗日,拔根

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655). It is blocked on backfill-breakdown-senses by the known all-unclustered stall: the script skips it without building a prompt.
- Final planner re-run: 1 prompt / 1 script (breakdown-senses, 扣扣 only), which counts as converged (stall residue only).
- **扣扣 still recurs** in every shard-3 `--new` batch.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 |
| discoverable_without_level (corpus) | 0 |
| sense-orphan drift (planner) | none reported |
| corpus discoverable (zh, moving subset) | 48211 |
| weekly_all at end | 82% (resets 2026-12-14T01:00Z) |

## Review flags
- **Earlier pipeline steps:**
  - 我行我素: the cluster pos was set to verb.
  - Long definitions: 抽烟's over-cap draft was retried, and the register-note drafts for 抽斗 and 我人 were retried.
- **Example sentences:**
  - 拔根 #0 and #2 were rejected and repaired.
  - Opus also produced the variant 「要解决这个问题，就得拔根。」.
  - Seg-audit splits: 都会, 个人 (十个人), 完了, 得了 (得了抽动症), 罪人 (得罪人), 会长 (又会长出来).
- **Classifiers:** 岛链 [条], 恶梦 [场,个], 抽斗 [个], 抽纸 [张,包,盒], 抽检 [次]. 19 have none.
- **Breakdown-senses closest picks (with reviewNotes):**
  - Transliterations: 布朗士, 布朗运动, 爱丁堡, 拉格朗日.
  - Names: 张成泽.
  - Readings: 中 (抽中, zhòng), 斗 (抽斗, dǒu), 维 (思维), 素 (我行我素).
- **Breakdown elaboration:**
  - Sound notes: 布朗士, 布朗运动 (part), 爱丁堡, 拉格朗日.
  - Image notes: 我行我素, 抽中, 抽动症, 抽斗, 抽税, 抽纸, 抽烟, 抽调, 抽象思维 (the “abstract” calque).
  - Rejected as restating the definition, repaired to null: 抽检, 抽验, 抽离.
  - Null: the other 8.
- **Char-gloss issues seen in the breakdowns:**
  - 抽 has no cluster sense.
  - 斗 is glossed "to fit together" in 抽斗.
  - 中 is glossed "in" in 抽中.
- **Superposition:** 抽 was split as [扌][冂][土].
