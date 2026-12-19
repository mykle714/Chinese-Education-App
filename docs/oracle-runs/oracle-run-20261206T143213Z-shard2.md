# Oracle run 20261206T143213Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all | Rounds | Park |
|---|---|---|---|
| 2026-12-06 14:32Z → ~16:30Z | 83.8% at the longdef-citations check | 1 | none (under the 85% cap at every check) |

**Ended by:** convergence. The planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts after a classifier pass. This was a single-round invocation.

## Backup
`server/backups/det-20261206T143213Z-shard2-new.sql.gz`. A later shard's backup may prune it (KEEP=1 is shared across shards).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
终了 (84602, L6); 终年 (84614, L6); 终战 (84618, L6); 终端机 (84630, L5); 终身制 (84638, L6); 老谋深算 (87894, L6); 花床 (92318, L5); 艺 (95378, L5); 艺名 (95382, L5); 艺能界 (95390, L6); 艺术学院 (95394, L4); 行军床 (97214, L6); 补液 (97830, L6); 计谋 (99482, L6); 谋事 (100886, L6); 谋害 (100894, L6); 谋求 (100902, L6); 谋计 (100910, L6); 起床气 (103434, L4); 送终 (106390, L6); 游艺场 (107362, L6); 远扬 (107918, L6); 酒池肉林 (109166, L6); 镇静剂 (111446, L6); 阴谋家 (113994, L6)

Corpus after the round: 41,315 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None. 谋害 (plot murder), 阴谋家 and 酒池肉林 (debauchery) got neutral, historical wording.

## Per script
- **Through long definitions:** these steps converged — numbered pinyin, dictionary breakdown, definitions, POS, word forms, HSK level, frequency score, clusters, long definitions and citations (0 prompts; apply ran to stamp).
  - Long-def review: the 送终 draft was over length and was shortened. The 谋事 draft cited a saying that contains the headword, so it was replaced.
- **Clusters:** five words have more than one cluster. No SENSE RENAMED or SENSE SPLIT lines were printed.
  - CLUSTER REVIEW:
    - 艺: split into "art" and "skill".
    - 行军床: "bivouac" is a loose cedict gloss but was kept as its own cluster.
    - 谋事: both senses are dated.
    - 酒池肉林: "sumptuous entertainment" was merged with "debauchery".
  - SHORT GLOSS REVIEW: 送终 → "to bury a parent".
  - Reviewer rejection: a noun definition for 终战.
- **example-sentences:** 25/25 rows, after the generator, the validator, retries and four seg-audit/tagger links.
  - Validator rejections, both retried and then accepted:
    - 终战 sentence 2: unnatural verb use.
    - 行军床 sentence 2: "bivouac" was a mistranslation.
  - The 行军床 "bivouac" sense has no natural sentence, so it has no sentence coverage.
  - Bad merges the audit split:
    - Sentence 1: 个人/在一起 (谋事), 回老家 (送终), 家老 (远扬).
    - Sentences 2 and 3: 都会 ("all will", misread as "metropolis"), in 艺名 and in the retried 终战 sentence. 的话 (说的话, misread as the conditional) in 阴谋家.
  - The 终端机 sentence 3 tag for 有了 ("there was a result") had no fitting candidate. The nearest, "I've got it!", was stored.
- **classifier** (it became applicable after POS; the first planner re-run caught it): 10 of 25 got one.
  - 终端机 台; 行军床 张; 艺名 个; 谋计 条
  - 艺术学院 所/家; 游艺场 家/个; 花床 个/块; 计谋 条/个; 阴谋家 个/名
  - 镇静剂 种/片/针
- **breakdown-senses:** 22 prompts plus 2 rows stamped at export, with every listed character assigned. Review notes were left for:
  - 终了 了: liǎo "to finish" is not a candidate; "to understand" is the nearest.
  - 艺能界 能: "ability" maps to "can / to be able to".
  - 游艺场 游/艺: "amusement" is approximated by "to travel / roam" and "art".
  - 花床 床: the ground-bed sense is "bed (of a river etc)".
- **breakdown-elaboration:**
  - Notes (17): 终年, 终端机, 终身制, 老谋深算, 艺名, 艺能界, 行军床, 补液, 谋事, 谋害, 起床气, 送终, 游艺场, 远扬, 镇静剂, 阴谋家, and 酒池肉林 (origin: the King Zhou legend).
  - Null (7): 终了, 终战, 花床, 艺术学院, 计谋, 谋求, 谋计.
  - The validator accepted all 17.
- **superposition-groups:** 0 prompts across 45 characters, all already current. Apply ran anyway, and 24/24 rows were complete.

## Verification (§5)
- All 25 batch rows have non-null POS, long definition, example sentences, frequencyScore, breakdown, classifier and difficulty.
- No validated field was overwritten: the approve/flag query found 0 rows.
- Discoverable without a level in 1–6: 0.
- Corpus-wide breakdown orphans: 0 after the round.
- The planner printed a 1-row sentenceSenseOrphan drift line on its first re-run; it was gone by the convergence run.

## Open gaps
- The 终身制 breakdown gloss for 制 is "to make" (single-cluster char, so breakdown-senses never asked). The true sense is "system". The note used "system" silently; the gloss is left for a 制 re-clustering.
- The 有了 tag in the 终端机 sentence 3 has an approximate sense, because the 有了 clusters lack a plain "to have (come into being)" sense.
- The 酒池肉林 pinyin has a misplaced tone mark ("roù" should be "ròu"). It is noted here and was not fixed.
- The 行军床 "bivouac" sense has no example sentence.
