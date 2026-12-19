# Oracle run 20261203T231710Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T231712Z-20261203T231710Z-shard1-4-new.sql.gz`. `KEEP=1` has since rotated it out (the shard 3 backup ran at 23:47).
- **Batch (25):** 彩票, 彩声, 彩蛋, 彩头, 影迷, 后翅, 念佛, 念学位, 念想儿, 念珠菌症, 感念, 打旋, 打谷机, 改错, 数珠念佛, 旋回, 旋木雀, 旋舞, 旋转, 旋转曲面, 旋转球, 旋转运动, 日耳曼, 景谷县, 曼城队
- **§3c drops:** none.
- **A1.5:** every word has a single cedict reading.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Corpus-wide orphaned senses | 0 |
| Usage at end | weekly_all 18%, resets 2026-12-07. five_hour was not reported |

## Steps
| Step | Outcome |
|---|---|
| upstream steps (POS → clusters → long-def → …) | 25/25. 念佛's long definition went over the 200-char cap and was re-answered shorter |
| example-sentences | 25/25. The reviewer rejected 改错 #0, 改错 #1 and 旋回 #2; all 3 were repaired. The segment audit split 在下面, 联队, 得了, 成了, 心静, 里人, 顶会, 过人, 就是, 才能 and 有了. Splitting 下水 (in 下水口) produced 在下, so that audit was reverted to `[]`. Apply stored 9 segment exceptions on 9 of 63 audited sentences |
| classifier | 25 rows: 11 got a classifier, 14 got none |
| breakdown-senses | 25 updated. No character was omitted; 3 review notes |
| breakdown-elaboration | 25 rows written: 11 notes accepted, 14 null. The validator rejected 2 notes and both were repaired to null: 彩声 (restated the definition) and 彩头 (the translation dropped 头) |
| superposition-groups | 43 characters already current; apply stamped 25/25 rows |

## Flags for human review
- **CLUSTER REVIEW:** 后翅 has the pronunciation typo "hoù chì" (source defect). 念想儿's reading lacks neutral-tone digits. 彩蛋's bare "Easter egg" is ambiguous. The critic reordered 念想儿 so "memento" comes first.
- **SHORT GLOSS REVIEW:** 数珠念佛, 旋木雀, 旋转曲面 ("revolution surface"), 景谷县, 曼城队, 后翅, 念佛, 念学位, 感念.
- **Breakdown-senses review notes:** 日耳曼, 景谷县 and 曼城队. All three are transliterations or proper names, so the characters' senses are placeholders.
- **Character sense gaps** (example-sentence tagging found no fitting cluster):
  - 中 has no "to win" (zhòng) sense; 这张彩票中了五百块钱 was tagged "in / within / among". This gap is still open from the previous round;
  - 下水 has no "drain" sense; 下水口 was tagged "downstream".
- **Segmentation dictionary gaps:**
  - in 景谷县's sentences, 云南 is segmented 云 + 南 and 普洱 is segmented 普 + 洱;
  - 影迷's translatedVocab is non-contiguous.
