# Oracle run 20261204T021709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T021709Z-shard1-4-new.sql.gz` (already rotated out by `KEEP=1`; the shard 3 backup at 02:47 replaced it).
- **Batch (25):** 迷, 迷乱, 迷思, 迷离马虎, 进退维谷, 过错, 针鼻, 错动, 错时, 错票, 错落, 错视, 错解, 错车, 错杂, 长谈, 长鼻目, 阿曼, 隐翅虫, 杂念, 非分之念, 发旋, 鱼翅, 黄大仙, 鼻出血
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted (dry run 25 would promote), 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Orphaned breakdown senses (corpus-wide) | 0 |
| Usage at end | weekly_all 22% (21.4), resets 2026-12-07T01:00Z; five_hour not reported |

## Steps
| Step | Outcome |
|---|---|
| clusters, short gloss, long-def and the other upstream steps | 25/25. 阿曼's pinyin was corrected to ā màn (dropped-tone `A` defect, see flags). The long-def reviewer rejected 鼻出血; the retry adjudicator picked the opus answer |
| example-sentences | 25/25. Reviewer rejections, all repaired: 迷 s3 (迷 used as a verb where the adjective sense was required), 迷思 s1 ("have a myth"), 错动 s1 (骨头错动), 错杂 s1 (悲喜错杂), 错杂 s2 ("this woods"). Labeling corrections: 因为 → conjunction, 鼻出血 → plural noun, 个 in 闪个不停 re-appended as a classifier (first labeled a particle) |
| classifier | 25 rows: 5 got a classifier (错票 张, 长谈 次/番, 隐翅虫 只, 发旋 个, 鱼翅 只), 20 got none |
| breakdown-senses | 23 prompts, all applied |
| breakdown-elaboration | 24 prompts. image: 针鼻, 错落, 错车, 长鼻目, 隐翅虫, 非分之念, 鱼翅; sound: 迷思, 阿曼; origin: 进退维谷, 黄大仙; the rest null. 进退维谷 was rejected (folk etymology "all valley… gorge"; 谷 traditionally reads "at an end") and repaired to "“Advance, retreat: both at an end”: a line from the Book of Songs. Forward or back, every way is a dead end." |
| superposition-groups | 0 prompts (42 characters already current); apply stamped 24/24 rows |

## Flags for human review
- **Dropped-tone `A` pinyin:** 阿曼 was fixed in this round, but **191 other zh rows** carry the same defect (a capital `A` with no tone). None are discoverable yet, so the fix belongs in the pipeline step, before they are promoted.
- **CLUSTER REVIEW:** 错落 is usually positive (错落有致); 错视 had parablepsia split off as a medical-register sense; 错车's "the wrong bus" sense is weak (really a 坐错车 parse), though the sentence 上了错车 was accepted; 迷 kept "to bewilder" together with lost/confused.
- **Segmentation defects (gsa):** 就学 (迷思 s1), 工/人们 (错动), 好去 (鼻出血), 难走 (错杂 s2). Recurring from earlier reports: 真是, 钱起, 南边, 一道, 得很, 都会, 好多, 绝了, 要有, 把头.
- **BREAKDOWN SENSE REVIEW:** 迷 in 迷思 is a phonetic loan; 离 and 马 in 迷离马虎 fit no candidate sense; 维 in 进退维谷 is a literary particle; 过 in 过错 = fault; 落 in 错落 and 错 in 错车 and 错杂 also need a look; 曼 in 阿曼 is phonetic; 分 in 非分之念 is fèn ("one's lot"); 黄 in 黄大仙 is a surname.
