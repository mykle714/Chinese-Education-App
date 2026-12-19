# Oracle run 20261202T012311Z — shard 1/2, zh, NEW

- **Scope:** `--new --shard=1/2`, zh only (NEW worker; no `--discoverable` work).
- **Backup:** `server/backups/det-20261202T004711Z-shard1-2.sql.gz`.
- **Batch (25):** 波莱罗, 湖北省, 生奶油, 白脱牛奶, 省, 省事, 省力, 省去, 省委, 省得, 省油的灯, 省流, 省界, 省直管县, 省称, 省视, 省长, 省音, 节省, 航模, 莱伊尔, 莱卡, 莱山区, 莱州市, 莱温斯基
- **Result:** 25/25 promoted. The convergence planner re-run reported 0 prompts across 0 scripts.
- **§3c drops:** none.
- **Usage at end:** session 42%, weekly_all 54%.

## Scripts run (in planner order)
numbered-pinyin → dictionary-breakdown → process-definitions → parts-of-speech → word-forms → hsk → frequency-score → cluster-definitions → long-definitions → longdef-citations (0 prompts; apply stamped 25) → example-sentences → classifier (7 with classifiers) → breakdown-senses → breakdown-elaboration → superposition-groups (0 prompts; apply stamped 24/24 multi-char rows).

## §5 verification
| Check | Result |
|---|---|
| Batch rows missing an enrichment column | 0 (省 is single-char, so it has no breakdown) |
| Validated fields overwritten | 0 |
| `discoverable_without_level` | 0 |
| Corpus-wide breakdown-sense orphans | 0 |

## Levels and frequency
- **Difficulty:** 省 is 3. 生奶油 and 节省 are 4. 省事, 省力, 省去, 省得 and 省长 are 5. The other 16 words are 6.
- **frequencyScore:**
  - 5: 省
  - 4: 湖北省, 生奶油, 省事, 省力, 省得, 省长, 节省
  - 3: 省去, 省委, 省油的灯, 省流, 航模, 莱卡, 莱州市
  - 2: 波莱罗, 白脱牛奶, 省界, 省直管县, 省称, 省音, 莱山区, 莱温斯基
  - 1: 省视, 莱伊尔
- **Multi-sense clusters:** 省 (7), 省事 (3: save trouble / handle administrative work / perceptive), 省去, 莱卡 (Leica / Lycra), 省视.

## Review notes
- **Cluster review flags:**
  - 省流: the "TL;DR" slang sense is not in its glosses.
  - 省视: literary; both senses are low frequency.
  - No SENSE RENAMED or SENSE SPLIT lines were printed.
- **Long definitions:** the first drafts were rejected for 省 (register asides), 省事 "perceptive" (old use) and 省流 (the TL;DR paragraph covered another sense). The revised drafts won adjudication.
- **Example sentences (25 updated):**
  - Two reviewer rejects were rewritten: 省界 #0 (redundant 两个省的省界) and 省事 #1 (wrong sense, rewritten to the "perceptive" sense).
  - 省事 got an extra coverage sentence for "to handle administrative work".
  - Segmentation audits split 为了 (out of 成为了), 里加 ×2, 可不是, and 就是 ×2.
  - gsa mis-split proper names, which forced nonsense sense labels:
    - 拉/威/尔
    - 武/汉
    - 广/东 in 广东的省称
- **Breakdown senses:** transliteration characters had no phonetic candidate, so placeholder senses were tagged with review notes. The affected words are 波莱罗, 白脱, 莱伊尔, 莱卡 and 莱温斯基. 直 in 省直管县 also has no "directly" sense.
- **Breakdown elaboration:**
  - Notes were written for 湖北省, 生奶油, 白脱牛奶, 省油的灯, 省流, 省视 and 航模; the transliterations got sound notes.
  - The first 航模 origin note did not open with a quoted literal translation. It was rewritten and accepted.
  - The remaining words were left null.
