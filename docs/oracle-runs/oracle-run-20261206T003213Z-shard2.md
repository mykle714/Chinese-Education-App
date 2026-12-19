# Oracle run 20261206T003213Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (the discoverable refresh scope is owned by another worker) |
| Batch (25) | 总领事馆, 羊肠小道, 美术馆, 肠壁, 肠管, 肠镜, 英雄式, 蒙馆, 行礼如仪, 西撒哈拉, 计数率仪, 赤壁市, 赤道仪, 陈可雄, 雄心, 雄才大略, 雄马, 面壁思过, 领馆, 馆藏, 香肠, 体壁, 体育馆, 一号木杆, 上杆 |
| Backup | `server/backups/det-20261206T003216Z-20261206T003213Z-shard2-new.sql.gz` (taken at round start; already pruned by another shard's backup — KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 71% (resets 2026-12-07 01:00 UTC) |

## Steps run
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score
- cluster-definitions (25). Cluster review flags: 羊肠小道 (figurative "tricky task" split off; could merge), 肠镜 (procedure + instrument kept as one cluster), 领馆 (rare "consular official" sense split), 体育馆 (stadium kept with gymnasium), 面壁思过 (punishment sense split).
- Short-gloss review: 面壁思过 → to face the wall (was "to stand in the corner", over length), 赤壁市 → Chibi, 行礼如仪 → to follow protocol, 羊肠小道 → tricky task (figurative cluster).
- long-definitions (25; 1 Opus retry on 肠管, 0 flagged). longdef-citations: 0 prompts, applied to stamp.
- example-sentences (25/25), with 7 segment exceptions stored.
  - 领馆 s1 rejected by the validator; the rewrite (领馆的工作人员来到医院看望受伤的游客, sense "consulate") was accepted. The "consular official" sense is unnatural in sentences, so all three use "consulate".
  - Seg-audit flags: 得很 (×2: 恢复得很好 and one sentence-1 case), 前一天, 在读, 有人, 才能 (才能让上杆更稳定), 加点 (加点香肠).
  - After 加点 was flagged, the re-segmentation produced 面条 / **里加** / 点 (里加 = Riga) in 你要不要在面条里加点香肠. The audit cannot merge or re-split; the segment is tagged as a noun with no sense.
  - Tagger sense-inventory gaps: 有了 offered only "I've got it!" / "to be pregnant" for 有了赤道仪…; 一家 offered no "a (numeral + classifier)" sense (picked "a school or group", which happens to fit 一家蒙馆); 老 has no "old (of things)" sense (老房子 tagged "old (of people)").
- breakdown-senses (25). Weak or fallback fits:
  - Transliterations / names, placeholder senses: 西撒哈拉 (撒/哈/拉), 陈可雄 (可/雄).
  - 面壁思过: 过 needs "fault"; none offered ("to cross / pass over" chosen).
  - 总领事馆 / 领馆: 领 and 事 are parts of 领事 "consul"; literal senses chosen. 赤道仪: 赤/道 literal.
- breakdown-elaboration (25): 13 notes, 12 null.
  - Sound: 西撒哈拉. Origin: 赤壁市 (named for the Red Cliffs battle).
  - Image: 一号木杆, 上杆, 总领事馆, 羊肠小道, 美术馆, 蒙馆, 行礼如仪, 雄心, 面壁思过, 香肠, 体育馆.
  - 赤道仪 rejected (wrong_literal_translation: the quote merged 赤道 into "Equator"); repaired to no note.
- classifier (25; unblocked by POS on the planner re-run): 12 with a classifier — 一号木杆 [根,支], 总领事馆 [个,家,座], 羊肠小道 [条], 美术馆 [座,家,个], 肠管 [根,段], 蒙馆 [家,所], 计数率仪 [台], 赤道仪 [台,架], 雄马 [匹], 领馆 [个,家,座], 香肠 [根,条], 体育馆 [座,个]; the rest [].
- superposition-groups (0 prompts; applied to stamp; 25/25 complete)

## Levels
| Level | Words |
|---|---|
| 3 | 香肠, 体育馆 |
| 4 | 美术馆 |
| 5 | 英雄式, 雄心, 雄马, 领馆 |
| 6 | 一号木杆, 上杆, 总领事馆, 羊肠小道, 肠壁, 肠管, 肠镜, 蒙馆, 行礼如仪, 西撒哈拉, 计数率仪, 赤壁市, 赤道仪, 陈可雄, 雄才大略, 面壁思过, 馆藏, 体壁 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Null-check (partsOfSpeech / longDefinition / exampleSentences ×3 / frequencyScore / breakdown / classifier / discoverable): **0** batch rows flagged.
- rows_with_orphaned_sense (corpus-wide): **1** (planner start: 2 breakdown / 235 sentence; end: 2 / 186). No rise; none in the batch.
- Corpus discoverable: 40,095 / 114,701 (a moving subset).

## Data-quality notes (not fixed by this round)
- 里加 (Riga) mis-segment in the 香肠 sentence 你要不要在面条里加点香肠 — the segmenter's fallback after 加点 was rejected.
- Sense-inventory gaps: 有了 (no plain "to have (now)" sense), 一家 (no "one + classifier" reading), 老 (no "old (of things)"), 过 (no "fault" sense — affects 面壁思过 breakdown).
