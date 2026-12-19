# Oracle run 20261206T133215Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 13:32Z → ~15:30Z | 83% → 83% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T133215Z-shard2-new.sql.gz`. A later shard's backup may prune it (KEEP=1 is shared across shards).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
池上 (62338, L6); 池子 (62342, L4); 池汤 (62346, L6); 河池市 (62974, L6); 波尔多液 (63582, L6); 消化液 (65034, L6); 液 (65198, L5); 液化气 (65202, L5); 深棕色 (65590, L4); 深谋远略 (65626, L6); 减价 (66002, L4); 减压症 (66014, L6); 减小 (66018, L4); 减息 (66022, L6); 减数 (66030, L6); 减法 (66034, L4); 减号 (66046, L4); 减轻 (66050, L4); 减速带 (66054, L5); 减震器 (66058, L6); 演艺界 (67270, L5); 营谋 (70430, L6); 眼线液 (77806, L5); 神池 (79826, L6); 精液 (83342, L6)

Corpus after the round: 41,240 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None. 精液 (semen) is a clinical term and got neutral wording in every step: its definition, its sentences, and the breakdown note "essence liquid".

## Per script
- **Through long definitions:** these steps converged — numbered pinyin, dictionary breakdown, definitions, POS, word forms, HSK level, frequency score, clusters, long definitions and citations (0 prompts).
- **Clusters:** 池子 split into 4 senses and 营谋 into 2.
  - CLUSTER REVIEW flags: 液 and 减压症.
  - SENSE RENAMED 液: "(bound form) a liquid" → "liquid". The clusterer carried the new label forward, and breakdownSenseOrphan stayed at 0 corpus-wide after the round.
- **example-sentences:** 25/25 rows. This needed four seg-audit/tagger links.
  - Bad merges the audit split: 里人 (池汤 sentence 3) and 得很 (减速带 sentence 3), plus earlier-sentence exceptions.
  - The 演艺界 sentence-3 tagger had no candidate sense for 一家 (a WARN; no sense stored).
- **classifier:** 25 rows; 7 got one. 池子/池汤/减号/减震器 个; 减速带 条/道; 液化气 罐/瓶; 眼线液 支/瓶.
- **breakdown-senses:** 24/24 multi-character rows, with every listed character assigned. Review notes were left for:
  - 池上 上, 河池市 池/河 and 神池 神/池: place names, so the literal senses were used.
  - 波尔多液 波/尔/多: a transliteration with no fitting candidate.
  - 减压症 压: "pressure" is not a candidate; "to press down" is the nearest.
- **breakdown-elaboration:**
  - Notes (8): 池汤, 波尔多液 (sound: Bordeaux), 消化液, 深谋远略, 减压症, 减轻, 减速带, 精液.
  - Self-review rejected 3 drafts as restates_definition, and all became null: 液化气, 减数, 眼线液.
  - 13 rows got no note on the first pass.
- **superposition-groups:** 0 prompts across 41 characters, all already current. Apply ran anyway, and 24/24 rows were complete.

## Verification (§5)
- All 25 batch rows have non-null POS, long definition, example sentences, frequencyScore, breakdown, classifier and difficulty.
- No validated field was overwritten: the approve/flag query found 0 rows.
- Discoverable without a level in 1–6: 0.
- Drift is corpus-wide, not in this batch. breakdownSenseOrphan was 0 after the round. sentenceSenseOrphan stayed at 5 rows; owning it is the refresh worker's job, not this --new worker's.

## Open gaps
- **Segmenter limits seen in sentences:**
  - Place names are split into single characters: 广西, 南宁 and 忻州.
  - 被减数 comes out as 被 + 减数.
  - 液 inside 液体/血液 is split out because it is the target word.
- The 一家 tag in the 演艺界 sentence 3 has no sense.
- 波尔多液 breakdown senses for 波/尔/多 are literal labels on a transliteration. The "sound" note covers this for the learner.
