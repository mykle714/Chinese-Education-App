# Oracle run 20261208T174710Z — shard 3/4 (zh, NEW worker)

- **Backup:** `server/backups/det-20261208T174711Z-shard3-20261208T1747.sql.gz`
- **Scope:** `oracle-plan.js --new --shard=3/4` (zh only; the §3 refresh is skipped for this worker role)
- **Batch (25):** 版税, 宿敌, 宿根, 宿处, 平滑肌, 引以为荣, 徒刑, 徒呼负负, 徒手画, 徒步, 徒然, 得荣县, 心宿二, 心肌炎, 拳, 拳手, 拳击, 拳击选手, 拳王, 拳头, 教徒, 新荣区, 新丰县, 旋前肌, 梁园区
- **Dropped:** none. No content-policy concerns.

## Steps
| Step | Result |
|---|---|
| numbered-pinyin → frequency-score | applied |
| cluster-definitions | 25 applied. SENSE RENAMED 拳 "boxing" → "boxing (martial art)", carried forward to 2 sentence tags and 1 breakdown row. CLUSTER REVIEW on 教徒 (disciple kept with the believer sense) and 拳头 (flagship/core kept as one cluster) |
| long-definitions, longdef-citations | 25 applied, all first drafts accepted. Citations: 0 prompts; apply was run to stamp |
| example-sentences | 23 updated (版税 was already done), 3 sentences each. The reviewer rejected 3 drafts, all rewritten: 引以为荣 #0, 教徒 #0, 拳头 #2. Seg-audit splits reported: 种花, 完了, 得了, 在台, 相看, 成了, 都会 (twice) |
| classifier | Became applicable after POS. 24 applied: 9 with a measure word, 15 without |
| breakdown-senses | 23 updated; 版税 is still stalled |
| breakdown-elaboration | 10 notes. Image: 宿根, 引以为荣, 徒呼负负, 徒手画, 徒步, 心宿二, 旋前肌. Origin: 徒刑, 梁园区. Sound: 得荣县. The rest are null. The validator accepted all 10 |
| superposition | 0 prompts (37 characters already current); apply was run |

## Review lines
- ⚠ BREAKDOWN SENSE REVIEW, cases where the nearest label was used:
  - 宿根 宿 "former / old" (perennial)
  - 引以为荣 引 "to cite as evidence" (no "to take/regard" sense)
  - 徒呼负负 负 "to betray"
  - 得荣县 得 (phonetic transliteration)
  - 心宿二 心 (the Heart lunar mansion)
- The segmenter split 四川 and 广东 into single characters in the 得荣县 and 新丰县 sentences. The tagger can't merge segments, so I tagged them literally.
- 徒 has no clusters, so it shows "(bound form) disciple" in every 徒- breakdown (徒步/徒然/徒刑…). This is a data gap: it needs "on foot / bare / merely / in vain / convict labor" senses. 梁 shows "Later Liang Dynasty", which is wrong for 梁园区.

## Convergence & promotion
- The planner re-run over the batch returned 1 prompt across 1 script: `backfill-breakdown-senses --words=版税`. This is the known all-unclustered stall (版 and 税 have no clusters), so I did not loop on it.
- `promote-discoverable.js --apply`: Considered 25 | Promoted 24 | Not ready 1 (版税)

## Verification (§5)
- Validations touched: 0
- discoverable_without_level: 0
- Cross-row drift: none reported by the planner
- Corpus discoverable: 45103 (a moving subset)

## Samples
- 徒刑 long def: "A punishment by a court that locks a person up for a set time…"
- 梁园区 elab: "“Liang garden district”: named for a famous Han-era garden the Prince of Liang built here."

## Usage at end
- weekly_all 46% (resets 2026-12-14T01:00Z), five_hour not reported, so not parked.
