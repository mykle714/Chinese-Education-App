# Oracle run 20261208T184715Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T184715Z-20261208T1847Z-shard3-new.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 版税, 梁朝, 梁河县, 荣光, 荣市, 荣成湾, 荣格, 横梁, 此刻, 归宿, 海丰县, 温宿县, 留宿, 谷梁传, 箱梁, 组合拳, 罗汉拳, 义和拳, 肌, 肌理, 肌肉注射, 肌体, 股四头肌, 胸大肌, 胸肌
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied. All readings match the most popular cedict reading |
| cluster-definitions | applied |
| long-definitions, longdef-citations | applied. The self-review rejected 5 drafts; each retry won |
| example-sentences | 24 rows. The reviewer rejected 肌 s2; the rewrite 他每天坚持锻炼，终于练出了八块腹【肌】。 was accepted. Seg-audit splits reported: 好在, 害人, 得了 (×2), 有人, 美的, 人们 (×2), 多重 |
| classifier | 24 applied. Measure words: 横梁 根/条, 谷梁传 部/本, 箱梁 片, 组合拳/罗汉拳 套, 股四头肌/胸大肌/胸肌 块. The other 16 got [] |
| breakdown-senses | 22 updated, 1 skipped; 版税 is still stalled |
| breakdown-elaboration | 12 notes. Image: 荣光, 归宿, 组合拳, 肌理, 肌体, 股四头肌, 胸大肌. Origin: 荣市, 谷梁传, 罗汉拳, 义和拳. Sound: 荣格. The other 11 are null. The validator accepted all 12 |
| superposition | 0 prompts (40 characters already current); apply was run (23/23 complete) |

## Review lines
- ⚠ BREAKDOWN SENSE REVIEW: no candidate sense fits the name or transliteration characters, so the nearest label was used:
  - 成 in 荣成湾
  - 格 in 荣格
  - 温 and 宿 in 温宿县
  - 谷 in 谷梁传
  - 罗 and 汉 in 罗汉拳
  - 注 and 射 in 肌肉注射
  - 留 in 留宿
- **Data defect: 梁's single-character clusters.** Its breakdown gloss shows "Later Liang Dynasty (907–923)" in all four 梁 words:
  - 梁朝: wrong dynasty; 梁朝 is the Southern Liang, 502–557.
  - 横梁 and 箱梁: here 梁 means "beam".
  - 谷梁传: here 梁 is part of the surname.

  梁 needs a "beam / roof beam" cluster (plus surname / Liang dynasty). The elaboration notes use the right sense silently. This repeats the 梁园区 note from r1747.
- 肌肉注射 numbered pinyin renders as "jī roù" (tone mark on the o). This is a pre-existing pinyin quirk, not changed here.
- The 荣成湾 source gloss has the typo "Roncheng" in cedict.
- The noun POS for 肌 (a bound form in modern use) is borderline. The 组合拳 gloss reads awkwardly.

## Convergence & promotion
- The planner re-run over the batch returned 1 prompt across 1 script: `backfill-breakdown-senses --words=版税`. This is the known all-unclustered stall, so I did not loop on it.
- `promote-discoverable.js --apply`: Considered 25 | Promoted 24 | Not ready 1 (版税)

## Verification (§5)
- Batch: 25 rows, 24 discoverable, required nulls 0, frequencyScore drift 0
- Validator overwrites: 0
- discoverable_without_level: 0
- Orphaned breakdown senses: 0
- Corpus discoverable: 45201 (a moving subset)

## Samples
- 归宿 elab: "“Return lodge”: where you go back to rest for the night, hence where you finally end up."
- 股四头肌 elab: "“Thigh four-head muscle”: a direct translation of Latin quadriceps, “four heads”."

## Usage at end
- weekly_all 47% (resets 2026-12-14T01:00Z), five_hour not reported, so not parked.
