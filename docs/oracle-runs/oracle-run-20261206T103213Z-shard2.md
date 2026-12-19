# Oracle run 20261206T103213Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 10:32Z → ~11:20Z | 79.5% → 80.2% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T103220Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
炮击 (68702, L6); 炮台 (78730, L6); 票决 (79958, L6); 积久 (81098, L6); 第一炮 (82178, L6); 简 (82838, L5); 简便 (82842, L5); 简化字 (82846, L5); 简单地说 (82850, L4); 简易 (82862, L5); 简省 (82874, L6); 简章 (82878, L6); 简而言之 (82886, L5); 简体 (82902, L4); 精简 (83402, L6); 糖衣炮弹 (83506, L6); 经久不息 (85134, L6); 自残 (90942, L6); 致残 (91258, L6); 号炮 (95982, L6); 表决 (97502, L5); 解决办法 (99214, L4); 轻车简从 (105218, L6); 过审 (107514, L6); 远未解决 (107926, L6)

Corpus after the round: 40,965 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None. 自残 and 致残 (self-harm, disability) are clinical vocabulary and were kept.

## Per script
- **Planned at the start:** 342 prompts across 14 scripts. Drift probes were 0.
- **Through citations:** these steps converged — definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations. Citations had 0 prompts; apply ran anyway.
- **Clusters:**
  - CLUSTER REVIEW flags: 炮台, 简省, 简章, 号炮, 简 (2 notes).
  - **SENSE RENAMED (简):** "simple; uncomplicated" → simple, "a letter" → letter, "to choose; to select" → to choose, "(old) bamboo strips used for writing" → bamboo writing strips.
    - All carried forward: sentence tags 9 in 9 rows, breakdown 26 rows.
    - Post-round breakdown orphans: 0.
- **Long definitions:** 6 rejected by the validator. Each was retried, and Opus won all 6 adjudications. Three of the rejections were drafts over 200 characters.
- **Frequency score:**
  - 简 is stored at 5 with cluster scores [5,1,1,1].
  - The authored word-level score for the "simple" sense was 3. `reconcileFrequencyScore` raised it to the cluster maximum (frequencyScore == MAX(cluster scores) invariant).
  - It was left as-is, not hand-fixed.
- **example-sentences:** 25/25 rows.
  - The validator rejected one 简 sentence, 这个方法很简，一看就会 (unnatural_phrasing). It was repaired to 这份说明写得太【简】了，我看不懂。 (sense simple).
  - Two "to choose" sentences were added for 简 (皇帝亲自简了…, 朝廷从各地简了…).
  - The segmentation audit reported these bad merges: 成了 (造成了), 得很 (×2: 打得很响, 写得很简省), 呼声 (欢呼声).
- **classifier:** 25 rows; 6 got one. 炮台 座; 简化字 个; 简章 份/本; 糖衣炮弹 颗/发; 号炮 声/门; 解决办法 个/种.
- **breakdown-senses:** 24 authored.
  - Low-confidence picks went to reviewNotes: 炮台 台, 简单地说 单, 简而言之 简/而/之, 精简 精, 糖衣炮弹 衣, 号炮 号.
  - 炮击 / 票决 / 积久 / 表决 / 致残 listed only the characters that have clusters (击 and 决 have none).
- **breakdown-elaboration:** 24 rows.
  - Notes (8): 炮台, 第一炮 (after repair), 简而言之, 精简, 糖衣炮弹, 号炮, 表决, 轻车简从.
  - Self-review rejections:
    - 票决, 简章, 经久不息 (restates_definition) → null.
    - 过审 ("Cross examination" pun) → null.
    - 第一炮 ("Number one" → "First cannon") → accepted.
- **superposition-groups:** 0 prompts; apply ran with 45/45 characters already current and 24/24 rows complete.

## Verification (§5)
- Discoverable without a level in 1–6: 0.
- No `validations` rows exist for any batch word, so nothing approved or flagged could have been overwritten.
- Breakdown sense orphans corpus-wide: 0.

## Open gaps
- 决 and 击 have no `definitionClusters`, so their breakdown entries carry no sense pointer.
- 简 has a 5 vs 3 frequencyScore tension. The "simple" sense is common only in compounds; standalone 简 is rarer. This is worth a human look.
