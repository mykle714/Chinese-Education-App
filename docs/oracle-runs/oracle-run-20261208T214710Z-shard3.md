# Oracle run 20261208T214710Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T214712Z-shard3-20261208T214710Z.sql.gz` (since pruned by a later shard's backup; KEEP=1 is shared)
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 喜喜欢欢, 回还, 固安县, 固定词组, 固形物, 固有, 固穷, 固话, 固体胶, 塔可饼, 寿, 寿司, 寿堂, 寿数, 寿县, 寿丰乡, 寿阳县, 大提琴手, 大绝灭, 寒光闪闪, 山响, 差旅费, 布囊, 年寿, 影响因子
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | applied. 寿 has 4 clusters (longevity, birthday of an elder, lifespan, funerary). 寿堂 has 2 (birthday hall, mourning hall). Word frequencyScore for 寿 is 3 |
| long-definitions | 25 applied. 固穷 cites Confucius's saying |
| longdef-citations | 0 prompts, stamped by an apply run |
| example-sentences | 75 sentences audited. 12 segment splits stored across 11 sentences: 红灯, 人们 (寿堂), 人们 (寿数), 把门 (山响), 长多 (年寿), 本期 (影响因子), 就是 (大绝灭), 完了 (固体胶), 中的 (固形物), 都会 (寿), 吃的 (寿阳县), 十五 (寿) |
| classifier | 固话 部, 固体胶 支, 塔可饼 个, 寿司 个/块, 寿堂 间, 大提琴手 位/名, 布囊 个/只 |
| breakdown-senses | 24 updated |
| breakdown-elaboration | 12 notes, all accepted by the validator. 12 got null (喜喜欢欢, 回还, 固安县, 固定词组, 固形物, 寿堂, 寿县, 寿丰乡, 寿阳县, 大绝灭, 布囊, 年寿) |
| superposition | 0 prompts (47 characters already current), stamped by an apply run |

## Review lines
- **Pinyin defect (pre-existing, corpus-wide, not fixed):** the tone-4 mark on "ou" lands on the u (shoù instead of shòu). 2303 rows are affected, 520 of them discoverable. It shows in this batch's 寿 words, and the fix belongs in the pinyin-marking step.
- **Seg-audit cannot merge:** the audit can only split segments, so place names stay split: 安 / 徽 (寿县 sentence) and 河 / 北 (固安县 sentence).
- ⚠ CLUSTER REVIEW:
  - 寿: putting "old age" under longevity was a judgement call, and "funerary" is only an approximate label.
  - 寿数: the second syllable was read as neutral tone (shu5).
- ⚠ BREAKDOWN SENSE REVIEW:
  - Transliterations got the closest available sense: 塔可饼, 寿司, and 提 in 大提琴.
  - 差 in 差旅费 is read chāi, and no cluster matches that reading.
  - 子 in 因子 (suffix sense).
  - Place names got sense picks for their characters.

## Convergence & promotion
- The planner re-run over the batch (`--shard=3/4`) returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: Considered 25 | **Promoted 25** | Not ready 0.

## Verification (§5)
- Batch: 25 rows, all discoverable, required nulls 0, freq drift 0
- discoverable_without_level: 0
- Validator overwrites: 0
- Orphaned breakdown senses: 0
- Corpus discoverable: 45498. It was 45399 before the run; the count includes parallel workers and is a moving subset.

## Samples
- 固穷 (origin): "“Firm in poverty”: Confucius said a gentleman stays steadfast when poor."
- 寿司 (sound): "Chosen for sound to spell Japanese “sushi”, with lucky “long life” as a bonus."
- 影响因子 (image): "“Shadow echo factor”: influence follows a journal like a shadow or an echo, and this number measures it."

## Usage at end
- weekly_all 50% (resets 2026-12-14T01:00Z). five_hour was not reported, so the run was not parked.
