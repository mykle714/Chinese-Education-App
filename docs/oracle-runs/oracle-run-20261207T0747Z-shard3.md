# Oracle run 20261207T0747Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 07:47Z → ~08:20Z | 7% → 8% (7.4) | 1 | none |

**Ended by:** the known breakdown-senses stall, not 0/0. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) leaves **1 prompt across 1 script**: `backfill-breakdown-senses --words=拜拜`. This is the same 拜拜 stall as the 06:47Z round: 拜 (id 46178, shard 2) has no `definitionClusters`, so a loop would not converge. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T074717Z-20261207T0747Z-shard3-new.sql.gz`. The server copy was already pruned by shard 0's 08:02Z dump (KEEP=1 is shared). A local copy is at `/tmp/s34/det-20261207T074717Z-20261207T0747Z-shard3-new.sql.gz`.

## Words promoted (24/25)
末儿 (55187, L6); 末后 (55195, L6); 末期 (55199, L5); 末流 (55203, L6); 末节 (55207, L6); 末艺 (55211, L6); 末速 (55215, L6); 东西宽 (55959, L6); 棒冰 (57643, L4); 棒子 (57647, L5); 棒棒机 (57655, L6); 棒磨机 (57663, L6); 民法典 (61351, L6); 汉拿山 (67339, L6); 牙线棒 (70891, L5); 玉米棒 (72267, L4); 班什 (72631, L6); 甘拜下风 (73519, L6); 用典 (73971, L6); 百科事典 (76311, L6); 盘弄 (76871, L6); 真棒 (77619, L2); 福楼拜 (80123, L6); 礼拜 (80219, L3)

**Not promoted:** 拜拜 (46195). It was carried over from the 06:47Z round and is still blocked only by `backfill-breakdown-senses`.

Corpus after the round: 42,010 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
None. 棒子 carries a derogatory "Korean" sense in cedict. The ranking/cluster step dropped that sense, so it does not ship. Nothing was logged to concerns, because the headword itself is ordinary.

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups (0 prompts, applied; all 42 characters already current).

- **A1.5 reading check:** fixed 末后 `mò hoù` → `mò hòu`. See Data issues for the corpus-wide `où` malformation.
- **Long definitions:** 末后 went through a retry and then the adjudicator.
- **Example sentences:** 24/24 written. The reviewer flagged 末后 sentence #2, and it was repaired to 我们等了很久，末后他还是没来。. 10 segment exceptions were stored on 10 of 69 audited sentences: 他用, 太好了, 得很, 上标, 都会, 对了, 在读, 想到, 当地, 好听.
- **Classifier:** 9 rows got classifiers and 15 got []:
  - 棒冰 根/支
  - 棒子 根
  - 棒棒机 部/台
  - 棒磨机 台
  - 民法典 部
  - 汉拿山 座
  - 牙线棒 根/支
  - 玉米棒 根/个
  - 百科事典 部/本/套
- **Breakdown notes:** 16 accepted on first review, and 8 written as no note. Sound notes went to 汉拿山, 班什 and 福楼拜. There were no rejections.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 24/25 (拜拜 blocked) |
| Batch rows missing POS, long definition, sentences, frequency or breakdown | 1 (拜拜, not discoverable) |
| Multi-character batch rows with no breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 1 prompt / 1 script (the 拜拜 stall) |

## ⚠ Data issues (not fixed)
- **Corpus-wide `où` pinyin malformation:**
  - 2,319 zh rows have `pronunciation` containing `où`, where `òu` is correct. 434 of them are discoverable and 1,885 are not.
  - The tone mark sits on the u instead of the o; earlier rounds hand-fixed 透/末后 cases.
  - The fix should be a deterministic pass, or a change to the numbered-pinyin → diacritic step, so newly promoted words stop arriving with it. That is a pipeline-level fix, per CLAUDE.md.
- **拜 (id 46178) has no `definitionClusters`.** This keeps 拜拜 unstampable (see the 06:47Z report).
- **Clusterer review flags:**
  - 2 clusters were flagged for review.
  - 3 short lead glosses were flagged.
- **Breakdown-senses review notes:**
  - 汉拿山, 班什 and 福楼拜 are phonetic transliterations, so their character senses are placeholders.
  - 末流 流 was read as class/grade.
  - 末节 节 was read as joint, meaning a segment.
  - 玉米棒 米 was read as rice, for maize.
  - 百科事典 典 was read as canon, for a reference work.
  - 盘弄 盘 was read as "to coil", the nearest candidate to "turn over in hand".
- **弄's char-level gloss is "alley" (lòng)** in 盘弄's breakdown. The 05:47Z round already reported this.
