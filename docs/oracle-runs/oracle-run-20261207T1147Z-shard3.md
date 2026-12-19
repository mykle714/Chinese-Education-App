# Oracle run 20261207T1147Z (shard 3/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-07 11:47Z → ~13:00Z | 10.7% → 11.3% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch (`--shard=3/4 --words=<batch>`) printed **0 prompts across 0 scripts**. `five_hour` read null. No weekly override is set.

## Backup
`server/backups/det-20261207T114715Z-20261207T1147Z-shard3-new.sql.gz`. The server copy will be pruned, because KEEP=1 is shared across shards. A local copy is at `/tmp/s34/det-20261207T114715Z-20261207T1147Z-shard3-new.sql.gz`.

## Words promoted (25/25)
妇人 (30687, L5); 妇女节 (30691, L4); 妇检 (30699, L6); 妇联 (30703, L6); 家妇 (32595, L6); 导播 (34091, L6); 少妇 (34639, L5); 展示 (35207, L4); 层出不穷 (35267, L6); 山穷水尽 (35463, L6); 峰值 (35711, L5); 峰顶 (35719, L5); 左不过 (36239, L6); 左前卫 (36247, L6); 左字头 (36259, L6); 左手 (36267, L2); 左权 (36271, L6); 左派 (36275, L5); 市场划分 (36735, L6); 平底锅 (37467, L4); 平锅 (37607, L5); 广播员 (38435, L5); 广播网 (38439, L6); 微操 (40215, L6); 心胆 (40655, L6)

Corpus after the round: 42,358 discoverable zh rows. That count covers every shard, and it is a moving subset of the corpus.

## A1.5 reading fixes
None. All 25 words match their single cedict reading.

## Content-policy drops
None.

## Steps run
The full zh manifest, in planner order: parts-of-speech, definitions, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, then (after the re-plan) classifier, breakdown-senses, breakdown-elaboration and superposition-groups.

- **Example sentences:** converged.
  - Rejected and rewritten by the reviewer chain:
    - 心胆 s0 became 敌人的大军压境，城里的人个个【心胆】俱寒。
    - 心胆 s1 became 那只老虎一声吼叫，几乎吓破了他的【心胆】。
  - Seg-audit splits stored as exceptions: 都会, 才能, 合当, 多肉, 好用 (最好/用), 有了, 老师 (老/师傅 in 老师傅), 就是 (左手边就是超市).
  - ⚠ Quirk: when a per-sense coverage prompt is answered with the same text as an existing sentence, the reviewer sees duplicates. Those were rejected as unnatural_phrasing, which triggers a rewrite. Coverage prompts should always get a fresh sentence.
- **Classifier:** 13 rows got classifiers and 12 got []. Examples: 妇人 位/个, 妇检 次, 峰顶 座, 左手 只, 平底锅 个/口, 广播员 位/名.
- **Breakdown senses:** 24 tagged. Review notes:
  - 左权's characters are a personal name (General 左权), so the senses left / power are nearest-fit only.
  - 左不过: no clear literal sense for 左; 过 was tagged to cross / pass over.
  - 左字头: 左 names the character itself.
  - 层出不穷: 层 is used adverbially.
  - 市场划分: 场 was tagged venue / grounds.
- **Breakdown notes:** 19 were written as no note. 6 notes were accepted by the validator on the first pass:
  - image notes: 层出不穷, 山穷水尽, 左派 (the French assembly's seating), 微操 (gamer micro slang), 心胆 (the gallbladder as the seat of courage)
  - origin note: 左权 (the county renamed in 1942 after General Zuo Quan)
- **Superposition:** 0 prompts; all 45 characters were already current. Apply stamped all 25 rows.

## Clustering flags for human review
- CLUSTER REVIEW 导播 (id 34091): director (noun) vs. to direct (verb), split by the translation test.
- CLUSTER REVIEW 左手 (id 36267): left hand vs. left-hand side. These could arguably be merged.
- CLUSTER REVIEW 左不过 (id 36239): concessive "anyway" vs. limiting "only".
- There were no SENSE SPLIT or SENSE RENAMED lines.

## Verification (§5)
| Check | Result |
|---|---|
| Discoverable rows without a level in 1–6 (corpus-wide) | 0 |
| Batch rows discoverable with all enrichment fields | 25/25 |
| Reviewed (approve/flag) rows whose sentences moved since the run started | 0 |
| Rows with orphaned breakdown senses (corpus-wide) | 1 (16 at the start of the round) |
| Planner over the batch | 0 prompts / 0 scripts |

The planner reports **316** `sentenceSenseOrphan` rows corpus-wide (351 at the start of the round). They are owned by the `--discoverable` worker and are going down.
