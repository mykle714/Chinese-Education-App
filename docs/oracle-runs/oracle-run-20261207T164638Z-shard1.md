# Oracle run 20261207T164638Z — shard 1/4 (zh, NEW worker)

- **Started:** 2026-12-07T16:17Z · **Scope:** `--new --shard=1/4`, zh only (refresh scope owned by another worker)
- **Backup:** `server/backups/det-20261207T161713Z-shard1-r1617d7.sql.gz`
- **Batch (25):** 金曲奖,银质奖,错峰,锅子,锅烧意面,锅盖,铁峰,开卷有益,双峰镇,革出教门,革职,革兰阳,革除,顶峰,显怀,显示卡,显赫,余缺,马赫,高峰,龙胆紫,一日三餐,三湾,三色猫,下龙湾
- **Result:** 25/25 promoted discoverable (planner re-run: 0 prompts across 0 scripts). Usage at end: weekly_all 16% (start 15%).
- **Content-policy drops:** none.

## Steps run
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk-level → frequency-score → cluster-definitions → long-definitions → longdef-citations → example-sentences → classifier → breakdown-senses → breakdown-elaboration → superposition-groups (湾).

## Review flags
- **CLUSTER REVIEW:** 锅子 — hotpot split "could merge"; 顶峰 — "masterpiece" is a rare gloss.
- **BREAKDOWN SENSE REVIEW:** 铁峰; 革兰阳 (兰 phonetic); 马赫 (马 phonetic); 龙胆紫.
- **Example-sentence seg-audit flags:** 家养 (S1), 得了 (S1), 只读 (S2), 顶上 (S2), 家的 (S3).
  - ⚠ The 顶上 fix in 楼顶上装了… re-segmented to 楼顶 / **上装**, which is also wrong (should be 楼顶 / 上 / 装). 上装 was tagged as a verb. Needs a human look.
- **Single-char split:** in 铁峰是齐齐哈尔的一个区, the segmenter left 齐齐哈尔 as four single characters; the tagger was forced to pick 齐 = "State of Qi", 哈 = "ha! (laughter)", 尔 = "you (literary)". A proper-noun det entry for 齐齐哈尔 (or a segmenter fix) would clear this.
- **Elaboration:** validator rejected 锅烧意面 (意面 here is 伊面 "yi mein", not Italy — repaired; note the 意 breakdown gloss still reads "Italy"), 革职 (repaired), 革除/显赫/余缺 (→ no note). 革职/革除 show 革 = "animal hide"; the in-word sense is "to remove".
- **Classifier picks:** 三色猫 只, 金曲奖 届, 银质奖 枚, 锅子 口/个, 锅烧意面 碗, 锅盖 个, 双峰镇 部, 顶峰 座, 显示卡 块/张, 高峰 座 (15 rows none).

## Verification (§5)
- discoverable rows with null required fields: 0 · discoverable without difficulty 1–6: 0
- validations created since round start: 0
- sentenceSenseOrphan corpus drift: 116, flat across the round, outside this batch. A count that stays flat suggests nobody is running the reconcile pass.

## Process note
- The breakdown-elaboration validator answers were first written over the whole prompts file, which still held the 25 elaboration prompts, so their answers were briefly overwritten. They were restored from the original map before the re-apply. Nothing reached the DB in the bad state; that apply came back all "Undecided", unstamped.
