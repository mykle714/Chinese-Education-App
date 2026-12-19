# Oracle run 20261205T163212Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 刑案, 刑网, 勒紧, 千佛洞, 印把子, 反智, 受寒, 吃紧, 埃, 埃利斯岛, 埃及, 埃及豆, 埃布罗, 埃德蒙, 埃拉特, 埃尔金, 埃米尔, 太祖, 定刑, 家祖, 容祖儿, 寒, 寒微, 寒酸, 寒食 |
| Backup | `server/backups/det-20261205T163212Z-20261205T163212Z-shard2-new.sql.gz` (taken at round start; since pruned by shard 0's `det-20261205T170212Z-shard0-refresh.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 63% (62.3%), resets 2026-12-07 01:00 UTC |

## Steps run
- A1.5 pronunciation fixes: the 埃 family "ai" → "āi" on 8 rows; 埃及豆 "doù" → "dòu"; 受寒 "shoù" → "shòu".
- Enrichment, in manifest order: process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score (25), cluster-definitions, long-definitions (25, reviewer chain), longdef-citations (nothing to translate), example-sentences (25/25: generate → reviewer → retry → seg-audit → tagger links), classifier (6 with a classifier, 19 without), breakdown-senses (23/23), breakdown-elaboration (23), superposition-groups (0 prompts; applied to stamp; 40 characters were already current).

## Levels
| Level | Words |
|---|---|
| HSK4 | 埃及, 寒 |
| HSK5 | 勒紧, 受寒, 吃紧, 埃及豆, 寒酸 |
| HSK6 | all the rest |

## §5 verification
- Validations overwritten since the run started: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **0** (no rise)
- Null required fields in the batch: **0**. 埃 and 寒 have no `breakdown`, which is expected: that step applies only to multi-character words.
- Corpus: 39,328 zh rows discoverable (a moving subset of 114,701)

## Long definitions
- 25 written. Two went to a retry, and option B won both: 埃 (the dust sense) and 寒食 (Qingming).
- 埃尔金's 8th-Earl long definition correctly names the Old **Summer** Palace. The cedict gloss says "Old Winter Palace", which is wrong.

## Example sentences
- The reviewer rejected 寒 sentences 0 (天气越来越寒) and 1 (他家里很寒). Their replacements were accepted:
  - 天【寒】，出门记得多穿点衣服。(cold)
  - 他出身【寒】门，小时候常常吃不饱。(poor)
- In 他出身寒门, the tagger answer left 吃 with no sense index (a spec miscount), and the script accepted it. Spot-check that sentence's senseDict.

## Breakdown elaboration
- Notes:
  - Image: 刑网, 千佛洞, 印把子, 吃紧, 埃及豆, 太祖, 家祖, 寒微, 寒酸, 寒食.
  - Sound: 埃利斯岛, 埃及, 埃布罗, 埃德蒙, 埃拉特, 埃尔金, 埃米尔.
  - No note: 刑案, 勒紧, 反智, 受寒, 定刑, 容祖儿.
- The validator rejected the first 寒食 draft, which told the Jie Zitui legend as fact (folk_etymology). The repair only describes the no-fire custom, and the validator accepted it.

## Items for human review
- **Cluster review flags:** 埃, 寒, 寒酸, 寒食.
- **Weak cluster headline:** 埃尔金's 7th-Earl cluster reads "Thomas Bruce, Elgin".
- **Segmentation audit:** splits were reported for 海边 (埃拉特), 之一 (埃), 一个 (太祖), 多年 (千佛洞), 要犯 (刑网), 月钱 (勒紧) and 会考 (定刑).
- **Breakdown-senses review notes:**
  - The phonetic characters in transliterations have no phonetic cluster: 利, 及, 布, 罗, 德, 蒙, 拉, 特, 尔, 金, 米.
  - 容 and 儿 in 容祖儿 are a surname and a given-name character.
  - 吃 in 吃紧; 酸 in 寒酸 (the pedantic-scholar sense).
- **Pinyin left defective by earlier shards:** 奥康内尔, 阿斯利康, 恩格尔.
