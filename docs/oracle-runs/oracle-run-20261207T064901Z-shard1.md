# Oracle run 20261207T064901Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 06:17Z → 06:49Z | 5% → 6% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. No weekly override is set.

## Backup
`server/backups/det-20261207T061711Z-shard1-r0617.sql.gz`. **Already pruned** by a later shard's dump (KEEP=1 is shared across shards).

## Words promoted (24/24, none rejected)
宽大仁爱 (33401, L6); 宽广 (33413, L5); 宽待 (33417, L6); 宽解 (33445, L6); 宽余 (33453, L6); 宝典 (33481, L5); 巴拿马 (36581, L6); 年末 (37689, L4); 底肥 (38009, L6); 康拜因 (38197, L6); 弄不清 (38657, L4); 弄伤 (38661, L4); 弄嘴弄舌 (38665, L6); 弄混 (38677, L4); 弄通 (38689, L5); 心理词典 (40593, L6); 成语典故 (43517, L6); 战国末 (43681, L6); 戏弄 (43757, L5); 手写 (44021, L4); 手拿 (44049, L4); 拜会 (46197, L6); 拜见 (46209, L5); 拜金女 (46217, L5)

Corpus after the round: 41,863 discoverable out of 114,701 zh rows. That count covers every shard, and it is a moving subset of the corpus.

## Content-policy drops
- **拿一血** was dropped mid-enrichment. One of its clusters is explicit-sexual slang ("to take someone's virginity"), and the example-sentence step required a sentence in that sense. It is logged in `server/logs/oracle-concerns.md` and added to `oracle-excluded-words.json`. The row stays non-discoverable, with partial enrichment stamps.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable | 24/24 |
| Batch rows missing POS, long definition, sentences, frequency, classifier, difficulty or breakdown | 0 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 0 (flat) |
| Planner over the batch | 0 prompts / 0 scripts |

## ⚠ Data issues (not fixed)
- **The reading of 弄混 is suspect.** The row keeps nong4 hun2, which matches cedict, and carries a reviewNote. The standard reading is hùn (nòng hùn).
- **宽余 has two clusters:** ample / plentiful, and comfortable / well-off.
- **弄 has no "to handle / fiddle with" gloss in breakdowns.** Learners see 弄 = "alley" (the lòng reading) in 弄不清, 弄伤, 弄嘴弄舌, 弄混, 弄通 and 戏弄. That character's det clustering needs a look.
- **Transliterations tagged with arbitrary breakdown senses.** Each carries a reviewNote, and both have elaboration notes of kind "sound":
  - 巴拿马
  - 康拜因
- **Missing breakdown senses.** No candidate fit, so the closest label was forced:
  - 成 has no "set / fixed" sense (成语). Tagged "to become, turn into".
  - 典 has no "dictionary / reference work" sense (词典). Tagged "canon".
- **Example-sentence segmentation splits reported:**
  - 家的
  - 在地
  - 把手
  - 顶上
  - 多大
  - 才能
  - 我去
- **Elaboration:** 10 notes kept. The 拜会 note was repaired because the reviewer rejected a causal claim about diplomacy.
- **Example sentences:** the 拜会 and 成语典故 sentences were replaced at review.

## Oracle disclosure
Every prompt was answered and reviewed by the same model (oracle mode). Each answer passed the scripts' unmodified validators.
