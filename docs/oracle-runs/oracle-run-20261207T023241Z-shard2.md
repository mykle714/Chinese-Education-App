# Oracle run 20261207T023241Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all | Rounds | Park |
|---|---|---|---|
| 2026-12-07 02:32Z → ~03:40Z | ~2% (next reset 2026-12-14 01:00Z) | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261207T023241Z-shard2-new.sql.gz`. A later shard's backup may prune it (KEEP=1 is shared across shards).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
古根海姆 (18806, L6); 可磁化体 (19146, L6); 同一挂 (19902, L6); 同母异父 (19998, L6); 哈莱姆 (21558, L6); 国父 (24246, L5); 地球磁场 (24962, L6); 地头蛇 (25058, L6); 壁挂 (26554, L6); 外挂 (26974, L5); 大学预科 (27714, L6); 套磁 (29450, L6); 子承父业 (31034, L6); 字据 (31158, L6); 守则 (31630, L5); 实则 (33142, L6); 实据 (33170, L6); 尖 (34686, L4); 尖嘴鱼 (34694, L6); 尖尖 (34698, L5); 尖新 (34706, L6); 尖石 (34710, L6); 尖管面 (34714, L6); 尖顶 (34726, L6); 尾大不掉 (34926, L6)

Corpus after the round: 41,490 discoverable out of 114,701 zh rows. This is a moving subset, because other shards promote in parallel.

## Content-policy drops
None.

## Per script
- **Through long definitions:** every step converged.
  - The 尾大不掉 long definition was over 200 characters and was trimmed.
  - The reviewer rejected the 实则 and 同一挂 long definitions. Retries were written, and the adjudicator picked opus.
  - frequency-score prompts carry `system: null`, so the helpers must handle a null system.
  - CLUSTER REVIEW flags:
    - 外挂: the split between "plug-in" and "cheat".
    - 尖.
    - 尖新: the cryptic cedict gloss "new and pointed".
  - SHORT GLOSS REVIEW: 尖石 → "Jianshi Township".
  - No SENSE RENAMED or SENSE SPLIT lines were printed.
- **example-sentences:** 25/25 rows.
  - The seg-audit split bad merges: 的姐, 得很, 在台, 上去, 不觉, 意大利面.
  - **Candidate gap:** 签 in 我们签了字据 has no verb sense ("to sign"). It was forced to the nearest candidate, "a label; a tag". This is a cluster-label gap on 签.
- **classifier:** 11 words got one.
  - 可磁化体 种
  - 国父 位
  - 地头蛇 条/个
  - 壁挂 幅/件
  - 外挂 个/款
  - 字据 张/份
  - 守则 条/份
  - 实据 条/份
  - 尖嘴鱼 条
  - 尖管面 根
  - 尖顶 个/座

  The script exported all 25 rows, although the planner counted 17.
- **breakdown-senses:** 23 rows updated. Forced nearest picks, each with a review note:
  - 挂 in 同一挂: classifier for sets.
  - 据 in 字据 / 实据: "according to"; the in-word sense is "evidence".
  - 头 in 地头蛇: "side"; the in-word sense is "locality".
  - 尖 in 尖新: "keen (of senses)".
  - 尖石: a place name.
- **breakdown-elaboration:** 24 prompts.
  - Notes (10):
    - Sound: 古根海姆, 哈莱姆.
    - Image: 同一挂, 地头蛇, 外挂, 字据, 尖嘴鱼, 尖石, 尖管面.
    - Origin: 尾大不掉 (Zuo Zhuan).
  - All 10 were accepted by the self-validator. All others are null.
  - The 尖石 note says the township is named for a tall pointed rock in its river. This is a commonly cited origin, but it is worth a human check.
- **superposition-groups:** 0 prompts across 48 characters, all already current. Apply ran, and 24/24 rows were complete.

## Verification (§5)
- All 25 batch rows are discoverable and have non-null POS, long definition, example sentences, frequencyScore, breakdown and difficulty.
- `discoverable_without_level` = 0.
- No validated field was overwritten: the approve/flag query found 0 rows.
- Corpus breakdown orphans = 0. The prior round had 34, so the refresh worker's reconcile has cleared them.

## Disclosure
Oracle mode: the same model authored and self-reviewed every answer.
