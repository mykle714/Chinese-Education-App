# Oracle run 20261208T044930Z — shard 1/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=1/4`, zh only. The discoverable refresh scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261208T041713Z-shard1-r0417d8.sql.gz`
- **Batch (25):** 工字钢, 序次, 从严, 从难从严, 情不自禁, 才艺秀, 排列次序, 数据网络, 有序化, 气候学, 气候变化, 清秀, 源程序, 满潮, 潮安区, 潮气, 潮流, 潮男, 潮解性, 潮阳区, 无线网络, 物候, 狗狗秀, 独秀, 监禁
- **Promoted:** 24 of 25.
- **Not promoted:** 监禁 is blocked on `backfill-breakdown-senses`. Neither 监 nor 禁 has `definitionClusters`, so this is the known all-unclustered stall. The planner leaves 1 prompt that will never stamp.

## Steps
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration and superposition-groups. superposition-groups had 0 prompts; it was applied to stamp.

- **classifier:** 7 nouns got a classifier: 工字钢 [根,条], 才艺秀 [场], 源程序 [段], 潮气 [股], 潮流 [股], 潮男 [个,位], 狗狗秀 [场].
- **breakdown-elaboration:** 13 notes written (all accepted by the validator), 12 words with no note.

## ⚠ Review lines
- ⚠ CLUSTER REVIEW 序次 (id=37973): Literary verb sense split off by register.
- ⚠ SHORT GLOSS REVIEW 序次 [to arrange in order]: "to arrange in serial order" → "to arrange in order"
- ⚠ BREAKDOWN SENSE REVIEW 清秀: 清: 清秀 'delicate and pretty'; 'pure' sense closest
- ⚠ BREAKDOWN SENSE REVIEW 潮安区: 安: place-name element 潮安; 'safe / peaceful' is the literal reading
- ⚠ BREAKDOWN SENSE REVIEW 无线网络: 络: from 网络 'network'

## Notes
- **Pinyin:** an 'ou' tone-mark misplacement (hoù instead of hòu) came up for 气候学, 气候变化 and 物候. The stored `numberedPinyin` is correct (hou4) for all three.
- **Long definitions:** 独秀's draft cited 一枝独秀, an idiom containing the headword. The reviewer rejected it and the retry passed. 物候's definition is compressed.
- **Example sentences:** 2 flagged, 2 repaired. 从严 #1 → 学校决定对这次考试作弊的事从严处理。 and 独秀 #0 → 他的表演在这次比赛中独秀全场。 Segment exceptions were stored on 5 of 69 audited sentences.
- **Segmentation audit miss:** 才能 straddles the boundary in 渔船要等到满潮才能进港, but the audit answered `[]`, so no exception was stored.
- **Forced sense:** 一家 in 他在潮阳区开了一家小饭馆 had no fitting cluster, so it was tagged num/3 ("a school or group").
- **Content policy:** no slurs or explicit content; nothing excluded.

## Verification
- Promoted rows with a null enrichment column: 0
- `discoverable_without_level` (corpus-wide): 0
- Validations on batch rows: 0
- Cross-row drift: none reported by the planner.
- Final planner run: 1 prompt across 1 script (监禁 breakdown-senses stall, expected).
