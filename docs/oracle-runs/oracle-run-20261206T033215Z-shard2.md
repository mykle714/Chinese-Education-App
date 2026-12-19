# Oracle run 20261206T033215Z — shard 2/4 (zh, NEW worker)

- **Scope:** `--new --shard=2/4 --lang=zh`, 25 words. No `--discoverable` work, because another worker owns it.
- **Backup:** `server/backups/det-20261206T033222Z-20261206T033215Z-shard2-new.sql.gz`
- **Batch:** 府城, 府治, 府谷, 微创手术, 急嘴急舌, 恶创, 感激不尽, 应激性, 打拍子, 拉森, 拍出, 拍板, 拍案惊奇, 拍片, 拍卖, 拍电影, 拍黄瓜, 控制杆, 政府官员, 政府首脑, 斑腰燕, 旗杆, 林森, 森, 森林
- **Result:** **25 of 25 promoted.** The planner re-run over the batch reports 0 prompts across 0 scripts.
- **Initial plan:** 340 prompts across 14 scripts. Classifier, breakdown-senses, breakdown-elaboration and superposition followed in a second plan of 89 prompts.
- **A1.5 cedict reading check:** every reading was correct.
- **Content-policy drops:** none.

## Steps
- numbered-pinyin, dictionary-breakdown, POS, process-definitions-array, word-forms, hsk-level, frequency-score: 25 of 25.
- **cluster-definitions:** words with more than one cluster are 拍板, 拍片, 拍卖 and 森.
- **long-definitions:** Updated 25, all accepted on the first pass. Citations: 0 prompts, apply has run.
- **example-sentences:** 3 per word. Seg-audit flagged these segments, and each was re-segmented:
  - 上古 (in 山上古木森森)
  - 好去 (in 最好去医院)
  - 都会 (in 都会升)
  - 加点
  - 得了 (in 得了…溃疡)
  - 个人 (in 这个人)
  - 坏了
- **classifier:** 25. Words with no specific classifier got [], including 拉森, 林森 and 拍片.
- **breakdown-senses:** 24. The phonetic and proper-name characters in 拉森, 林森 and 府谷 were given their literal senses, with a review note on each.
- **breakdown-elaboration:** 24.
  - The reviewer rejected the notes for 府治, 打拍子 and 急嘴急舌 because each only restated the definition. They were re-answered as null.
  - 拉森 got kind=sound.
- **superposition-groups:** 0 rows to cover.

## ⚠ Review items
- **CLUSTER REVIEW:**
  - 控制杆: lever and joystick are merged into one cluster.
  - 政府首脑: the "head of state" gloss is loose (it means head of government).
  - 拍板: the modern sense "to make the final decision" is missing from cedict.
  - 森: the "gloomy" sense is literary.
- **SHORT GLOSS REVIEW:**
  - 拍片 "to get an X-ray"
  - 拍卖 "to sell off cheaply"
  - 府治 "prefectural seat"
  - 府谷 "Fugu County"
  - 微创手术 "keyhole surgery"
  - 感激不尽 "so very grateful"
  - 拉森 "Larsen"
  - 拍黄瓜 "smashed cucumbers"
  - 斑腰燕 "striated swallow"
  - 林森 "Lin Sen"
  - 拍案惊奇 "astonishing"
  - 森 "densely wooded"
- **Data:** cedict dates 林森's chairmanship to 1928–1932, but historically it was 1931–1943. The longDefinition uses 1931–1943.
- **Tagger:** none of the candidate senses for 一面 (in 挂着一面红旗) covers its use as a numeral plus classifier, so "one side / one aspect" was picked.

## §5 verification
| Check | Result |
|---|---|
| Validations since the run started | 0 |
| Discoverable rows without a level | 0 |
| Batch enrichment nulls | 0 |
| Batch rows discoverable | 25 / 25 |
| Corpus discoverable count (zh) | 40,320 (a moving subset) |
| sentenceSenseOrphan drift (corpus-wide) | 87, unchanged from the start; owned by the refresh worker |

Usage at the end: weekly 72.9%, resetting 2026-12-07T01:00Z.
