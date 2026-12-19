# Oracle run 20261207T013214Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all | Rounds | Park |
|---|---|---|---|
| 2026-12-07 01:32Z → ~02:05Z | ~0–1% (the weekly window reset at 2026-12-07 01:00Z; next reset 2026-12-14 01:00Z) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261207T013214Z-shard2-new.sql.gz`. A later shard's backup may prune it (KEEP=1 is shared across shards).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
一则 (422, L5); 不透气 (2898, L5); 中乐透 (3566, L6); 人父 (5846, L6); 人蛇集团 (5898, L6); 保姆 (8110, L4); 做掉 (9170, L6); 元数据 (10318, L6); 出尖 (13090, L6); 则个 (14262, L6); 原则性 (17790, L5); 古地磁 (18762, L6); 双床房 (115018, L4); 灵床 (116406, L6); 静坐 (116670, L5); 静态 (116686, L5); 静止 (116690, L5); 静脉 (116694, L5); 静脉注射 (116698, L6); 静音 (116702, L4); 显扬 (118194, L6); 飞扬 (118506, L5); 香液 (119266, L6); 高城深池 (120530, L6); 盐池县 (122218, L6)

Corpus after the round: 41,415 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None. 做掉 ("to kill") and 人蛇集团 (people smuggling) got neutral wording.

## Per script
- **Through long definitions:** every step converged, through clusters and long definitions.
  - CLUSTER REVIEW flags: 人父, 保姆, 则个, 显扬, 飞扬, 静态, 做掉.
  - SHORT GLOSS REVIEW: 灵床 → "deceased's bed"; 盐池县.
  - No SENSE RENAMED or SENSE SPLIT lines were printed.
- **example-sentences:** 25/25 rows.
  - The validator rejected 显扬 sentence 1; it was retried and then accepted.
  - The seg-audit split bad merges: 有钱, 个人, 种树, 家的, 得了, 要有, 书写.
  - The 出尖 sentence is of doubtful naturalness, because the word is rare and dated.
- **classifier:** 4 words got one.
  - 保姆 个/位
  - 双床房 间
  - 灵床 张
  - 静脉 条
- **breakdown-senses:** 23 rows updated. Review notes were left where no candidate sense fit well:
  - 中 in 中乐透: "to hit" is not a candidate.
  - 乐 in 中乐透: the sound-loan 乐透 has no fitting sense.
  - 则 in 一则 / 则个.
  - 据 in 元数据.
  - 原 in 原则性.
  - 地 in 古地磁: "earth (planet)" is missing.
  - 注 in 静脉注射: "to pour / inject" is missing.

  The 中, 注 and 地 gaps are cluster-label gaps on those single characters.
- **breakdown-elaboration:**
  - Notes (10):
    - Sound: 中乐透.
    - Image: 人蛇集团, 保姆, 做掉, 元数据, 出尖, 灵床, 静脉, 显扬, 盐池县.
  - 高城深池 was rejected as restates_definition, and the repair answered null.
  - All others are null.
- **superposition-groups:** 0 prompts across 50 characters, all already current. Apply ran anyway, and 25/25 rows were complete.

## Data notes
- 宁夏 is not a det headword. It came up while glossing 盐池县.
- 透 is stored with the malformed pinyin "toù" in 不透气 and 中乐透. This is a pre-existing source-data issue and was left alone.

## Verification (§5)
- All 25 batch rows have non-null POS, long definition, example sentences, frequencyScore, breakdown and difficulty. No noun lacks a classifier.
- No validated field was overwritten: the approve/flag query found 0 rows.
- Discoverable without a level in 1–6: 0.
- Corpus breakdown-sense orphans: 34, flat against the start of the round, so this round created no drift. The refresh worker owns the `--reconcile`.
- sentenceSenseOrphan: 1 row corpus-wide, unchanged.
