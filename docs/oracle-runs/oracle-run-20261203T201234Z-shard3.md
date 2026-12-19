# Oracle run 20261203T201234Z, shard 3/4 (zh, NEW)

| | |
|---|---|
| Scope | `--new --shard=3/4`, zh only (the refresh scope belongs to another worker) |
| Started | 2026-12-03T19:47:13Z |
| Backup | `server/backups/det-20261203T194713Z-shard3-new.sql.gz`. ⚠ **Gone**: shard 0's 20:02Z dump rotated it out (shared `DET_BACKUP_KEEP=1`; 8th round in a row) |
| Usage at end | weekly_all 14% (resets 2026-12-07T01:00Z); five_hour no window |
| Result | 25/25 promoted. The planner re-run over the batch reports **0 prompts across 0 scripts** |

## Batch
竹园, 细胞器, 细胞核, 细胞质, 经济发展, 绿园区, 花冠, 花展, 盖上, 盖儿, 盖层, 盖然性, 盖特纳, 盖县, 盖菜, 盖饭, 血吸虫病, 血细胞, 要犯, 解吸, 说七说八, 贝九, 送上太空, 送人, 送命

## Steps
| Script | Result |
|---|---|
| numbered-pinyin, parts-of-speech, word-forms, hsk-level, frequency-score | 25 updated each |
| dictionary-breakdown | 0 prompts |
| process-definitions-array | converged |
| cluster-definitions | 25 updated. The 送人 tie ranker put "to give away" first |
| long-definitions | 25 accepted on the first pass. 血吸虫病 was trimmed under the cap before submission |
| longdef-citations | 0 prompts. Apply was run anyway |
| example-sentences | 25 updated, 3 sentences each. Audit splits: 上演, 要看, 成了, 都会, 得到 (in 找得到) |
| breakdown-senses | 24 updated, plus 1 with nothing to tag |
| breakdown-elaboration | 11 notes and 14 null. The validator rejected 盖然性 (sense_correction); the repair was accepted |
| superposition-groups | 0 prompts (all 43 chars current). Apply: 25/25 complete |
| classifier | Became applicable after POS. 25 written: 7 have a classifier, 18 do not |

## Verification (§5)
- No validator-reviewed fields were touched since the run started: **0**
- `discoverable_without_level`: **0**
- Rows with orphaned breakdown senses: **0**
- Batch rows missing required enrichment: **0**

## Review notes
- ⚠ CLUSTER REVIEW 盖县 (id=94631): Gai County was reorganized as Gaizhou city (盖州市) in 1992, so the name is historical.
- Breakdown-senses picks a best guess for transliteration characters: 盖特纳's 特 and 纳, and 贝九's 贝. Each has a reviewNote saying no candidate fits semantically.
- 送命's 送 was mapped to "to give (as a present)", the closest of the candidates.
- 说七说八's cedict definition "after all" is odd for an idiom that means roughly "to babble on". It was left as the source gives it.
- There were no content-policy drops.
