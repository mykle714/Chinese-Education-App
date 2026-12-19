# Oracle run 20261203T011713Z — shard 0/2 (REFRESH worker, zh only)

- **Scope:** the `--discoverable` refresh plan reported nothing pending, so this round ran a `--new` batch (`--shard=0/2`) of 25 zh words.
- **Batch:** 遗民, 遗照, 遗留, 遗精, 遗老, 遗言, 遗风, 金正恩, 金瓜石, 阿尔泰山, 雪景, 雷恩, 灵恩, 青瓜, 面瓜, 风景, 马恩岛, 高楼, 一鼓作气, 三联书店, 五金店, 交通警察, 人心难测, 人财两得, 人财两空
- **Backup:** `server/backups/det-20261203T011713Z-shard0-r0117.sql.gz`. It was taken at round start and has since been pruned by `backup-det.sh` retention (KEEP=1) when shard-1 took its own dump (`det-20261203T014719Z-…-shard1-new.sql.gz`). That dump is newer than this round's writes.
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts (§6c case 1).
- **Promoted:** 25 of 25. zh discoverable is now 33574.
- **Verification:**
  - Validated fields moved: 0
  - `discoverable_without_level`: 0
  - Missing enrichment columns: 0
  - Breakdown orphaned senses: 0
- **Usage at end:** session 37%, weekly 78%.

## Review flags
- ⚠ **CLUSTER REVIEW 阿尔泰山:** the primary reading is "a er3 tai4 shan1", with no tone on 阿.
- **SENSE RENAMED 风景:** "scenery / landscape" was renamed to "scenery" and carried forward (178 sentence tags in 173 rows, 1 long-def key). There were no SENSE SPLIT lines.
- **风景 was version-stale, not new work.** It was already in the batch with frequency-score v2 and example-sentences v6. Both were re-run with `--stale`: the frequency score is 4, and the 3 sentences were regenerated.
- **Multi-cluster words:**
  - 遗民: loyalists of a fallen dynasty; survivors of an ethnic group
  - 遗老: loyalist of a former dynasty; old fogy
  - 遗言: last words; wisdom of past sages
  - 面瓜: pumpkin; oaf
- **Long definitions:** the reviewer rejected the 风景 long-def. It was revised, and the adjudicator picked opus.
- **Example sentences:** the reviewer rejected 遗老 sentence 3 because "老遗老" is redundant. It was repaired as 我爷爷是个【遗老】，总说现在的年轻人不懂规矩。
- **Segment-audit exceptions:** 我去, 真是 ×2, 北边, 完了.
- **Classifier:** 11 rows got a classifier and 13 got none (高楼 座/栋/幢, 遗照 张/幅, 青瓜 根/条, …).
- **Breakdown-senses reviewNotes:** these were transliterations where no gloss applies: 金正恩 (正/恩), 阿尔泰山 (尔/泰), 雷恩, 马恩岛. 金瓜石's 瓜 was read literally.
- **Breakdown elaboration:**
  - 12 notes (3 sound, 2 origin, 7 image) and 13 NULL. All 12 were accepted.
  - 一鼓作气 cites the Zuo Zhuan drumroll story.
  - 三联书店 cites the 1948 merger of three publishers.
- **Content policy:** 遗精 is clinical and was authored normally. There were no drops.
