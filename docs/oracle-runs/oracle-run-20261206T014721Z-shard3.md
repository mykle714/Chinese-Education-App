# Oracle run 20261206T014721Z (shard 3/4, worker role NEW, zh only)

- **Scope:** one §3b `--new` batch of 25 zh rows (`--shard=3/4`). Refresh scope (`--discoverable`) skipped — owned by another worker.
- **Backup:** `/tmp/s34/det-20261206T014721Z-20261206T014721Z-shard3-new.sql.gz` (copied out of `server/backups/` right after `backup-det.sh`, since the shared KEEP=1 prune deletes it there).
- **Batch:** 拍卖商, 拍马, 拍点, 文创, 书腰, 月亮, 森海塞尔, 枪杆子, 毒舌, 毛腰, 水亮, 法拍, 港府, 港英政府, 激光雷达, 激子, 激打, 激流, 激越, 激进分子, 激灵, 乌亮, 理查森, 环创, 生长激素
- **Result:** all 25 promoted to `discoverable` (difficulty 3–6; 月亮 = 3). Converged: planner over the batch reports 0 prompts across 0 scripts. Corpus: 40,195 zh discoverable (moving subset; includes other shards' promotions).
- **Content-policy drops:** none.
- **§5:** all 25 rows carry partsOfSpeech / longDefinition / exampleSentences / frequencyScore / breakdown / difficulty; 0 discoverable rows without a level; no validator-protected field touched; corpus-wide breakdown-sense orphans = 0. weekly_all 72% at round end.

## Scripts run (manifest order)
Full zh manifest through example-sentences (25 words, a 4th sentence for 拍马; 4 segment exceptions stored), breakdown-senses (25), breakdown-elaboration (13 notes, 12 null), superposition-groups (0 to author; 44 characters already current — apply run to stamp), classifier (9 with a classifier, 16 without).

## Review notes
- **Clusters:** multi-sense words are 拍马 (3: flatter / egg on / urge a horse on) and 拍卖商 (2: auctioneer / auction house); the rest are single-sense.
- **Breakdown senses:** best-guess labels with reviewNotes on transliterations and phonetic characters: 森海塞尔, 理查森, 毛腰 (毛 standing in for 猫), 激子, 激打, 环创, 法拍, 拍卖商.
- **Breakdown elaboration:** sound notes for 森海塞尔 (Sennheiser) and 理查森 (Richardson). 激光雷达 is described as a calque (激光) plus a phonetic loan (雷达). 毛腰 is an origin note (a sound-alike spelling of 猫腰). Two drafts were rejected by the validator and repaired:
  - 拍马: the "flattery began as patting a rider's horse" story was folk_etymology. It now has a plain image note.
  - 激打: “Laser print” was not the characters' literal sense (wrong_literal_translation). It now reads “Arouse do”, clipped from laser + printer.
- **Classifiers:** 拍卖商 位/家, 书腰 条/张, 月亮 个/轮, 枪杆子 根/支, 激光雷达 台/个, 激子 个, 激打 台, 激流 股/道, 激进分子 个/名.
- **SENSE SPLIT lines:** none.

## Anomalies / design flaws
1. **Corpus-wide sentenceSenseOrphan drift** stayed at 137 rows throughout the round, all outside this batch. This NEW-role worker does not run `--reconcile`. If the count stays flat across rounds, the refresh worker is not repairing it.
2. **Phonetic clippings** (激打, 环创, 法拍) have no truthful per-character sense in the breakdown. Breakdown-senses has to pick a nearest cluster, so those glosses are approximate.
