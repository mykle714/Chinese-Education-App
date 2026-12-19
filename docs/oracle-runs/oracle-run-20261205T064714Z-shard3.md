# Oracle run 2026-12-05T06:47:14Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`. It reports `0 prompt(s) total across 0 script(s)`. The run is not parked.
- **Budget:** weekly_all was 52% at the start and 52% at the end (51.6% precise); it resets 2026-12-07T01:00Z. The endpoint returned no five_hour/session window. I completed one round.
- **Backup:** `server/backups/det-20261205T064717Z-shard3-4.sql.gz`. That file has since been **pruned**: the next shard-1 backup deleted it under the shared KEEP=1 rule. A copy survives at `/tmp/s34/det-20261205T064717Z-shard3-4.sql.gz`.
- **§5:**
  - All 24 rows were promoted. All 24 have non-null POS, long definition, example sentences, frequency score, classifier and difficulty.
  - 23 have a breakdown. The 24th, 略, is a single character, where breakdown does not apply.
  - Discoverable rows without a level: 0.
  - Validations touched since the run started: 0.
  - Orphaned breakdown senses, corpus-wide: 0.
  - Corpus count is 38,376 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 救助 | 50235 | 5 | — | 环境温度 | 73219 | 5 | — |
| 救场 | 50239 | 6 | — | 略 | 74503 | 5 | — |
| 救治 | 50251 | 5 | — | 略图 | 74507 | 6 | 张/幅 |
| 救火 | 50255 | 5 | — | 略微 | 74511 | 5 | — |
| 救生衣 | 50267 | 4 | 件 | 略知皮毛 | 74515 | 6 | — |
| 救护人员 | 50271 | 5 | 名/位 | 略见一斑 | 74519 | 6 | — |
| 救难 | 50275 | 6 | — | 略阳县 | 74527 | 6 | — |
| 日本书纪 | 52203 | 6 | 部/本 | 节略本 | 82671 | 6 | 本/部 |
| 没救 | 62671 | 4 | — | 纪元前 | 83635 | 6 | — |
| 法纪 | 63355 | 6 | — | 纪念品 | 83643 | 4 | 件/个 |
| 营救 | 70415 | 5 | — | 纪录片 | 83655 | 4 | 部 |
| 环境 | 73211 | 3 | — | 紫丁香 | 84383 | 5 | 棵/株 |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | Converged |
| cluster-definitions | Converged. 略 now has 6 clusters. 纪录片 has 2 (documentary, newsreel) |
| long-definitions | Converged. Two retries went to opus. The reviewer rejected my drafts for 略 and 略阳县, and both went to opus adjudication |
| longdef-citations | Converged |
| example-sentences | Converged. The reviewer flagged 6 sentences and opus repaired all 6; a later cycle flagged 4 and repaired 4. Main changes: 略 #2 moved to the "to omit" sense (时间有限，细节我就略去不讲了); 略见一斑 #0 and #1 were replaced; 纪元前 #1 became 孔子生活在纪元前六世纪; 纪元前 #2 had only its English fixed; 救难 #2 became 船出事以后…赶来救难 |
| seg-audit | Split 4 segments: 十五 in 二十五度; 得很 in 坏得很快; 支队 in 这支队伍专门在山里救难 (→ 支 / 队伍); 的话 in 听了他的话 (→ 的 / 话) |
| classifier | Updated 24; 8 got a classifier (table above) |
| breakdown senses | Updated 22, with review notes (below) |
| breakdown elaboration | 8 notes, all accepted by the validator: 救场, 救火, 日本书纪, 没救, 略知皮毛, 略见一斑 (origin), 纪元前, 紫丁香. The other 15 are null |
| superposition | 0 prompts. Apply stamped 23/23 multi-char rows |

## Flags for a human
- **CLUSTER REVIEW:** 环境, 略 (two flags), 略知皮毛, 纪录片.
- **Breakdown-senses review notes:**
  - 救场: 场 was tagged "scene of a play".
  - 营救: 营 was tagged "to strive for".
  - 日本书纪: 日 and 本 are part of the place name 日本; they carry nominal senses only.
  - 略阳县: 略 and 阳 are part of a place name; they carry nominal senses only.
  - 节略本: 本 was tagged "classifier for books" and 节 was tagged "to economize".
  - 纪元前: 元 was tagged "first / original".
  - 纪念品: 纪 is used in its 纪念 ("commemorate") sense.
  - 紫丁香: 丁 was tagged "small cube (of food)". This was the least bad candidate; the 丁 row has no sense that fits 丁香.
- **Segment tagger:** 有了 had no fitting candidate. A null sense is not allowed, so it was tagged "I've got it!".
- **Backup pruning:** the shared KEEP=1 prune deleted this run's backup within about 30 minutes, the same pattern as earlier rounds.

## Sample content
- **Elaboration, 略见一斑 (origin):** “Slightly see one spot”: glimpsing one spot of a leopard through a tube, you guess at the whole coat.
