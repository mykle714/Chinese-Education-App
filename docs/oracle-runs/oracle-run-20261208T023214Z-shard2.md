# Oracle run 20261208T023214Z — shard 2/4, NEW (zh)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The --discoverable scope was skipped (NEW-role worker).
- **Backup:** `server/backups/det-20261208T023218Z-20261208T023214Z-shard2-new.sql.gz`
- **Batch (25):** 热缩管, 狂乱, 狂战士, 狂牛病, 狂言, 狂野, 班图斯坦, 甘井子区, 皮鞋油, 监守, 监察局, 监测, 监理, 监管, 监听, 监视孔, 监护权, 直接宾语, 直脚鞋, 礼宾部, 笔墨, 约坦, 紧缩, 缩印本, 缩小模型
- **Content policy (§3c):** no drops.
- **Result:** the planner converged at 0 prompts across 0 scripts. **25/25 promoted**, 0 not ready.

## Steps
All manifest steps ran export → oracle answer → apply in planner order:
- numbered-pinyin, dictionary-breakdown, process-definitions-array, POS, word-forms, hsk-level, frequency-score
- cluster-definitions, long-definitions, longdef-citations (the apply stamped all 25)
- example-sentences, breakdown-senses, breakdown-elaboration
- superposition-groups (0 prompts; the apply stamped 25/25)

Classifier only became applicable after POS landed; the re-plan named it for 20 nouns.

## Review items
- **Short-gloss reviews:** 热缩管, 狂战士, 甘井子区, 直接宾语, 直脚鞋, 礼宾部, 约坦, 缩印本.
- **CLUSTER REVIEW:** 甘井子区 (the zi reading) and 监理. No SENSE RENAMED or SENSE SPLIT lines were printed.
- **Long-def:** the reviewer rejected 监守 for citing the chengyu 监守自盗, which contains the headword. The retry won the adjudication.
- **Example sentences:**
  - The reviewer accepted all 75 sentences.
  - The seg-audit flagged 他用, 得很, 报到 (举报到), 大国 (犹大国), 说中 (传说中), 完了 (用完了), 个人 (两个人), 地上 (工地上) and 叫声 (尖叫声).
  - Caveat: the segmenter splits the transliterations 大连 → 大/连 and 乌西雅 → 乌/西/雅. Those segments were tagged with the nearest sense.
  - Caveat: 传说中 was re-split as 传说 + 中的, which is still imperfect.
- **Classifiers:**
  - 热缩管 根/段, 狂战士 名/个, 班图斯坦 个, 皮鞋油 盒/管, 监察局 个, 监理 名/位, 监视孔 个, 直接宾语 个, 直脚鞋 双/只, 礼宾部 个, 缩印本 本/部, 缩小模型 个/件.
  - The rest got [].
- **Breakdown-senses (reviewNotes):**
  - The phonetic characters in 班图斯坦 (班/图/坦) and 约坦 (约/坦) got the nearest literal label.
  - 甘/井 in 甘井子区 are place-name elements.
  - 直/接 in 直接宾语 map to "direct".
  - 本 in 缩印本 is a volume.
- **Breakdown-elaboration:**
  - Image notes: 狂战士, 狂言 (Japanese kyōgen), 直接宾语 (subject as host, object as guest), 直脚鞋, 笔墨, 缩印本.
  - Sound notes: 班图斯坦, 约坦.
  - The other 17 are null.
  - ⚠ The validator flagged 缩印本's first draft for a factual_error (the unsupported claim "cheaper"). The retry was accepted, and a BREAKDOWN ELABORATION REVIEW line was printed.

## Verification
- `discoverable_without_level` = 0.
- In the batch: 25 discoverable, and 0 NULL longDefinition, exampleSentences(<3), definitionClusters, partsOfSpeech or frequencyScore. All 25 rows are oracle-stamped.
- 25/25 have a non-null classifier. No breakdown NULLs.
- Usage at the end: weekly_all 27%.
