# Oracle run 20261202T194711Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. The worker was role NEW, so the discoverable scope was skipped.
- **Backup:** `server/backups/det-20261202T194713Z-20261202T194711Z-shard1-new.sql.gz`
- **Usage:** session 29% → 37%, weekly 71% → 71%.
- **Batch (23):** 偏极, 偏极镜, 偏科, 偏置, 偏航, 偏西, 偏见, 偏护, 偏转角, 偏远, 偏重, 偏门, 偏关县, 偏高, 冰封, 冰店, 分封制, 分店, 加封, 包封, 原封不动, 四川柳莺, 圆珠笔
- **§3c drops:** none.
- **Result:** 23 of 23 promoted (dry run and apply). The planner convergence check returned 0 prompts across 0 scripts.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Validations touched | 0 |
  | Discoverable rows without a level | 0 |
  | Orphan breakdown senses (corpus-wide) | 0 |
  | Promoted rows missing a required column | 0 |

## Review flags
- **CLUSTER REVIEW:**
  - 偏置, 偏航, 偏护: the cedict source misspells "croney" in 偏护.
  - 分店: "annex" is a loose fit.
- **SHORT GLOSS REVIEW:** 偏门 ("shady dealings").
- **Example sentences:** the validator rejected 偏科#0, 偏航#1 and 偏高#2. All 3 were repaired and the repairs were accepted.
- **Segmentation exceptions stored:**
  - 面的
  - 了事
  - 好听
  - 学会 (in 考大学会吃亏)
- **Tagger correction:** 圆珠笔's 没 tag was corrected by an appended answer line (last answer wins).
- **Breakdown-elaboration:**
  - 3 drafts were rejected and repaired to no note: 偏极 and 偏极镜 (an invented pole simile), and 偏远 (it restated the definition).
  - 12 notes were accepted; 8 words have no note by design.
- **Breakdown glosses:**
  - 封 shows the gloss "to confer" in the sealing words (冰封, 加封, 包封, 原封不动). The notes use "seal" silently.
  - 封 has no sense-tag candidates, so it is worth checking that character's clusters.
- **Classifier:** 10 of 23 words got a measure word.
- **Superposition:** 封 and 柳 were grouped.
