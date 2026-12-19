# Oracle run 20261205T204719Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (24) | 杂乱无章, 电负性, 非负数, 高唐县, 麦克唐纳, 下线仪式, 仪器表, 仪征市, 仪卫, 仪队, 光学仪器, 公馆乡, 半壁江山, 吃馆子, 同文馆, 向壁虚造, 壁效应, 壁灯, 壁网球, 天象仪, 小赤壁, 小酒馆, 张仪, 德州仪器 |
| Backup | `det-20261205T204719Z-shard3-new.sql.gz`. A copy is kept in `/tmp/s34/` because the shared KEEP=1 prunes the server/backups copy. |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** (one classifier step was needed after the first re-plan) |
| Promotion | **24/24 promoted**, 0 not ready |
| Content-policy drops | none |
| Usage | weekly_all 67% at the last check |

## Steps run
- numbered-pinyin
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions (2 review notes, on 半壁江山 and 天象仪)
- long-definitions
- longdef-citations (no work)
- example-sentences: generator → reviewer → seg-audit → tagger for each of the 3 sentences. Final apply: Failed 0, no prompts left.
- breakdown-senses (23 updated)
- breakdown-elaboration (7 notes; 1 repaired)
- superposition-groups (0 prompts; applied to stamp)
- classifier (8 got a classifier, 16 got none)

## §5 verification
- discoverable_without_level: **0**
- Validations touched since the run started: **0**
- Batch rows incomplete or not discoverable: **0**
- Orphaned breakdown senses (corpus-wide): **0**
- Corpus: 39,720 zh rows discoverable. This is a moving subset.

## Classifiers
- 下线仪式: 场, 个
- 仪器表: 块, 个
- 光学仪器: 台, 件
- 仪队: 支
- 小酒馆: 家
- 壁灯: 盏, 个
- 天象仪: 台, 座
- 非负数: 个
- The other 16 words got none.

## Breakdown elaboration
- **Image notes:** 下线仪式, 半壁江山, 壁网球, 小赤壁, 德州仪器
- **Origin note:** 向壁虚造 (Xu Shen's charge that the texts found in Confucius's wall were forgeries)
- **Sound note:** 麦克唐纳
- **Repairs:**
  - 壁网球: the draft called jai alai "racket-style", which is wrong (it is played with a wicker basket). The repaired note was accepted.
  - 杂乱无章: the draft commented on the gloss (sense_correction). The repair answered null.
- **No note (17):** the rest.

## Items for human review
- **Breakdown-senses closest-label picks** (each has a reviewNote):
  - 仪征市: 征 → "to levy" (place name)
  - 张仪: 张 → "to open up / spread" (no surname label)
  - 德州仪器: 德 → "Germany" (德州 is a phonetic rendering of Texas)
  - 麦克唐纳: all four characters are phonetic; best-guess labels
  - 高唐县: place-name characters
  - 壁效应: 应 → "to answer / respond"
  - 下线仪式: 下 → "down"
- **Seg-audit splits:** 坏了, 顶上 (屋顶上 was re-segmented to 屋顶 + 上), 人们 (工人们 was re-segmented to 工人 + 们), 在台 and 总有 in the first sentences.
- **Segmentation not fixable by seg-audit:** 扬州 is split 扬/州 in 仪征市's second sentence.
- **Classifiers:** 非负数 个 and 下线仪式 场/个 are borderline.
