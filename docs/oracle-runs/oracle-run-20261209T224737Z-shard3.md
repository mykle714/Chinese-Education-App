# Oracle run 20261209T224737Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261209T224737Z-shard3-r2247.sql.gz
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,附加费,附属物,附笔,附着,附议,附体,雅各书,领土完整,香附,鲁子敬,一更,不对劲,不得劲,中魔,乘便,乘胜,乘方,乘法逆,乘积,乘虚,乘车,乘风破浪,干梅子,二更

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655), blocked on backfill-breakdown-senses: all its components are unclustered (a known stall, planner residue 1).
- Final planner re-run: 1 prompt / 1 script (`--words=扣扣`), which counts as converged.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 |
| discoverable_without_level (corpus) | 0 |
| breakdown-sense orphan drift (corpus) | 0 |
| validator guard hits since run start | 0 |
| corpus discoverable (zh, moving subset) | 47921 |
| weekly_all at end | 78.6% (resets 2026-12-14T01:00Z) |

## Review flags
- **CLUSTER REVIEW:** 不对劲 (id 2403): 'not in good condition' could be split from 'wrong / fishy'. 乘车 (id 4175): 'to drive' and 'to motor' are loose glosses for "to ride".
- **SHORT GLOSS REVIEW:** 乘风破浪 (id 4179): "to have high ambitions" should be "have high ambitions".
- **Near-duplicate glosses:** 乘胜 ("follow up a victory" / "to follow up a victory"); 乘积 ("product" / "product (result of multiplication)").
- **Example sentences:** the 不对劲 sentence was rejected for translation_mismatch, then repaired with new English and accepted.
- **Breakdown senses (closest-candidate picks):**
  - 中 in 中魔: zhòng "to be hit by" is not among the candidates.
  - 领 in 领土完整: means "to govern"; it was tagged "to lead".
  - 附 in 附议: means "to go along with".
  - 附 in 香附: a plant name, so the sense is loose.
  - 子 in 鲁子敬: part of a courtesy name.
  - 虚 in 乘虚: means "weakness"; it was tagged "weak (health)".
- **Character glosses (cross-row, not fixed by this round):** 乘 is shown as "(archaic) four" in every 乘 word. 更 is shown as "even more" in 一更/二更 (gēng "night watch"). 劲 is shown as "Taiwan pr. [jing4]". The single-character rows' lead glosses deserve a look.
- **Breakdown elaboration:** 18 notes; 6 null (乘车, 干梅子, 附加费, 鲁子敬; 乘积 and 香附 were rejected by the validator and repaired to null). 鲁子敬's first draft was unusable (an origin note without a quoted translation) and was re-answered as null.
- **Classifiers:** 干梅子 [颗, 袋], 附加费 [笔, 项], 附属物 [个, 件], 附笔 [段, 则], 雅各书 [卷], 香附 [株]. 18 with none.
- **Superposition:** 5 characters authored (乘, 劲, 更, 梅, 魔); 38 already current.
- No slurs or explicit content dropped.
