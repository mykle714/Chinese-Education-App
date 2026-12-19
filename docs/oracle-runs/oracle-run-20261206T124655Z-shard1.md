# Oracle run 20261206T124655Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 12:17Z → 12:47Z | 81% → 82% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T121712Z-shard1-r1217.sql.gz`. It may already have been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
一丝不挂 (801, L6); 不透明 (2897, L5); 旋床 (111465, L6); 阴谋 (113993, L5); 阳谋 (114265, L6); 雅静 (114785, L6); 双层床 (115013, L4); 电池 (115953, L3); 电解液 (116045, L6); 青春不再 (116509, L6); 静修 (116665, L6); 静区 (116669, L6); 静坐抗议 (116673, L6); 静安区 (116677, L6); 静山 (116681, L6); 静乐县 (116689, L6); 静物 (116693, L6); 静脉注入 (116697, L6); 静电 (116701, L5); 静点 (116705, L6); 养老送终 (118869, L6); 体液 (120405, L6); 鱼池乡 (121285, L6); 盐池 (122217, L6); 黄以静 (122565, L6)

Corpus after the round: 41,115 discoverable out of 114,701 zh rows. That count covers every shard, so it moves as other workers promote.

## Content-policy drops
None. 一丝不挂 ("stark naked") is ordinary idiom vocabulary, not explicit content, so it was kept.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 25/25 |
| Batch rows missing POS, long definition, sentences, clusters, frequency or breakdown | 0 |
| Batch rows with validations entries (validator guard) | 0 |
| Planner drift probes over the batch | 0 prompts |

## ⚠ Systemic data issue (not fixed)
In the `pronunciation` column, "ou" syllables carry the tone mark on the wrong vowel, for example `bù toù míng` where it should be `tòu`. This affects 2,343 zh rows, 408 of them discoverable. It needs a deterministic repair script, not oracle answers.

## Per script
- **cluster-definitions:** 25/25. I wrote three CLUSTER REVIEW notes, including 静区 and the place-name split for 盐池. There were no SENSE SPLIT lines.
- **long-definitions:** 25/25. I rewrote 不透明's definition because it was over the length cap.
- **example-sentences:** 25/25. I fixed one 静脉注入 sentence.
  - For the 养老送终 sentence-2 audit I first reported 有人. The re-segmentation came out worse (没有|人为), so I re-answered the audit with [].
  - Under-splits were tagged as they stood: 山|西 (静乐县), 宏|茂|桥 (静山), 宁|夏 and 盐池|县 (盐池), and 静|安|寺 (静安区). The year 1997 was dropped from the tagger keys. This repeats the known segmenter problem with place names.
- **classifier:** 旋床 台; 阴谋 个/场; 双层床 张; 电池 节/块; 静物 幅/件; 静点 瓶; 盐池 个/片. Every other word got `[]`.
- **breakdown-senses:** 25/25, 0 failed. These review notes were raised:
  - 阳 in 阳谋 means "open", but there is no cluster for that sense.
  - 议 in 静坐抗议.
  - 静安区, 静山 and 静乐县 are place names, so the characters' literal senses were used.
  - 注 in 静脉注入 means "to inject / pour" but has no cluster for it; "to register" was picked.
  - 静 in 静点 is short for 静脉 (vein), and there is no vein sense.
  - 黄 in 黄以静 is a surname, and 以 is part of a personal name.
  - **Gaps:** 阳 has no "open/overt" sense; 注 has no "pour/inject" sense; 静 has no "vein" sense.
- **breakdown-elaboration:** 25 rows; 11 notes and 14 null.
  - Notes: 一丝不挂, 旋床, 阳谋, 电池, 电解液, 青春不再 ("Green spring"), 静修, 静安区 (origin: Jing'an Temple), 静脉注入, 静点 and 养老送终.
  - I rejected 不透明 and 阴谋 as restates_definition, and both were repaired to null.
- **superposition-groups:** 1 prompt, for 透: 辶 / 木 / 乃 are whole tiles, plus a forced lone 丿. Apply stamped it.
