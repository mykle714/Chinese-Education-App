# Oracle run 20261203T031718Z — shard 0/2 (REFRESH worker, zh only)

- **Scope:** the `--discoverable` refresh plan reported nothing pending, so this round ran a `--new` batch (`--shard=0/2`) of 25 zh words.
- **Batch:** 内测, 公共财产, 公司理财, 公测, 分封, 劳民伤财, 半封建, 受封, 周口店, 和气生财, 品丽珠, 商店, 善财, 圆珠, 圆鼓鼓, 夜店, 大张旗鼓, 大饭店, 大鼓, 天珠, 女店员, 字字珠玉, 定音鼓, 密封胶, 察
- **Backup:** `server/backups/det-20261203T031718Z-shard0-refresh.sql.gz`. `backup-det.sh` retention (KEEP=1) has since pruned it from `server/backups/` (shard-1's 034713Z dump replaced it). A copy survives at `/tmp/det-20261203T031718Z-shard0-refresh.sql.gz`.
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts (§6c case 1).
- **Promoted:** 25 of 25 (25 considered, 0 not ready). zh discoverable is now 33673. That count includes shard-1's concurrent promotions.
- **Verification:**
  - Validated fields moved: 0
  - `discoverable_without_level`: 0
  - Missing enrichment columns: only 察's `breakdown`, which is expected because it is a single character.
  - Breakdown orphaned senses: 0
- **Usage at end:** session 76%, weekly 81%.

## Review flags
- ⚠ **CLUSTER REVIEW:** 分封, 受封 and 察 were all flagged.
- **Sense carry-forward:** 察 printed `SENSE RENAMED` and its labels were carried forward. Drift stays at 0, and there were no `⚠ SENSE SPLIT` lines.
- ⚠ **SHORT GLOSS REVIEW:**
  - 受封: "to be honored"
  - 察: "Chahar Province"
  - Short glosses were also flagged earlier in the round for 大张旗鼓, 女店员 and 字字珠玉.
- **Dubious sense:** 善财 "to cherish wealth" is a doubtful CC-CEDICT sense. Its example sentence uses that sense, so the row is worth a human look.
- **Existing defect, not caused by this round:** some `pronunciation` values put the tone mark on the wrong vowel (受封 is stored as "shoù"). The corpus has 2361 such rows, 364 of them discoverable. This needs its own repair, not an oracle round.
- **Example sentences:**
  - The 察 "clearly evident" retry sentence quotes a classical text (《中庸》), and 察 is tagged there as an adjective.
  - The 察 province sentence is 民国时期，察、绥两省都在今天的内蒙古一带。
- **Segmenter quirks:**
  - Words split wrongly: 西藏 → 西/藏, 山东 → 山/东, 内蒙古 → 内/蒙古.
  - 一个人 → 一/个人.
  - I tried flagging 个人 in a segment audit, but the re-segment produced 两/个人才 → 人才 ("talent"), which is worse. I reverted that answer to `[]`, so the sentence keeps 两/个人/才 and 个人 is tagged "individual / personal".
- **Classifier:** 10 rows got a classifier and 15 got none.

  | Word | Classifier |
  |---|---|
  | 品丽珠 | 种 |
  | 商店 | 家 / 个 |
  | 圆珠 | 颗 / 粒 |
  | 夜店 | 家 |
  | 大饭店 | 家 / 座 |
  | 大鼓 | 面 / 个 |
  | 天珠 | 颗 |
  | 女店员 | 位 / 个 / 名 |
  | 定音鼓 | 面 / 个 |
  | 密封胶 | 支 / 管 |

- **Breakdown-senses reviewNotes** (24 rows updated):

  | Word | Character | Note |
  |---|---|---|
  | 公司理财 | 司 | no exact candidate sense |
  | 劳民伤财 | 劳 | no exact candidate sense |
  | 周口店 | 周 | tagged as the surname |
  | 周口店 | 口 | tagged as "mouth" (place name) |
  | 和气生财 | 气 | no exact candidate sense |
  | 和气生财 | 生 | no exact candidate sense |
  | 品丽珠 | 品 | transliteration |
  | 善财 | 善 | no exact candidate sense |

- **Breakdown elaboration:**
  - 11 image notes were accepted: 分封, 劳民伤财, 半封建, 受封, 和气生财, 圆鼓鼓, 夜店, 大张旗鼓, 天珠, 字字珠玉, 定音鼓.
  - The validator rejected 5 notes, and each retry was answered with a NULL note:

    | Words | Rule broken |
    |---|---|
    | 内测, 公测, 密封胶 | `restates_definition` |
    | 品丽珠, 大饭店 | `folk_etymology` |

  - 8 rows got a NULL note from the start: 公共财产, 公司理财, 周口店, 商店, 善财, 圆珠, 大鼓, 女店员.
- **Superposition:** 0 prompts.
- **Content policy:** there were no drops.
