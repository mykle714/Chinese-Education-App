# Oracle run 20261209T211407Z (shard 3/4, zh, NEW worker)

- **Backup:** server/backups/det-20261209T204724Z-shard3-r2047c.sql.gz
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only). No --discoverable scope (owned by another worker).
- **Batch (25):** 扣扣,完备,完胜,完好如初,完封,完成时,完满,完结,完美无缺,政治避难,敬上,敬告,敬拜,敬烟,敬礼,敬老席,敬茶,敬重,有钱有闲,有关各方,此致敬礼,气定神闲,没完没了,消闲,物各有主

## Result
- Promoted **24/25** (`promote-discoverable.js --apply`).
- Not ready: **扣扣** (id 44655), blocked on backfill-breakdown-senses: all its components are unclustered (a known stall, planner residue 1).
- Final planner re-run: 1 prompt / 1 script (the 扣扣 residue), which counts as converged.

## Verification
| Check | Result |
|---|---|
| batch discoverable / incomplete | 24 / 0 |
| discoverable_without_level (corpus) | 0 |
| breakdown-sense orphan drift (discoverable) | 0 |
| validator guard hits since run start | 0 |
| corpus discoverable (zh, moving subset) | 47728 |
| weekly_all at end | 76.4% (resets 2026-12-14T01:00Z) |

## Review flags
- **CLUSTER REVIEW:** 完结 (adjectival "completed" sense); 有钱有闲 (clusters mix POS).
- **Example sentences:** 敬上 sentence #2 was rewritten and re-audited. In the 有钱有闲 sentence the re-segmenter produced 人才+能 where 人+才能 is correct. It was tagged as a noun with no sense.
- **Example sentences, no-sense segments:** 王, 人才, 下 (rain falling), 张/明 (names).
- **Breakdown senses, closest candidate used:** 完结 → 结 "to settle"; 敬上 → 上 "to go up"; 没完没了 → 了 liǎo "completed-action".
- **Breakdown elaboration:** 完备 rejected by the validator (restates_definition), repaired to null. 11 nulls plus 12 accepted notes.
- **Superposition:** 避 (6 groups). **Classifiers:** 完封/完胜 [场, 次], 敬老席 [个]; 21 with none.
- No slurs or explicit content dropped.
