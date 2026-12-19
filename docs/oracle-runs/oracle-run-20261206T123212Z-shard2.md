# Oracle run 20261206T123212Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 12:32Z → ~13:50Z | 82% → 82% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T123218Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
卡池 (17382, L6); 参谋 (18046, L5); 告终 (20758, L5); 图谋 (24570, L6); 基床 (25674, L6); 大床房 (27770, L4); 太阳电池 (28974, L5); 工艺美术 (36210, L6); 志高气扬 (40822, L6); 思谋 (41154, L6); 情定终身 (41910, L6); 卷扬 (46962, L6); 扬名四海 (47978, L6); 扬声器 (47994, L5); 扬长 (47998, L6); 数控机床 (50794, L6); 文艺作品 (51034, L5); 智谋 (53446, L6); 期终 (54974, L6); 东山再起 (55838, L6); 棕毛 (57690, L6); 棕眉柳莺 (57694, L6); 棕雨燕 (57730, L6); 权谋 (59438, L6); 武艺 (60230, L5)

Corpus after the round: 41,140 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None.

## Per script
- **Through citations:** these steps converged — numbered pinyin, breakdown, definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations (0 prompts, applied to stamp).
  - The POS critic map was appended after the generator map and overwrote it. Re-appending the generator map fixed it.
  - The 智谋 long definition was over 200 characters and was trimmed.
  - ⚠ **Adjudicator slip:** one long-def adjudicator prompt was answered `{"accept": true}` instead of `{"winner": …}`. The script defaulted to opus, which was the intended winner, so the stored text is correct.
- **Clusters:** CLUSTER REVIEW flags for 基床, 东山再起, 棕毛 and 卡池.
  - 卷扬's only cedict sense is "a whirlwind". In real usage the word appears as 卷扬机 "winch". Its word-forms entry "whirling" is questionable.
- **example-sentences:** 25/25 rows, 75 sentences audited, 11 segment exceptions stored.
  - The segmentation audit flagged these merges:
    - 个人 (in 那几个人 and in 两个人)
    - 得很
    - 他用
    - 人们 (in 工人们)
    - 顶上
    - 雨天
    - 还有
    - 阵风
    - 要有
    - 好不好
  - One 参谋 sentence had doubled 【】 brackets. It was fixed before apply.
  - Re-segmenting 好不好看 produced 好不 + 好看. 好不 was tagged as the adverb "not at all …", but neither candidate label fits this sentence.
- **classifier:** 25 rows; 8 got one.
  - 参谋 位/名
  - 大床房 间
  - 太阳电池 块
  - 扬声器 个/只
  - 数控机床 台
  - 文艺作品 部/件
  - 棕眉柳莺 只
  - 棕雨燕 只
- **breakdown-senses:** 25/25 rows. BREAKDOWN SENSE REVIEW lines:
  - 太阳电池 太 → "highest / greatest". 太阳 is a unit, and no cluster fits better.
  - 情定终身 身 → "one's life"
  - 扬长 长 → "strong point". This fits 扬长避短; the swagger sense (扬长而去) does not match it.
  - 棕雨燕 棕 → "palm"
- **breakdown-elaboration:**
  - Notes (13), all accepted by the validator:
    - 参谋
    - 告终
    - 太阳电池 ("electric pool" battery)
    - 志高气扬
    - 情定终身
    - 卷扬
    - 扬名四海
    - 扬声器
    - 扬长
    - 数控机床
    - 东山再起 (origin: Xie An on Mount Dongshan)
    - 棕毛
    - 权谋
  - 12 rows got no note because the literal translation already gives the definition: 卡池, 图谋, 基床, 大床房, 工艺美术, 思谋, 文艺作品, 智谋, 期终, 棕眉柳莺, 棕雨燕, 武艺.
  - 棕雨燕 was left without a note on purpose. The "rain swallow" explanation for swifts would be folk etymology.
- **superposition-groups:** 0 prompts (54 characters already current). Apply ran anyway, and 25/25 rows were complete.

## Verification (§5)
- Every batch row has POS, long definition, example sentences, frequencyScore, breakdown and difficulty (0 incomplete).
- Discoverable without a level in 1–6: 0.
- Validations overwrite check: 0 rows.
- Corpus-wide breakdownSenseOrphan count: 0. It was 12 at the end of the previous round, so a reconcile pass has run in the meantime.

## Open gaps
- 卷扬: the det row covers only "whirlwind". The common winch sense (卷扬机) is missing.
- 好不 tag in the 好不好看 sentence: neither candidate label fits.
