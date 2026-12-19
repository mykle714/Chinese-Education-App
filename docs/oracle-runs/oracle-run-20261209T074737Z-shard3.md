# Oracle run 2026-12-09T07:47:37Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 07:47 → ~08:40 | weekly_all 62% → 62% (weekly_scoped 0%) | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over this batch's word list (`--shard=3/4`) returned **0 prompts across 0 scripts**. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T074737Z-shard3-4-new-r0747.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T074737Z-shard3-4-new-r0747.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 24)

**Promoted (24 of 24):** 盛器 · 盛德 · 盛会 · 盛称 · 盛行率 · 相依 · 移植性 · 种植 · 种植体 · 称谢 · 简拼 · 罪责 · 罗盛教 · 老君 · 圣君 · 能量代谢 · 脱贫 · 自由潜水 · 致谢 · 兴盛 · 华盛顿州 · 西昌市 · 言辞 · 说辞

**Levels:**
- HSK4: 种植
- HSK5: 盛会, 脱贫, 自由潜水, 致谢, 兴盛, 华盛顿州
- HSK6: all other words

**Not promoted:** none.

**Content drops:** none. The batch contained no slurs and no explicit words.

**Corpus:** 46,480 zh rows are now discoverable. This is a moving subset, because the backfill is still running.

## Per script

| Script | Rows updated | Notes |
|---|---|---|
| process-definitions-array, parts-of-speech, word-forms, hsk-level | all applicable | — |
| frequency-score | 24 | 4: 种植, 华盛顿州. 3: 盛会, 脱贫, 自由潜水, 致谢, 兴盛, 西昌市, 言辞, 说辞. 1: 盛德, 称谢, 圣君. 2: all the rest. 0 errors. |
| cluster-definitions | all applicable | 说辞 has 2 clusters (scores 3 and 2). The 罗盛教 reading is flagged; see Review flags. |
| long-definition | 24 | The 老君 draft went over the 200-character cap and was shortened. |
| longdef-citations | 0 | Nothing to cite. |
| example-sentences | 24 | The reviewer rejected the 盛器 sentence; a replacement was written and accepted. Segmentation-audit fixes: 万名, 才能/家长, 成了, 人们. |
| classifier | 24 | 5 have classifiers: 盛器 [个, 件], 盛会 [场, 届], 种植体 [颗, 个], 圣君 [位], 说辞 [套]. The other 19 have none. |
| breakdown-senses | 24 | See Review flags. |
| breakdown-elaboration | 7 notes | 移植性, 种植体, 简拼, 老君, 能量代谢, 华盛顿州 (sound component), 说辞. The reviewer accepted all 7. The other 17 words got no note. |
| superposition-groups | 24/24 | 0 prompts. |

## Review flags

- **罗盛教 reading:** the clusterer flagged 盛 as **chéng** here. This is a personal name, so the reading needs a human check.
- **Transliterations:** the breakdown-senses tags for 罗盛教 and 华盛顿 are phonetic. A reviewer note was attached to each.
- **代谢 (in 能量代谢) and 由 (in 自由潜水):** these got breakdown-senses review notes because no cluster fits the character's role inside the compound.
- **Segmenter quirk (not fixable by the auditor):** the 西昌市 example sentence splits 四川 into 四 + 川. The seg-audit can split segments but cannot merge them, so the split stays. This is the same proper-noun gap seen in earlier rounds (景德镇).

## Verification (§5)

- Discoverable rows without a level 1–6: **0**.
- `validations` rows created since 07:47Z: **0**. The table has `createdAt` but no `updatedAt`.
- Batch rows discoverable: **24 / 24**.
