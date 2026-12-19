# Oracle run 20261201T232144Z — shard 1/2, zh, NEW

- **Scope:** `--new --shard=1/2`, zh only (NEW worker; no `--discoverable` work).
- **Backup:** `server/backups/det-20261201T224714Z-shard1-2.sql.gz`. It has already been rotated out of `server/backups/` by the later shard-0 dump `det-20261201T231714Z-shard0-refresh.sql.gz`.
- **Batch (25):** 就便, 就学, 就座, 就是, 就木, 就业机会, 就正, 就算, 就职, 就着, 就要, 就道, 山西省, 巴克莱, 布莱克本, 布莱德湖, 布莱叶, 常模, 广西省, 德莱塞, 成就, 打奶, 拉丝模, 指模, 数学模型
- **Result:** 25/25 promoted. The convergence planner re-run reported 0 prompts across 0 scripts.
- **§3c drops:** none.
- **Usage at end:** session 15%, weekly_all 52%.

## Scripts run (in planner order)
parts-of-speech → word-forms → hsk → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences → classifier → breakdown-senses → breakdown-elaboration → superposition-groups (0 prompts; apply stamped 25/25).

## §5 verification
| Check | Result |
|---|---|
| Batch rows missing an enrichment column | 0 |
| Validated fields overwritten | 0 |
| `discoverable_without_level` | 0 |
| Corpus-wide breakdown-sense orphans | 0 |

## Review notes
- **Cluster review flags:** 就便, 就木, 广西省, 指模. 广西省 is a historical name: it became the Guangxi Zhuang Autonomous Region in 1958. Its definition and its elaboration note (Song-dynasty 广南西路) say so.
- **Example-sentence rejections (all four rewrites were accepted):**
  - 就木 #1 (unnatural phrasing)
  - 就道 #0 (two 就 in one sentence)
  - 就算 #2 (the translation dropped 再)
  - 就正 #0 and #2 (target word misused: the readers had been made the subject)
- **Segmenter (gsa) limits:**
  - 广西壮族自治区 is split into 广/西, and 斯洛文尼亚 into single characters.
  - Audit flags: 得了 (inside 取得了), 人们 (inside 客人们/老人们), 不见了, 准备好了.
- **Breakdown-sense gaps:**
  - 省 has no "province" sense. In 山西省 and 广西省 the gloss shown is "(bound form) to come to realize".
  - 模 shows "die" in 常模, 指模 and 数学模型; "pattern / model" fits those words better.
  - 会 in 机会 and 就 in 成就 have no matching sense.
  - The transliteration characters (巴/克/布/本/德/叶/塞) are forced onto semantic senses, because no phonetic sense label exists.
- **Classifiers:** 成就 [项]; 拉丝模, 指模, 数学模型 [个]; the other 21 words have none.
- **Breakdown elaboration:**
  - 10 notes written: 6 image, 1 origin (广西省), 5 sound.
  - 就便's note was rejected by the reviewer (restates_definition), and the retry answered null.
