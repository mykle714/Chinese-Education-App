# Oracle run 20261204T063243Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so `--discoverable` was not run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T063243Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 体彩, 黑旋风, 鼻, 鼻塞, 鼻托, 鼻水, 鼻炎, 鼻牛儿, 鼻病毒, 鼻音, 主题, 主题歌, 人才外流, 以礼相待, 假面具, 偏才, 具, 具有, 具象, 具体问题, 出难题, 切莫, 别具一格, 品题, 多才
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 36,014 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 26% at the end; no five_hour window reported |

## Promoted (id · level)
主题 4018 L5 · 主题歌 4022 L5 · 人才外流 5766 L6 · 以礼相待 6494 L6 · 假面具 9010 L6 · 偏才 9074 L6 · 具 12186 L5 · 具有 12190 L4 · 具象 12194 L6 · 具体问题 12198 L5 · 出难题 13250 L5 · 切莫 13646 L6 · 别具一格 13878 L6 · 品题 21442 L6 · 多才 27210 L6 · 体彩 120382 L6 · 黑旋风 122994 L6 · 鼻 123550 L4 · 鼻塞 123558 L5 · 鼻托 123566 L6 · 鼻水 123570 L5 · 鼻炎 123574 L5 · 鼻牛儿 123578 L6 · 鼻病毒 123582 L6 · 鼻音 123594 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, POS, word-forms, hsk, frequency-score | done |
| cluster-definitions, long-definitions | 25/25 each. 黑旋风's long definition was shortened to fit under 200 characters. 切莫's was revised |
| longdef-citations | stamped 25 |
| example-sentences | 25/25. The reviewer rejected two unnatural bare-鼻 sentences. Both were repaired ("戴口罩时要遮住口和鼻。" and "眼、耳、口、鼻都是人体重要的器官。") and then accepted. Segmentation-audit splits: 住口 and 下滑. The "人才" audit on 具有's sentence did not take effect, so 人/才能 was left and 才能 was tagged as an adverb |
| classifier | 主题歌 [首], 假面具 [副, 张], 体彩 [注, 张], 鼻托 [对], 鼻牛儿 [块]; all others `[]` |
| breakdown-senses | 22 updated |
| breakdown-elaboration | 11 notes and 12 null. 黑旋风 is an origin note (Li Kui, Water Margin). 以礼相待's draft was rejected (invented "host" image) and repaired |
| superposition-groups | 0 prompts (all 42 characters already current); applied, 23/23 rows complete |

## Flags for human review
- **SHORT GLOSS:** 鼻病毒 (123582): "rhinovirus (common cold virus)" was shortened to "rhinovirus". 具 (12186): the classifier gloss is now "classifier for corpses".
- **CLUSTER REVIEW:** 假面具 (9010): figurative "false front" was split from the literal mask. 具 (12186): "tool" and "talent" are bound-morpheme senses only, and "to state" is literary. 具's POS is [classifier, verb] with the classifier ranked first. 鼻塞's POS is [verb, noun].
- **TAGGER COMPROMISES:**
  - 注 (lottery-bet classifier) had no matching sense; it was tagged "to put on record; to register".
  - 感冒 used as a verb was tagged with the noun sense "common cold".
  - 具有's sentence 3 keeps a bad 人/才能 segmentation ("只有…的人才能申请").
- **BREAKDOWN SENSE REVIEW:**
  - 偏 in 偏才 was tagged "to deviate" (closest to "one-sided").
  - 体 in 具体问题 was tagged "substance / system".
  - 题 in 品题 was tagged "to mention".
  - 体 in 体彩 (short for 体育) was tagged "body".
  - 牛 in 鼻牛儿 was given its literal "cattle / ox".
