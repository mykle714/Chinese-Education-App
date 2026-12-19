# Oracle run 20261208T204708Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T204710Z-shard3-20261208T2047.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 以眼还眼, 伏兵, 伏流, 伏牛山, 伏虎, 伏都教, 保固, 伦琴射线, 做寿, 充任, 充公, 充气船, 充满, 充要条件, 充电, 光伏, 公犬, 出伏, 加料钢琴, 千伏, 半明不灭, 半响, 博美犬, 受精囊, 可丽饼
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | applied. Multi-cluster words: 伏虎, 充电, 半响. 充电's second sense label "to recharge oneself / upskill" contains a "/" |
| long-definitions | applied. The reviewer rejected two drafts and opus won both (伏虎 sense 2, 可丽饼). 做寿 was compressed |
| longdef-citations | 0 prompts, stamped by an apply run |
| example-sentences | updated 25. Reviewer rejected 充任 s0 (他暂时充任经理的工作, unnatural_phrasing). Its rewrite was accepted: 经理不在的时候，由他【充任】经理。 Seg-audit splits: 源于 (起源于), 得很 (发展得很快), 下流 (地下流过), 商会 (厂商会), 个人 (六个人), 顶上 (屋顶上), 才能 (才能伏虎) |
| classifier | 10 assigned, 15 got []. 伏兵 支/路, 伏流 条/股, 伦琴射线 束/道, 充气船 艘/条/只, 充要条件 个, 公犬 只/条, 加料钢琴 架/台, 博美犬 只/条, 受精囊 个, 可丽饼 个/张 |
| breakdown-senses | 23 updated, plus 2 stamped at export |
| breakdown-elaboration | 19 notes, 6 null (充任, 充气船, 充满, 公犬, 受精囊, 伏牛山). The validator rejected 伏牛山 (folk_etymology: the "crouching ox" shape story is unsourced); it was repaired to null. The other 19 were accepted |
| superposition | 伏, 固, 灭, 饼 grouped and applied (4 updated) |

## Review lines
- **Segmenter residue:** after the 顶上 split, the re-segmentation produced 屋顶 + **上装**. That is still a bad glue, and it was tagged as a verb. 小王 split into 小 + 王, and 王 had to take "king / monarch" because 王 has no surname cluster.
- ⚠ BREAKDOWN SENSE REVIEW: these transliterations got the closest sense, with reviewNotes:
  - 伏都教: 都
  - 伦琴: 伦 and 琴
  - 博美: 博 and 美
  - 可丽: 可 and 丽
- 伏 has no "volt" (伏特) cluster. 光伏 and 千伏 break down to "to lean over", and the elaboration notes explain the volt abbreviation.
- 半响 is the variant of 半晌. The elaboration note (origin) explains that 响 stands in for the look-alike "part of a day" character.
- 充要条件 [个] is arguably the generic fallback. The classifier script has no `--force`, so it was left as is.

## Convergence & promotion
- The planner re-run over the batch (`--shard=3/4`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0, freq drift 0
- discoverable_without_level: 0
- Validator overwrites: 0
- Orphaned breakdown senses: 0
- Corpus discoverable: 45399. It was 45300 before the run; the count includes parallel workers and is a moving subset.

## Samples
- 伦琴射线 (sound): "The first two characters spell the name Röntgen by sound; then “shoot line”, a ray: “Röntgen ray”."
- 出伏 (origin): "“Exit the fu”: leaving the “fu”, the three hottest stretches of the summer."
- 加料钢琴: "“Added-material piano”: a piano with objects placed on its strings to alter its sound."

## Usage at end
- weekly_all 49% (resets 2026-12-14T01:00Z). five_hour was not reported, so the run was not parked.
