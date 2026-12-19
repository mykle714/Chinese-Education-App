# Oracle run 20261205T224723Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). The refresh scope (`--discoverable`) was skipped because another worker owns it.
- **Backup:** `/tmp/s34/det-20261205T224727Z-20261205T224723Z-shard3-new.sql.gz`. The `server/backups` copy is pruned by the next shard's backup (KEEP=1 is shared across shards).
- **Batch:** 总领馆, 肠毒素, 肠粉, 腹壁, 自行车馆, 茶馆, 镇雄, 雄安, 雄县, 雄长, 雄体, 雄黄, 馆, 香肠嘴, 体育场馆, 高雄, 一拍两散, 七嘴八舌, 七零八落, 三号木杆, 九零后, 亚松森, 亮光, 亮星, 亮灯
- **Result:**
  - All 25 promoted to `discoverable`, with difficulty 4–6.
  - Converged: the planner over this batch reports 0 prompts across 0 scripts.
  - Corpus count: 39,920 zh discoverable. This is a moving subset, because the backfill keeps adding rows.
- **Content-policy drops:** none.

## Scripts run (manifest order)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier (unblocked on re-plan), breakdown-senses, breakdown-elaboration, superposition-groups (2 new characters: 森, 舌).

## Review notes
- **Cluster review:**
  - 雄长: I assumed the reading zhǎng ("chief") over cháng.
  - 馆: the "hall / public building" and "shop / establishment" clusters could reasonably merge. One tiebreak call went to "shop / establishment" (茶馆).
- **SENSE SPLIT lines:** none. Orphaned breakdown senses, corpus-wide, after the round: 0.
- **Long-def reviewer rejections:** the first drafts for 亮星 and 亮灯 were rejected. Both were retried, and the chooser accepted the retries.
- **Superposition:** 森 uses its three natural 木 parts. 舌 is split into 千 + 口; 千 cannot be split further without leaving a lone stroke.

## Anomalies / design flaws
1. **The frequency score of 馆 is locked at 5.** `reconcileFrequencyScore` (`shared/lib/senseClusters.js`) sets the target to max(word, maxCluster) and can only raise scores. 馆 already had clusters from before this round, scored [5,3,2,1], so the word stays at 5 even though this round's authored score was 3. A stale high score can never come down through the pipeline. A fix would let a fresh frequency-score run lower the word score and rescale the default cluster.
2. **The segmenter splits proper nouns into single characters inside example sentences:**
   - 云南 → 云/南 (镇雄 sentence 1)
   - 昆明 → 昆/明 (镇雄 sentence 3)
   - 使馆 → 使/馆 (馆 sentence 3)

   The seg-audit prompt can only report segments to split, never characters to merge. The single characters were therefore tagged with their closest senses, and those taggings are poor (e.g. 明 = "bright"). The likely cause is that these words are missing from the segmenter's dictionary, or are not yet discoverable.
3. **Seg-audit split 万人 in 两万人.** The resulting segmentation is 两 / 万 / 人. Also split: 家的 in 他家的窗户.
4. **Toponym breakdown senses are guesses** (镇雄, 雄安, 雄县, 高雄, 亚松森). Each one carries a reviewNote saying so.

## Usage
weekly_all is at 69% at the end of the round (cap 85%). The five_hour reading is null.
