# Oracle run 20261203T201712Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T201712Z-20261203T201712Z-shard1-4-new.sql.gz`. It has since been rotated out by `KEEP=1` when the shard 3 backup ran at 20:47.
- **Batch (25):** 犯罪者, 当世之冠, 发展, 白细胞, 百花园, 管胞, 精神家园, 细胞学, 细胞毒性, 细胞色素, 网师园, 罪犯, 翻盖, 肉冠, 胞衣, 航展, 菌盖, 盖世太保, 盖台广告, 盖州市, 盖房, 盖尔语, 衣冠, 护送, 车展
- **§3c drops:** none. 盖世太保 (Gestapo) is a historical term, not a slur.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Cross-row drift (planner) | none reported |
| Usage at end | weekly_all 15% (14% at start; resets 2026-12-07); five_hour not reported |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | 25/25 |
| long-definitions + longdef-citations | 25/25. The reviewer rejected the 罪犯 long-def; after the retry, the adjudicator picked opus |
| example-sentences | 25/25 (75 sentences). The segment audit split 得很 (发展), 多年 (盖房), 才能 (盖台广告) and 坏了 (翻盖). The reviewer rejected 当世之冠 s2 (在当时 is redundant with 当世); the replacement, 这位老医生的医术，堪称【当世之冠】。, went through the audit and tagging again |
| classifier | 12 rows got a classifier, 13 none (犯罪者/罪犯 名/个, 百花园 座/个, 航展/车展 场/届, 衣冠 套/身, 盖台广告 个/则) |
| breakdown-senses | 25/25. No character was omitted; 11 review notes |
| breakdown-elaboration | 11 notes, 14 null. Sound notes: 盖世太保, 盖尔语. Origin note: 网师园 (the fisherman-recluse name). The reviewer rejected 盖房 (“named for its last step, roofing” is unverified) and it was repaired to null |
| superposition-groups | 45 characters, all already current. 0 prompts; apply was run anyway to stamp the rows |

## Flags for human review
- **SHORT GLOSS REVIEW:** 肉冠, 当世之冠, 百花园 (“Baihua Garden”), 翻盖.
- **CLUSTER REVIEW:** 当世之冠, 百花园, 盖台广告 (the “(Tw) slot advertisement” sense).
- **Pinyin:** 肉冠 is shown as “roù guān”; the tone mark is on the wrong vowel.
- **Character gaps** (the breakdown shows a wrong gloss with no candidate list):
  - 胞 = “placenta”: no “cell” sense, in 白细胞, 管胞, 细胞学, 细胞毒性, 细胞色素;
  - 盖 = “lid”: no “to build”, “to cover” or surname/transliteration sense, in 盖房, 盖州市, 盖尔语, 盖世太保, 盖台广告.
- **Breakdown-senses review notes:**
  - 细 in the 细胞 words: “tiny” is not a candidate;
  - 当 in 当世之冠;
  - 精 in 精神家园;
  - 衣 in 胞衣;
  - 航 in 航展: it is used for aviation;
  - 盖世太保 and 尔 in 盖尔语: transliterations;
  - 台 and 广 in 盖台广告.
- **Segmentation:** the segmenter splits place names into single characters (苏 州, 辽 宁, 山 东, 珠 海, 营 口). This is a gap in the segmentation dictionary; each character was tagged as a noun.
- **Still open from earlier rounds:** the 销 “to melt” `--force` and the 大宗 #2 / 宗主国 #2 regenerate path.
