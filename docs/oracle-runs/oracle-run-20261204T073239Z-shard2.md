# Oracle run 20261204T073239Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so `--discoverable` was not run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T073239Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 大将军, 如题, 将, 将令, 将会, 将死, 将计就计, 专题地图, 对待, 小题大做, 工具条, 巴勒莫, 常见问题, 干将, 待会, 待产, 待要, 爱才, 应急待命, 才子, 才德, 才气, 才能, 才华盖世, 才识
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 36,113 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 27% at the end (also 27% at preflight); no five_hour window reported |

## Promoted (id · level)
大将军 27742 L6 · 如题 30070 L6 · 将 33678 L4 · 将令 33682 L6 · 将会 33698 L4 · 将死 33702 L6 · 将计就计 33706 L6 · 专题地图 33802 L6 · 对待 33942 L5 · 小题大做 34578 L6 · 工具条 36142 L5 · 巴勒莫 36518 L6 · 常见问题 37250 L4 · 干将 37774 L6 · 待会 39634 L4 · 待产 39638 L6 · 待要 39642 L6 · 爱才 42442 L6 · 应急待命 43062 L6 · 才子 44166 L6 · 才德 44170 L6 · 才气 44174 L6 · 才能 44178 L5 · 才华盖世 44182 L6 · 才识 44186 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown (24), process-definitions (18), POS, word-forms, hsk, frequency-score | done |
| cluster-definitions | 25/25. 将 has 8 clusters scored [4,3,2,3,3,1,1,1]. 将死 has 2 clusters scored [3,2] |
| long-definitions | 25/25 |
| longdef-citations | 0 prompts ("Nothing to translate: 25"); stamped |
| example-sentences | 25/25. Segmentation-audit splits: 就要, 成了, 有的, 才能 (inside 爱才's sentence), 要不 |
| classifier | 大将军 [位, 名, 个], 将令 [道, 条], 专题地图 [张, 幅], 工具条 [个, 条], 常见问题 [个], 干将 [员, 名, 位], 才子 [位, 个, 名]; all others `[]` |
| breakdown-senses | 24/24 updated |
| breakdown-elaboration | 10 notes and 14 null. 巴勒莫 is a sound note (Palermo). The 工具条 and 待会 drafts were rejected (they only restate the definition) and repaired to no note |
| superposition-groups | 0 prompts (all 42 characters already current); applied, 24/24 rows complete |

## Flags for human review
- **CLUSTER REVIEW:**
  - 将 (33678): the jiāng and qiāng heteronym readings were merged into one row's clusters.
  - 待会 (39634): the reading is the toneless `dai1 hui`, but cedict has hui5.
- **BREAKDOWN SENSE REVIEW:**
  - 子 in 才子 was tagged "noun suffix"; in this word it is the classical "man / master" sense.
  - 气 in 才气 was tagged "vital energy (qi)" (closest to "spirit / flair").
  - 能 in 才能 was tagged "can / to be able to"; in this word it is the noun "ability".
  - 巴勒莫 is a transliteration, so its per-character senses are nominal.
  - 题 in 如题 and in 小题大做, and 死 in 将死, each carry their own review note.
- **TAGGER GAPS:**
  - 将 has no candidate senses as a sentence target, because it is the batch word itself.
  - 才 has no clusters of its own, so its segments were tagged without a sense.
