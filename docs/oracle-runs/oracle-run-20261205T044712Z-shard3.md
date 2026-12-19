# Oracle run 2026-12-05T04:47:12Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--new --shard=3/4`. It reports `0 prompt(s) total across 0 script(s)`. The run is not parked.
- **Budget:** weekly_all was 49% at the start and 50% (49.5%) at the end; it resets 2026-12-07T01:00Z. The endpoint returned no five_hour/session window. I completed one round.
- **Backup:** `server/backups/det-20261205T044715Z-shard3-4.sql.gz`. Restore: `gunzip -c <file> | psql …` (see `backup-det.sh`).
- **§5:**
  - All 24 rows were promoted, and all 24 have non-null POS, long definition, example sentences, frequency score and breakdown.
  - Discoverable rows without a level: 0.
  - Validations rows on batch ids: 0.
  - Orphaned breakdown senses, corpus-wide: 0.
  - Corpus count is 38,205 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops.
- **Excluded from the batch:** 初探 (13811), the carried-over structural residual. Neither 初 nor 探 is clustered, so breakdown-senses can never stamp it. See `oracle-run-20261205T034718Z-shard3.md`.

## Promoted (24): id, difficulty

| Word | id | Diff. | Word | id | Diff. |
|---|---|---|---|---|---|
| 上年纪 | 1651 | 5 | 薄面 | 95007 | 6 |
| 世纪 | 3059 | 4 | 赤城县 | 103139 | 6 |
| 中世纪 | 3219 | 5 | 赤子 | 103143 | 6 |
| 人像 | 5659 | 5 | 赤水市 | 103159 | 6 |
| 佛像 | 7339 | 5 | 赤眉 | 103163 | 6 |
| 像元 | 9967 | 6 | 赤脚医生 | 103175 | 6 |
| 像片 | 9971 | 5 | 赤卫军 | 103183 | 6 |
| 薄层 | 94971 | 6 | 赤身 | 103195 | 6 |
| 薄待 | 94975 | 6 | 足赤 | 103843 | 6 |
| 薄暗 | 94979 | 6 | 达鲁花赤 | 107795 | 6 |
| 薄油层 | 94983 | 6 | 金属薄片 | 110095 | 6 |
| 薄片 | 94987 | 5 | | | |
| 薄礼 | 94991 | 6 | | | |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | Converged |
| cluster-definitions | Updated 24 (review flags below) |
| long-definitions | Updated 24 |
| longdef-citations | 0 prompts, stamped |
| example-sentences | Converged. The reviewer rejected 金属薄片 #0 (他用金属薄片把剩菜包起来: leftovers are wrapped in 锡纸/铝箔, not "metal sheet"). The retry was 工人把一块【金属薄片】装在机器里面。, which was accepted. This chain needed two extra apply passes (seg-audit, then tagger) |
| classifier | Updated 24. 13 got a classifier: 世纪 个; 人像 幅/张/尊; 佛像 尊/座; 像元 个; 像片 张; 薄层 层; 薄油层 层; 薄片 片/张; 薄礼 份; 赤脚医生 名/个/位; 赤卫军 支; 达鲁花赤 名/位; 金属薄片 片/张/块 |
| breakdown senses | 24 updated, 6 review notes (below) |
| breakdown elaboration | 24 drafts. 10 were null from the start. 14 notes went to the validator. It accepted 12 and rejected 2: 中世纪 (wrong_literal_translation, "Middle era" dropped a character; repaired to "Middle age era") and 赤身 (sense_correction; repaired to null). Final count: 14 notes, 10 null |
| superposition | 0 prompts (all 36 characters already current). Stamped 24/24 |

## Cluster review flags (paraphrased)
- 中世纪: the noun and adjective readings ("the Middle Ages" / "medieval") were kept together.
- 薄待: the POS is a guess (verb + noun).
- 薄暗: the bó reading is assumed.
- 金属薄片: the "Taiwan pr." note sits in the word's only cluster.
- 薄层 and 薄片 were split into technical senses. 赤子 has 2 senses (newborn / the people).

## Flags for a human
- **The 薄 gloss is "cold in manner" on every 薄 compound.** That gloss is wrong for 薄层, 薄片, 薄油层, 金属薄片 and 薄礼 (thin / meager), and for 薄暗 (approaching). The breakdown-senses prompt never offered 薄 as a candidate, so 薄 is probably still a single-character row with no `definitionClusters`, and its breakdown gloss falls back to a minor sense. Re-cluster 薄 to fix it. 赤 also shows the bare gloss "red" with no sense, including in 赤身 / 赤脚医生, where it means "bare".
- **Breakdown-senses review notes:**
  - 像元: 元 tagged "constituent part", meaning "pixel = picture element".
  - 像片: 片 tagged "thin flat piece / slice".
  - 赤水市: 水 tagged "...River (name suffix)".
  - 赤脚医生: 生 tagged "student". No candidate means "practitioner".
  - 达鲁花赤: a phonetic transliteration of darughachi. 达 and 花 carry nominal senses.
- **薄面:** the cedict sense "blushing face" is probably a source error. A sentence for it was still accepted.
- **足赤:** the example sentence uses the idiom 金无足赤, which contains the headword. That is allowed in sentences; the ban covers long definitions only.
- **Seg-audit splits:** 十一, 卫星图, 多年, 结了, 得很, 人们, 上都.

## Sample content
- **赤脚医生, long definition:** "A farmer with basic medical training who gave simple care in rural China. They were common in the 1960s and 1970s. The name comes from farmers working barefoot in rice fields."
- **薄礼:** "A modest way to refer to a gift you are giving, making it sound small even if it is not."
- **Elaboration, 赤眉:** “Red eyebrows”: the rebels dyed their eyebrows red to tell friend from foe in battle.
- **Elaboration, 薄面:** “Thin face”: your own modest standing, humbly offered as a reason to grant a favor.
