# Oracle run 20261208T194710Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T194710Z-shard3-new.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 版税, 腹肌, 虚荣心, 西丰, 丰, 丰城市, 丰收, 丰满区, 丰田, 负优化, 资优生, 长荣海运, 风餐露宿, 马齿徒增, 一闪念, 丁格犬, 上犬式, 下犬式, 中旅社, 乱弹琴, 交响曲, 交响金属, 亮闪闪, 仁寿县, 以牙还牙
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | applied. 丰's clusters: "great" is grouped with abundant; fertile is its own cluster; plump is separate |
| long-definitions, longdef-citations | applied |
| example-sentences | converged. Reviewer rewrites: 一闪念 (就在那【一闪念】之间…), 丰 s0 (今年雨水充足，收成很【丰】。), 丰 s2 (retargeted from "fertile" to abundant, because standalone 丰 = fertile has no natural modern sentence: 这里雨水【丰】、土地肥…). Seg-audit splits: 要有, 有一点, 都会, 多用户, 不大 (4 exceptions stored) |
| breakdown-senses | 23 updated. **版税 finally got a prompt (版 candidates) and is no longer stalled** |
| breakdown-elaboration | 15 notes, 8 null. The reviewer rejected 2: 资优生 (sense_correction; repaired to “Talent excellent student” and accepted) and 丰收 (restates_definition; repaired to null) |
| superposition | 3 characters (响, 寿, 闪) grouped and applied; a re-export returned 0 |
| classifier | applicable after POS: 24 applied. Measure words: 丁格犬 只/条, 中旅社 家, 交响曲 首/部, 腹肌 块, 资优生 名/位. The other 19 got [] |

## Review lines
- **Segmenter defect (audit cannot merge):** the 丰 sentences split the place names 南昌 → 南/昌, 成都 → 成/都 and 宜春 → 宜/春. The tags fall back to the closest sense: 南 "south", 成 "Chengdu (abbr.)", 都 "capital city", 宜 and 春 tagged as nouns with no sense. The segmenter needs these as dictionary words.
- ⚠ BREAKDOWN SENSE REVIEW (nearest label used):
  - 丁格犬: 丁 and 格 are a transliteration of "dingo"; the elaboration note is kind "sound".
  - 资优生: 资 means aptitude, but the only candidate was "money / resources". 资 needs a natural-endowment cluster.
  - 交响: 交 "to intersect".
  - 长荣: 长 "long".
  - Place names on 丰.
- 仁寿县 numbered pinyin renders "rén shoù xiàn" (tone mark on the o). This is the known pre-existing quirk.
- 乱弹琴 has only the figurative cluster. It is acceptable.

## Convergence & promotion
- The planner re-run over the batch first named `backfill-classifier` (18). After that apply it returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0. This includes 版税, which had stalled for several rounds.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0, difficulty 1–6
- Validator overwrites: 0
- discoverable_without_level: 0
- Orphaned breakdown senses: 0
- Corpus discoverable: 45300 (a moving subset)

## Samples
- 以牙还牙 elab: "“Using a tooth, return a tooth”: pay back a lost tooth with one of theirs, an exact like-for-like revenge."
- 马齿徒增 elab (origin): "“Horse teeth grow in vain”: a horse's age is read from its teeth, so the years pile up with nothing to show."

## Usage at end
- weekly_all 48% (resets 2026-12-14T01:00Z), five_hour not reported, so not parked.
