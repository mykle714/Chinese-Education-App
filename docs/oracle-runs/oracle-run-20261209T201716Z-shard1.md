# Oracle run 20261209T201716Z (shard 1/4, zh, NEW worker)

- **Batch (24, all promoted):** 突触后, 突起, 索邦大学, 置换突变, 联邦, 苗床, 苗头, 冲突, 装配工厂, 制片厂, 访, 访问方式, 访查, 访台, 访贫问苦, 转往, 邦国, 邦迪, 重访, 录供, 关厂, 霍乱菌苗, 霍地, 霍尼亚拉
- **Backup:** `server/backups/det-20261209T201716Z-shard1-r2017d9.sql.gz`
- **Convergence:** the planner re-run over the batch returned 0 prompts across 0 scripts. The promote dry-run had 24 ready and 0 not ready. Apply promoted all 24.
- **§5 check:** 24/24 discoverable. None of the 24 has a NULL longDefinition, exampleSentences, partsOfSpeech or definitionClusters.
- **Usage:** weekly_all was 76% at the end of the round (resets 2026-12-14T01:00Z).
- **Content drops:** none.

## Flags for human review
- **CLUSTER REVIEW 霍地:** 地 could be read di4 or de5. Breakdown sense = "adverbial particle (-ly)".
- **BREAKDOWN SENSE REVIEW:** no candidate label fit these characters, so the closest one was used:
  - 索邦大学: 索, transliteration
  - 访台: 台 = Taiwan
  - 霍乱菌苗: 乱 in 霍乱; 苗 = vaccine
  - 霍尼亚拉: 亚 and 拉 are phonetic

  The breakdown glosses also have gaps:
  - No "Taiwan" sense for 台.
  - No "vaccine" sense for 苗.
  - 录供 shows the gloss "offerings" for 供, not "confession".
- **Cedict pinyin typo:** 突触后 has "hoù".
- **录供:** its definitions carry a Taiwan pronunciation note.
- **Long definitions:** 邦国 and 霍地 have minor rule-12 flaws. The chooser defaulted to opus for 10 words.
- **Example sentences:** 访 got a retry for the sense "to seek by inquiry". Its 拜访 sentence was rejected (target_word_misused) and replaced.
- **Segmentation:** the audit flagged 头上, 完了 and 过身. These segmenter splits could not be reported because only multi-character segments can be: 杭州 → 杭/州 and 访求 → 访/求.
- **Example-sentence tags:** 一家 has no fitting sense, so the sense was omitted in 3 tags.
- **Classifiers:** 6 words got one: 苗床, 冲突, 装配工厂, 制片厂, 邦迪, 霍乱菌苗.
- **Breakdown elaborations:** 10 words got a note, all accepted by the validator. The other 13 have no note.
