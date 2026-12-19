# Oracle run 20261205T233252Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (the discoverable refresh scope is owned by another worker) |
| Batch (25) | 壁画, 壁纸, 大使馆, 大肠, 威仪, 宗教仪式, 影壁, 拉撒路, 撒切尔, 撒手, 撒拉铁, 撒然, 撒罗满, 撒马利亚, 教仪, 书馆儿, 民雄, 水准仪, 照相馆, 热心肠, 直肠镜, 破壁, 纪念馆, 结肠, 绝壁 |
| Backup | `server/backups/det-20261205T233252Z-20261205T233252Z-shard2-new.sql.gz` (taken at round start; already pruned by another shard's backup — KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 69.4% (resets 2026-12-07 01:00 UTC) |

## Steps run
- numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score
- cluster-definitions (25). Cluster review flags: 热心肠, 撒手, 破壁.
- Short-gloss review: 影壁 → screen wall, 拉撒路 → Lazarus, 撒拉铁 → Shealtiel, 撒罗满 → Solomon, 书馆儿 → storyteller teashop, 民雄 → Minxiong Township, 直肠镜 → proctoscope, 结肠 → colon, 撒手 → to let go, 破壁 → to break through / cell disruption.
- long-definitions (25). 影壁 was shortened to fit the cap; a citation of 撒手人寰 was removed because it contains the headword. longdef-citations applied.
- example-sentences (25/25), with 8 segment exceptions stored. Seg-audit flags: 人们 (工人们), 一条龙 (这面影壁上刻着一条龙), 有了 (显得有了威仪, 早就没有了). 敦煌 was split as 敦/煌 in 你看过敦煌的壁画吗; the audit cannot merge segments.
- classifier (25): 15 with a classifier — 壁画 [幅,面], 壁纸 [张,卷], 大使馆 [个,座], 大肠 [条,根], 宗教仪式 [场,个], 影壁 [面,座,堵], 教仪 [项,种], 书馆儿 [家,个], 水准仪 [台,个], 照相馆 [家,个], 直肠镜 [台,个], 破壁 [堵,面], 纪念馆 [座,个], 结肠 [段,条], 绝壁 [面,处,座]; the rest [].
- breakdown-senses (25). Weak or fallback fits:
  - Transliterations, first senses chosen: 拉撒路, 撒切尔, 撒拉铁, 撒罗满, 撒马利亚.
  - 撒然 (撒 has no fitting sense), 书馆儿 (馆 = establishment), 民雄 (雄 = powerful/grand), 结肠 (结 = knot).
- breakdown-elaboration (25): 12 notes, 13 null.
  - Sound notes: 拉撒路, 撒切尔, 撒拉铁, 撒罗满, 撒马利亚.
  - Image notes: 撒手, 水准仪, 热心肠, 直肠镜, 破壁, 绝壁, 书馆儿.
  - 书馆儿's first draft was flagged sense_correction (it commented on the 书 gloss); the repair (“Storytelling hall”: …) was accepted.
- superposition-groups (0 prompts; applied to stamp; 25/25 complete)

## Levels
| Level | Words |
|---|---|
| 3 | 大使馆 |
| 4 | 壁纸, 照相馆, 纪念馆 |
| 5 | 壁画, 大肠, 宗教仪式, 撒手, 热心肠 |
| 6 | 威仪, 影壁, 拉撒路, 撒切尔, 撒拉铁, 撒然, 撒罗满, 撒马利亚, 教仪, 书馆儿, 民雄, 水准仪, 直肠镜, 破壁, 结肠, 绝壁 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Null-check (partsOfSpeech / longDefinition / exampleSentences / frequencyScore / breakdown / difficulty): **0** batch rows flagged.
- rows_with_orphaned_sense (corpus-wide): **0**.
- Corpus discoverable: 39,995 / 114,701 (a moving subset).

## Data-quality notes (not fixed by this round)
- 敦煌 is segmented 敦/煌 in a 壁画 example sentence.
- 撒然's 撒 breakdown sense has no good fit; the five biblical/personal-name transliterations carry arbitrary first senses (harmless: their elaboration says the characters play no part).
