# Oracle run 20261205T133218Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T133218Z-20261205T133218Z-shard2-new.sql.gz` (taken at round start; it has since been pruned by shard 0's backup `det-20261205T140212Z-shard0-refresh.sql.gz`, because the shared KEEP=1) |
| Batch | 抗病毒, 抗礼, 抗菌, 抗药性, 抗体, 文以载道, 文康活动, 断裂模数, 早生贵子, 权贵, 此致, 此际, 水力压裂, 永康市, 沉住气, 沉得住气, 沉没, 沉积岩, 沉落, 沙瓦玛, 沙鼠, 浮沉, 深沉, 滑鼠手, 爆裂 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 39,039 / 114,701 zh rows discoverable (it was 38,941 at the previous shard-2 round). This is a moving subset: other shards are also promoting. |
| Usage | weekly_all 59% at both start and end of the round, no override |

## Promoted (id → difficulty)
抗病毒 45250→5 · 抗礼 45254→6 · 抗菌 45262→5 · 抗药性 45266→6 · 抗体 45278→5 · 文以载道 50886→6 · 文康活动 50954→6 · 断裂模数 51750→6 · 早生贵子 52334→6 · 权贵 59442→6 · 此致 60082→5 · 此际 60094→6 · 水力压裂 61726→6 · 永康市 62054→6 · 沉住气 62562→5 · 沉得住气 62566→5 · 沉没 62570→5 · 沉积岩 62590→6 · 沉落 62598→6 · 沙瓦玛 62866→5 · 沙鼠 62910→6 · 浮沉 64606→6 · 深沉 65594→5 · 滑鼠手 66882→6 · 爆裂 70534→5

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Orphaned breakdown senses, corpus-wide: **0** (no rise)
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore`, `breakdown`, `classifier` or `difficulty`.

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level | done for every applicable row |
| frequency-score | Scores: 4 for 沉住气 and 沉得住气. 3 for 抗病毒, 抗菌, 抗药性, 抗体, 早生贵子, 沉没, 浮沉, 深沉 and 爆裂. 1 for 抗礼, 文以载道, 断裂模数 and 此际. Every other word scored 2. |
| cluster-definitions, long-definitions, longdef-citations | 25/25 each. Multi-cluster words: 此际 (2), 浮沉 (2) and 深沉 (3). The 抗病毒 long definition was revised after review. longdef-citations captured 0 prompts; apply was run and it stamped. No SENSE SPLIT or SENSE RENAMED lines. |
| example-sentences | 25 updated (23, then 2 more on the final link). **Rewrites** (audit-rejected sentences): 抗礼 → 两国实力相当，足以与对方【抗礼】。, and 此致 → 信的最后，他按格式写上了“【此致】敬礼”。 The validator accepted both. **Seg-audit fixes** (segments that straddled a word boundary): 都会, 家小 (这家小公司), 进水/到底 (掉进水里…沉落到底), 有了 (已经有了), 多年 (很多年前), 个人 (这个人), 总有 (人生总有浮沉), 才能 (怎么做才能). |
| breakdown-senses | 25/25. No character was left out of the assignments. Self-flagged nearest-candidate picks: 抗礼 (抗 "on a par"), 抗体 (体), 文康活动 (活/动), 断裂模数 (模), 永康市 (康, place name), 沉得住气 (得, potential infix), 沙瓦玛 (沙, phonetic). |
| breakdown-elaboration | 13 notes, all accepted by the validator. **Sound:** 沙瓦玛. **Image:** 抗病毒, 抗礼, 抗体, 早生贵子, 此致, 永康市, 沉住气, 沉得住气, 沙鼠, 浮沉, 滑鼠手. **Origin:** 文以载道. The validator rejected 文康活动 (康 is 康乐 "recreation", not "health") and 断裂模数 (模数 is "modulus"); both were repaired to no note. The other 10 words got no note. |
| classifier | 4 words got one: 抗体 种/个, 沉积岩 块/种, 沙瓦玛 个/份, 沙鼠 只. The other 21 got `[]`. As in earlier rounds, the classifier step showed up only on the convergence re-run (14 words planned), but its export covered all 25 rows. |
| superposition-groups | 0 prompts (all 49 characters were already current); apply was run and 25/25 word rows are complete |

## For a human to double-check
- **此际 (id 60094):** the CEDICT gloss "as a result" is dubious. The word means "at this moment / on this occasion". One of its example sentences translates 此际 as "as a result", following the gloss.
- **断裂模数 (id 51750):** the source gloss "modulus rupture" is garbled; it should read "modulus of rupture".
- **抗礼 (id 45254):** almost never used outside the idiom 分庭抗礼. Shipping it on its own is borderline.
- **CLUSTER REVIEW flags:** 抗礼, 文以载道, 文康活动, 此际, 深沉.
- **Self-flagged breakdown-sense picks:** listed in the breakdown-senses row above.
