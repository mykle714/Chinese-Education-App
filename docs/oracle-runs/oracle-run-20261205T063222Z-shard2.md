# Oracle run 20261205T063222Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation; no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T063226Z-20261205T063222Z-shard2-new.sql.gz` (taken at round start; **already pruned** by the shared KEEP=1 at report time) |
| Batch | 初, 初中生, 移开, 节节败退, 细磨刀石, 绿泥石, 若有若无, 若然, 落败, 兰若, 视若路人, 设若, 试爆, 谈笑自若, 转败为胜, 转移, 云泥之别, 高考移民, 鬼混, 鱼龙混杂, 凤台县, 凤山县, 凤眼, 凤头雀莺, 黑喉山雀 |
| Content-policy drops | none |
| Promote | 25 considered, 25 promoted, 0 not ready |
| Corpus | 38,352 / 114,701 zh rows discoverable. This is a moving subset: the backfill is still in progress and other shards are promoting. |
| Usage | weekly_all 51% at preflight (resets 2026-12-07T01:00Z), no override |

## Promoted (id → difficulty)
初 13782→3 · 初中生 13786→3 · 移开 80778→4 · 节节败退 82678→6 · 细磨刀石 84526→6 · 绿泥石 85306→6 · 若有若无 92630→6 · 若然 92634→6 · 落败 94054→5 · 兰若 95722→6 · 视若路人 98894→6 · 设若 99690→6 · 试爆 99946→6 · 谈笑自若 100662→6 · 转败为胜 105506→6 · 转移 105542→4 · 云泥之别 115630→6 · 高考移民 120750→6 · 鬼混 121126→6 · 鱼龙混杂 121350→6 · 凤台县 121754→6 · 凤山县 121762→6 · 凤眼 121778→6 · 凤头雀莺 121790→6 · 黑喉山雀 122942→6

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. No nulls in `partsOfSpeech`, `longDefinition`, `exampleSentences`, `frequencyScore` or `difficulty`, and no null multi-char `breakdown`.
- Orphaned-sense drift: **0**

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| cluster-definitions | done. 初 got 3 clusters and 转移 got 3 (see the review lines below) |
| long-definitions + citations | done; citations had 0 prompts and were stamped |
| example-sentences | 25/25; 0 flagged. 移开's sentence was rewritten so it avoids the split form 移不开: 你能把车【移开】一点吗？我出不去了。 **Seg-audit fixes** (5 straddling segments): 得很 (磨得很快), 个人 (两个人), 手表 (对手表示), 要不 (只要不放弃), 都会 (每年都会) |
| classifier | 25 updated; 8 got a classifier: 初中生 个/名, 细磨刀石 块, 兰若 座, 试爆 次, 高考移民 个/名, 凤眼 双, 凤头雀莺 只, 黑喉山雀 只 |
| breakdown-senses | 24 updated, 0 failed |
| breakdown-elaboration | 11 notes accepted by the validator: 节节败退, 绿泥石, 若有若无, 兰若 (kind sound, aranya), 视若路人, 谈笑自若, 云泥之别, 高考移民, 鱼龙混杂, 凤眼, 凤头雀莺. The other 13 got no note. |
| superposition-groups | 0 prompts; apply was run and 24/24 rows are complete |

## For a human to double-check
- **Readings (A1.5):** cedict's primary readings are kept for two words, but the standard readings differ:
  - 转败为胜: cedict has zhuàn; standard is zhuǎn.
  - 细磨刀石: cedict has mò; standard 磨刀石 is mó.
- **CLUSTER REVIEW:**
  - 初: 'first' (初次) was split from 'basic'/'junior' (初级, 初中); the two could merge.
  - 细磨刀石: the mo4 reading (above).
  - 落败: 'to fall behind' was kept with the defeat sense; it could be its own sense.
  - 转败为胜: the zhuan4 reading (above).
  - 鱼龙混杂: chengyu, pos adjective (predicative).
- **SHORT GLOSS REVIEW** lines were self-flagged on 节节败退, 细磨刀石, 兰若, 谈笑自若, 转败为胜, 云泥之别, 高考移民, 鱼龙混杂, 凤台县, 凤山县, 凤眼, 凤头雀莺 and 黑喉山雀. These were mostly cedict glosses compressed to a short dd.
- **Word forms:** 节节败退's gerund came out as "keeping losing", which is awkward.
- **BREAKDOWN SENSE REVIEW:**
  - 兰若: 兰 and 若 are phonetic (a transliteration of aranya). No candidate fits, so 兰 shows the fallback "orchid".
  - 落败: 落 was tagged "to fall / drop"; "to fall behind" is also plausible.
  - 鬼混: 鬼 is a pejorative intensifier; it was tagged "ghost / spirit".
- **Single-character segmentation splits** in example sentences that the seg audit cannot fix:
  - 广西 → 广 西
  - 青海 → 青 海
  - 合肥 → 合 肥 (tagged without a sense)
  - 初级 / 初次 → 初 + 级/次. These are acceptable, because 初 is the target.
