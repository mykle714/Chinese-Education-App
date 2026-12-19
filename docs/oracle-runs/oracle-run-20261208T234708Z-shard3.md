# Oracle run 20261208T234708Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T234710Z-shard3-r2347.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 杀人灭口, 母犬, 比特犬, 混充, 灭, 灭失, 灭此朝食, 灭种罪, 灭除, 灭鼠药, 热香饼, 犬展, 犬种, 犬齿, 狂欢节, 狂犬病, 王世充, 琴师, 环境影响, 尽欢, 私囊, 粉饼, 精囊, 声囊, 声响
- **Dropped:** none (§3c). 杀人灭口 / 灭种罪 / 精囊 are written clinically. 母犬's "bitch" gloss is only the literal animal sense.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied. Level 4: 灭, 热香饼. Level 5: 声响, 母犬, 比特犬, 灭鼠药, 犬展, 犬种, 狂欢节, 狂犬病, 环境影响, 粉饼. Everything else is level 6 |
| cluster-definitions | applied. 灭 got 3 clusters: to extinguish, to exterminate, to drown. Every other word got 1 |
| long-definitions / citations | applied |
| example-sentences | all 25 words written (灭 has 4 sentences, one per cluster plus a fill for "to drown"). Segment splits stored for the wrongly glued 家养, 明了, 家的, 合家, 有办法, 得了, 小的, 里带, 别的 and 水深 |
| classifier | 母犬/比特犬 只/条, 灭鼠药 包/瓶, 热香饼 张/块, 犬展 场/届, 犬种 个, 犬齿 颗, 狂欢节 个/届, 琴师 位/个/名, 粉饼 块/盒, 精囊/声囊 个/对. The other 13 store `[]` |
| breakdown-senses | 23 updated |
| breakdown-elaboration | 14 notes. 13 were accepted on the first review. The 灭种罪 note was rejected (sense_correction) and its rewrite was accepted. 10 words got null |
| superposition | 0 prompts (42 characters already current), stamped by an apply run |

## Review lines
- **Approximate breakdown labels (no candidate fits):**
  - 比特犬: 比 and 特 are transliteration syllables.
  - 王世充: 王 is the surname; 世 and 充 are part of the given name.
  - 环境影响: 影 has no "influence" sense.
- **Tagger:** in 发大水, 发 is tagged "to send out / issue", the nearest label to "to break out (flood)".
- **Process incident (no data harm):** a mid-round answers append was keyed by building the answered set with `d.keys()`, which wrote `[]` over every pending example-sentence answer. The real answers were re-appended (last line wins) before the next apply. The bad apply left 25 stale single-sentence "Write ONE …" prompts in the prompts file. They were never answered and the final apply no longer requests them.
- No SENSE RENAMED or SENSE SPLIT lines.

## Convergence & promotion
- The planner re-run over the batch (`--shard=3/4`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0.
- validations hits 0 · discoverable_without_level 0 · breakdown sense orphans 0 (corpus-wide).
- Corpus discoverable zh+es count after the round: 45696 (a moving subset).
- Usage at end: weekly_all 52% (resets 2026-12-14T01:00Z). five_hour was not reported.
