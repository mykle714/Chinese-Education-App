# Oracle run 20261203T183232Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T183234Z-shard2-4.sql.gz`. A later shard's backup rotated it out (KEEP=1).
- **Batch (25):** 卷入, 春卷, 检, 检字法, 检察官, 检查站, 检波, 检索, 检证, 正宗, 历险, 海伦市, 乌伦古湖, 经卷, 考试卷, 圣塔伦, 胶卷, 自检, 自然卷, 质检局, 走险, 路德宗, 阳宗, 险, 险情
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts (checked before and after promotion) |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (every row has POS, long-def, sentences, frequencyScore, breakdown, difficulty) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 13% (resets 2026-12-07); five_hour window not open |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech | done |
| word-forms, hsk-level, frequency-score | 25/25. 检's frequency was ratcheted to 5 |
| cluster-definitions | 25/25 |
| long-definitions + citations | 25/25. The reviewer rejected two drafts: 检索 (noun, "The act or process of" framing) and 阳宗 ("seen as"). Both were rewritten, and the adjudicator chose the rewrite. Citations had nothing to translate and was applied to stamp |
| example-sentences | 25/25. The reviewer rejected sentences for 检 (说话一向不检), 自检 (自检一下自己), 阳宗 (two sentences), 险 #2 (it used the compound 冒险) and 走险. Every rewrite was accepted, e.g. 好【险】！差一点就撞上了 and 不到万不得已，谁也不愿意【走险】 |
| classifier | 25. Nine words have a classifier: 春卷 个/条, 检字法 种, 检察官 位/名/个, 检查站 个/座, 经卷 卷/部, 考试卷 张/份, 胶卷 卷/个, 质检局 个/家, 险情 处/个. The other 16 have none |
| breakdown-senses | 23/23, no character omitted |
| breakdown-elaboration | 12 notes, 11 null. Image notes: 卷入, 春卷, 检波, 经卷, 考试卷, 胶卷, 自然卷. Origin note: 正宗. Sound notes: 海伦市, 乌伦古湖, 圣塔伦, 路德宗. The validator rejected 考试卷's imperial-exam-scrolls note as folk etymology; the repaired note ("Exam roll": a test paper was once kept on a scroll) was accepted |
| superposition-groups | 0 to author (all 38 characters current); applied to stamp, 23/23 |

## Flags for human review
- **CLUSTER REVIEW:** 圣塔伦, 自检.
- **BREAKDOWN SENSE REVIEW:**
  - 检波, 正宗, 海伦市, 乌伦古湖, 圣塔伦, 胶卷, 自检, 自然卷, 走险 and 路德宗 carry review notes (transliteration syllables and closest-fit picks).
  - 宗 in 阳宗 was tagged clan/ancestor as a guess.
- **Segmentation audit** flagged these mis-glued tokens:
  - 本字
  - 人们
  - 都会 (twice)
  - 机会 (司机会)
  - 多年 (一千多年)
  - 只要 (只要一个小时)
  - 才能 (twice)
  - 除了 (解除了)
- The single-character splits of 新疆, 哈尔滨 and 四川 cannot be fixed by the audit.
- **SENSE RENAMED / SENSE SPLIT lines:** none seen.
