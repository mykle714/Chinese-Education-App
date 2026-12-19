# Oracle run 20261208T164710Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T164710Z-shard3-new.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; §3 refresh skipped per worker role)
- **Batch (25):** 版税, 优尼科, 优异奖, 优缺点, 优越, 光刻, 光荣, 全优, 划拳, 刻刀, 刻写, 刻意求工, 刻本, 刻版, 刻薄, 刻骨, 参宿七, 司徒, 好事之徒, 宿, 宿主, 宿分, 宿命论, 宿夜, 宿州市
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | 25 applied. CLUSTER REVIEW on 优越, 参宿七, 宿; SHORT GLOSS REVIEW on 刻薄 |
| long-definitions, longdef-citations | 25 applied. 4 first drafts were rejected and the Opus retries won. Citations: 0 prompts, apply run to stamp |
| example-sentences | 24/24 updated (版税 was already done), 3 per word. No reviewer rejections. Coverage retries: 刻薄 "to embezzle by deductions" (旧社会的地主常常【刻薄】长工的工钱) and 宿 "night" (妈妈整【宿】守在床边) |
| classifier | 24 applied: 4 with a measure word, 20 without. 优异奖 项; 刻刀 把; 刻本 部/本; 刻版 块 |
| breakdown-senses | 22 updated; 版税 still stalled (see below) |
| breakdown-elaboration | 14 notes: 优尼科 (sound), 优缺点, 光刻, 划拳, 刻意求工, 刻本, 刻薄, 刻骨, 参宿七, 司徒, 好事之徒, 宿主, 宿命论 (image), 宿分 (origin); the rest null. All 14 drafts were accepted by the validator |
| superposition | 3 prompts: 宿, 徒, 荣. Natural parts were kept whole; 宿's 百 bar takes 白's dot. Applied |

## Review lines
- ⚠ BREAKDOWN SENSE REVIEW, cases where no candidate fit, so the nearest label was used:
  - 优尼科 科: transliteration
  - 优异奖 异: "unusual / strange"
  - 光荣 光: figurative
  - 划拳 划: "to strike (a match)"; 划 has no gesture sense
  - 刻意求工 刻
  - 刻本 本: "classifier for books"
  - 宿分 宿: "former / old"
  - 宿州市 宿: the name comes from the ancient 宿 state, which no candidate covers
- Seg-audit splits reported:
  - 得了, 得很, 他用, 头上, 别理, 才能
  - 个人 (twice)
  - 年前, 好在 (只好在), 就要 (平时就要), 从来不, 的话 (刻薄的话)
- ⚠ The re-segmentation after the 的话 report produced a "话说" segment in 别用这么刻薄的话说你的朋友. It was tagged with 话说's "to discuss / recount" sense, which was the only option. This is a segmenter defect: it fused 的话 into 话说.
- The 长工 segmentation was split into 长 + 工 in the 刻薄 coverage sentence. The audit can only flag bad multi-character segments, not missing ones.
- 一家 = "one company" had no fitting candidate, so sense index 2 was used.
- No SENSE SPLIT or SENSE RENAMED lines.

## Convergence & promotion
- Planner re-run over the batch returned 1 prompt across 1 script: `backfill-breakdown-senses --words=版税`. This is the known all-unclustered stall, so I did not loop on it.
- `promote-discoverable.js --apply`: Considered 25 | Promoted 24 | Not ready 1 (版税)

## Verification (§5)
- Validations touched: 0
- discoverable_without_level: 0
- Batch rows with null required enrichment: 0 (single-character 宿 is excluded from the breakdown test)
- frequencyScore drift: 0
- Breakdown-sense orphan drift (corpus-wide): 0, down from 9 at the start of the round, so there was no rise
- Corpus discoverable: 45030 (a moving subset)

## Samples
- 刻骨 elab: "“Carve bone”: a feeling cut so deep it reaches the bone and can't be worn away."
- 光刻 elab: "“Light carve”: patterns are etched onto a chip by shining light through a mask."

## Usage at end
- weekly_all 45%, so not parked.
