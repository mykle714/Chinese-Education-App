# Oracle run 20261206T065440Z (shard 1/4, zh, NEW role)

- **Round start:** 2026-12-06T06:17Z. **End:** 06:54Z.
- **Backup:** `server/backups/det-20261206T061718Z-shard1-r0617.sql.gz`. The KEEP=1 limit is shared across shards, so a later shard's backup may prune it.
- **Converged:** the planner re-run over the batch returned 0 prompts across 0 scripts. Classifier only became applicable mid-round, after POS was written.
- **Promoted:** 24 of 24 through `promote-discoverable.js --apply`.
- **Dropped:** 炮友 (id 68697), which is explicit-sexual slang. It was logged to `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`.

## Promoted (id → difficulty)
残 60605→5, 残卷 60609→6, 残存 60617→6, 残败 60625→6, 残本 60629→6, 残杀 60633→6, 残香 60661→6, 民族自决 61337→6, 永久 62001→5, 决胜负 62425→6, 决定论 62429→6, 决断 62433→6, 决而不行 62441→6, 决赛 62445→4, 没有止尽 62685→6, 炮战 68701→6, 炮灰 68705→6, 炮耳 68709→6, 短简 78321→6, 炮火连天 78729→6, 秋审 80441→6, 竹简 81997→6, 简化 82845→5, 简单化 82849→6

## Per-script
| Script | Rows | Notes |
|---|---|---|
| numbered-pinyin … frequency-score, cluster-definitions | 24 | |
| long-definitions | 24 | 1 retry for 残 ("sounds blunt" was borderline register commentary). 简化 was compressed to under 200 characters. |
| longdef-citations | applied | 0-prompt stamp |
| example-sentences | 24 (74 sentences) | 残 sentence 3 was rejected (it contained the compound 残暴) and rewritten. Gap-fill sentences were added for 残 (verb) and 决断 (adjective). Seg-audit flags: 有人, 花都, 完了, 有一点, 下个星期, 长得, 从来不 |
| classifier | 24 | 7 with classifiers: 决赛 [场], 残卷 [卷], 残本 [本,部], 炮战 [场], 炮耳 [个,对], 短简 [封], 竹简 [卷,片,枚] |
| breakdown-senses | 21 (+2 stamped without a prompt) | 3 review notes |
| breakdown-elaboration | 23 | 9 notes, 14 null. Two notes were rejected and repaired to null: 残败 (invented "dead leaves" simile) and 决胜负 (restated the definition). |
| superposition-groups | 23 | all 40 characters were already current |

## §5 verification
- discoverable_without_level = 0
- validator guard (since 06:17Z) = 0 rows
- batch nulls: none. `breakdown` is NULL only on the single-character word 残, where it does not apply.
- orphaned breakdown senses = 0

## Review flags
- **短简 is glossed "brief", but the word means a short letter or note.** Its breakdown note says "Short letter", which conflicts with the dd. The definition needs a fix.
- 决而不行: the gloss was corrected during clustering.
- 决断 used as an adjective ("resolute", 表现得非常决断) is rare, but it was accepted as a gap-fill.
- Breakdown-senses guesses: 残 in 残败 was tagged "to injure / destroy" ("incomplete / remnant" was also plausible). 单 in 简单化 was tagged "single / sole" (简单 is a fused compound). 连 in 炮火连天 was tagged "to connect, link".

## Sample content
- 炮灰, elab: “Cannon ash”: soldiers sent forward to be burned up by enemy guns, used up and forgotten.
- 秋审, elab: “Autumn trial”: imperial reviews of death sentences were held in autumn, the season of decline.

## Usage at end
weekly_all 75.7% (resets 2026-12-07T01:00Z). No resume note written.
