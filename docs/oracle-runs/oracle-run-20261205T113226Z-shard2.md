# Oracle run 20261205T113226Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T113231Z-20261205T113226Z-shard2-new.sql.gz` (taken at round start; the shared KEEP=1 may already have pruned it) |
| Batch | 一年半载, 上载, 不过如此, 干裂, 以此类推, 分裂, 加载, 半载, 原来如此, 反战抗议, 反抗, 名贵, 四分五裂, 因如此, 在此之际, 太康县, 镜像站点, 关东地震, 震动, 震感, 震源, 震音, 顺境, 领略, 马略卡 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,844 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 57% at end of round, no override |

## Promoted (id → difficulty)
一年半载 558→5 · 上载 1814→5 · 不过如此 2910→5 · 干裂 4486→5 · 以此类推 6478→5 · 分裂 13522→5 · 加载 15230→4 · 半载 16806→6 · 原来如此 17782→4 · 反战抗议 18242→6 · 反抗 18246→5 · 名贵 20190→5 · 四分五裂 23574→6 · 因如此 23910→5 · 在此之际 24798→6 · 太康县 28902→6 · 镜像站点 111514→6 · 关东地震 113038→6 · 震动 116118→5 · 震感 116130→6 · 震源 116142→6 · 震音 116154→6 · 顺境 117474→6 · 领略 117734→6 · 马略卡 119566→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level | done for every applicable row |
| frequency-score, cluster-definitions, long-definitions, longdef-citations | 25/25 each. Multi-cluster words: 分裂, 加载, 半载, 震动, 领略. No SENSE SPLIT or SENSE RENAMED lines. The reviewer rejected the first long definition for 在此之际 on register; the retry passed and the adjudicator picked the opus draft. Long definitions must be ASCII, so Kantō is written "Kanto". |
| example-sentences | 25 updated, 0 failed, 0 flagged. 半载's first sentences failed the script's checks and were rewritten. **Seg-audit fixes** (segments that straddled a word boundary): 个人 in 三个人/四个人 (以此类推 s2), 人们 in 工人们 (加载 s2), 多年 in 很多年 (领略 s2), 上学 in 历史课上学过 (关东地震 s3). |
| classifier | 2 words got one: 反战抗议 次/场, 镜像站点 个. The other 23 got `[]`. |
| breakdown-senses | 24 updated, 0 failed; 震源 was stamped at export. No character was left out of the assignments. |
| breakdown-elaboration | 9 notes, all accepted by the validator: 一年半载, 不过如此, 以此类推, 原来如此, 四分五裂, 关东地震, 震音, 顺境, 马略卡 (sound). The validator rejected 7 drafts: 上载, 加载, 名贵, 镜像站点, 震感 and 震源 restated the definition, and 领略's "outline" reading of 略 is speculative. The repair pass wrote no note for all 7. 9 more words got no note in the first pass. |
| superposition-groups | 0 prompts (all 51 characters were already current); apply was run and 25/25 word rows are complete |

## For a human to double-check
- **CLUSTER REVIEW:** 半载 (id=16806): the "half load" cluster is read zài (zai4), while "half a year" is zǎi.
- **SHORT GLOSS REVIEW:** 马略卡 (id=119566): "Mallorca or Majorca (island of Spain)" → "Mallorca"
- **BREAKDOWN SENSE REVIEW** (no exact candidate existed, so the closest was used):
  - 上载: 上
  - 不过如此: 过
  - 以此类推: 推 (means "to infer")
  - 半载: 载 (tagged "a year")
  - 原来如此: 来
  - 太康县: a place name, so literal senses were used
  - 领略: 略 (tagged "outline / summary"; uncertain)
  - 马略卡: a transliteration
- **Low sense scores:** 半载 "half load" scored 1. At the other end, 原来如此 scored 5.
