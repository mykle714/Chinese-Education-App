# Oracle run 20261203T173214Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T173214Z-shard2-4.sql.gz`. A later shard's backup rotated it out (KEEP=1).
- **Batch (25):** 三论宗, 不伦不类, 保险单, 保险灯, 保险费, 传宗接代, 切片检查, 卷土重来, 卷宗, 卷巴, 卷烟, 哥伦比亚, 商检, 报检, 多伦多, 天伦, 天台宗, 好险, 宗主权, 宗室, 宗正, 密宗, 巴伦西亚, 布伦尼, 库伦旗
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts (checked before and after promotion) |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 (every row has POS, long-def, sentences, frequencyScore, breakdown, classifier, difficulty) |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 11% (resets 2026-12-07); five_hour window not open |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech | done |
| word-forms, hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25 |
| long-definitions + citations | 25/25. 天伦's draft was rewritten twice: 天伦之乐 was removed, because a cited chengyu must not contain the headword, and the length was cut. Citations was applied to stamp |
| example-sentences | 25/25. The reviewer rejected one sentence, 天伦 index 0 (`unnatural_phrasing`). The replacement, 春节的时候，一家人团聚在一起，感受【天伦】的温暖。, was accepted. The segmenter left 7 tokens as stored exceptions |
| classifier | 25. Seven words have a classifier: 保险单 份/张, 保险灯 盏, 保险费 笔, 切片检查 次, 卷宗 份, 卷烟 支/根, 宗正 位. The other 18 have none |
| breakdown-senses | 25/25, no character omitted. The transliteration picks carry review notes |
| breakdown-elaboration | 22 notes, 3 null (保险费, 卷巴, 商检). Sound notes: 哥伦比亚, 多伦多, 巴伦西亚, 布伦尼, 库伦旗. Origin note: 卷土重来 (Du Mu's poem on Xiang Yu). The reviewer accepted all 22. 库伦旗's first draft was an image note without the quoted literal translation; the format check refused it and the redraft is a sound note |
| superposition-groups | 0 to author (all 43 characters current); applied to stamp |

## Flags for human review
- **SHORT GLOSS REVIEW:** 布伦尼, 库伦旗.
- **CLUSTER REVIEW:**
  - 好险 has an interjection sense and an adjective sense.
  - 卷烟 is split into cigarette / cigar.
  - 报检 is split into submit goods for inspection / register for an exam.
  - 宗室 is split into imperial clan / ancestral shrine.
  - Notes were also recorded on 卷土重来 and 卷宗.
- **Breakdown-senses picks with no fitting candidate:**
  - 宗 in 卷宗 was tagged "classifier for cases, batches", the closest available.
  - 巴 in 卷巴 is a verbal suffix with no lexical meaning; it was tagged "nominalizing noun suffix".
  - 天/台 in 天台宗 come from the place name Mount Tiantai.
  - The transliteration syllables in 哥伦比亚, 多伦多, 巴伦西亚, 布伦尼 and 库伦 were glossed literally.
- **Segmentation audit** flagged these mis-glued tokens:
  - 细看
  - 上去
  - 国有
  - 大城市
  - 出了事
  - 多年
  - 聚在一起 (一家人团聚在一起)
  - 为生 (认为生儿子)
- **SENSE RENAMED / SENSE SPLIT lines:** none seen.
- **Incident (no damage):** `byword2.py` mapped the sentence reviewer's answers onto the generator prompts too, and the last write overwrote the generator answers.
  - Fix: re-appended the generator answers, then appended the reviewer subset filtered by prompt type.
  - Prevention: the new `byword3.py` maps only *unanswered* prompts whose system prompt contains `$FILT`.
