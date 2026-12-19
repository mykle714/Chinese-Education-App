# Oracle run 20261203T193238Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T193238Z-shard2-4.sql.gz`. A later shard's backup has since rotated it out (KEEP=1).
- **Batch (25):** 险症, 险象环生, 风险, 高风险区, 龙卷, 七七事变, 七事, 七手八脚, 七政四余, 七星关区, 七武士, 七美, 七边形, 三七开, 三八大盖, 三教九流, 主犯, 九台区, 九如, 九官鸟, 九巴, 九月, 九死一生, 九流, 九号球
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts, checked before and after promotion |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (POS, long-def, sentences, frequencyScore, clusters, difficulty) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Cross-row drift (planner) | none reported |
| Usage at end | weekly_all 14% (resets 2026-12-07); five_hour window not open |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech | 25/25 |
| word-forms, hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25. Multi-cluster: 九月 (September / ninth lunar month), 三教九流 (all walks of life / three religions, nine schools). 龙卷 keeps waterspout inside the tornado cluster |
| long-definitions + citations | 25/25. Retries on 七七事变 (length) and 七事. Citations had 0 prompts and was applied to stamp |
| example-sentences | 25/25, 75 sentences audited. 7 segment exceptions stored. The audit flagged 三七, 家的, 真是, 他人, 学人, 中的 and 好过 |
| classifier | 25. Ten have a classifier: 七星关区 个, 七武士 部, 七边形 个, 三八大盖 支/杆, 主犯 名/个, 九台区 个, 九官鸟 只, 险症 种, 高风险区 个, 龙卷 个. The other 15 have none |
| breakdown-senses | 25/25, no character omitted |
| breakdown-elaboration | 12 notes, 13 null; the validator accepted all 12. Image: 七七事变, 七手八脚, 三七开, 九巴, 九死一生, 九流, 险象环生, 龙卷. Origin: 七政四余, 七美, 三八大盖, 三教九流 |
| superposition-groups | 0 to author (all 45 characters current); applied to stamp, 25/25 |

## Flags for human review
- **BREAKDOWN SENSE REVIEW:** closest-fit picks for these characters:
  - 事 in 七事
  - 余 in 七政四余
  - 关 in 七星关区
  - 士 in 七武士
  - 美 in 七美
  - 开 in 三七开 (no "split in a ratio" sense)
  - 流 in 三教九流 and 九流
  - 台 in 九台区
  - 如 in 九如
  - 官 in 九官鸟
  - 生 in 九死一生 and 险象环生
  - 风 in 风险 and 高风险区
- **Example-sentence sense gaps:**
  - 一家 in 开了一家饭馆 has no "one (establishment)" sense; it was tagged "a school or group".
  - Place-name splits cannot be fixed by the audit: 贵/阳, 长/春, 双/心/石/沪 and 交/道 (打交道).
- **SENSE RENAMED / SENSE SPLIT lines:** none seen.
