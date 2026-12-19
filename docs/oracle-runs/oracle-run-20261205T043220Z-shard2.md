# Oracle run 20261205T043220Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T043220Z-20261205T043220Z-shard2-new.sql.gz`, taken at round start. It had **already been pruned** (KEEP=1 shared across shards) when this report was written. |
| Batch | 探头探脑, 败光, 败子回头, 败德, 败火, 败露, 星移斗转, 果若, 水泥, 水磨石, 泥, 泥古, 泥守, 泥巴, 泥沙, 消磨, 混, 混事, 混元, 混合毒剂, 混成词, 混日子, 混为一谈, 混蒙, 混血儿 |
| A1.5 reading check | passed |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 38,181 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress and other shards are promoting too. |
| Content-policy drops | none |
| Usage | weekly_all was at 49.3% (shown as 50%) at the end, resetting 2026-12-07T01:00Z, with no override set. The five-hour window is not reported (null). |

## Promoted (id → difficulty)
探头探脑 47478→6 · 败光 50294→6 · 败子回头 50298→6 · 败德 50302→6 · 败火 50306→6 · 败露 50318→5 · 星移斗转 52774→6 · 果若 56342→6 · 水泥 61822→4 · 水磨石 61890→6 · 泥 63638→4 · 泥古 63642→6 · 泥守 63650→6 · 泥巴 63654→5 · 泥沙 63658→6 · 消磨 65078→6 · 混 65674→4 · 混事 65678→6 · 混元 65682→6 · 混合毒剂 65694→6 · 混成词 65706→6 · 混日子 65710→5 · 混为一谈 65722→6 · 混蒙 65726→6 · 混血儿 65734→5

## §5 verification
- Validated rows overwritten: **0** (no `validations` rows created since the round started).
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `definitionClusters`, `numberedPinyin` or `difficulty`. The only null `breakdown` values are on 泥 and 混, which is correct because they are single characters.
- Orphaned-sense drift: **0**. No SENSE SPLIT lines appeared.

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| clusters | done. The multi-sense words are 泥, 消磨, 混 and 混元. No SENSE SPLIT. |
| long-definitions + citations | done; converged. Before acceptance I cut one draft that was over the cap, removed register comments, and removed a sentence that cited an idiom containing the headword. |
| example-sentences | 25/25; converged. Extra sense sentences: 泥 "restrained" (做事要灵活，不能【泥】于旧的规矩。) and 混 adjective (这个人太【混】了，什么危险的事都敢做。). **Seg-audit fixes** (re-split correctly each time): 个人 ×2, 真是, 人们, 经过, 家的, 天和. 小人 in 孩子们用泥捏了一个小人 was tagged with the sense omitted, because no candidate sense fit. |
| classifier | 25 updated. 5 have a classifier: 水泥 袋/吨; 水磨石 块; 泥巴 团/块; 混血儿 个/名; 混成词 个. |
| breakdown-senses | 23 updated, 0 failed |
| breakdown-elaboration | 17 notes, all accepted by the validator: 探头探脑, 败光, 败子回头, 败火, 败露, 星移斗转, 水泥, 水磨石, 泥古, 泥守, 消磨, 混事, 混元, 混日子, 混为一谈, 混蒙, 混血儿. The other 6 got no note: 败德, 果若, 泥巴, 泥沙, 混合毒剂, 混成词 (transparent compounds, a suffix, or a function word). |
| superposition-groups | 0 prompts; apply run, 23/23 complete |

## For a human to double-check
- **Breakdown-senses REVIEW:**
  - 败 was tagged "to damage / wither" in 败光, 败子回头, 败德 and 败火, and "to lose" in 败露. The nearest labels were used.
  - 星移斗转: 斗 here is the Big Dipper, but 斗's clusters have no Dipper sense. The placeholder "to fight / struggle" was used, and it is **wrong**. Re-cluster 斗 to add a dǒu "Dipper / measure" sense.
  - 混元: 混 → "to mix".
  - 混为一谈: 为 → "to become".
  - 混蒙: 混 → "to pass for".
