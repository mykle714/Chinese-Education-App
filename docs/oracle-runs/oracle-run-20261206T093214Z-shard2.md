# Oracle run 20261206T093214Z (shard 2/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 09:32Z → ~10:08Z | ~79% → 79.1% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T093217Z-shard2-new.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (25/25, none rejected)
枪炮 (58394, L6); 机关炮 (59042, L6); 止步 (59854, L5); 止痛 (59858, L5); 止痛药 (59862, L4); 正整数 (59950, L6); 残值 (60606, L6); 残品 (60610, L6); 残害 (60618, L6); 残影 (60622, L6); 残毒 (60634, L6); 残生 (60638, L6); 残花败柳 (60650, L6); 残部 (60654, L6); 残余 (60658, L6); 水炮 (61854, L6); 决不 (62422, L5); 决口 (62426, L6); 决心 (62430, L3); 决明 (62434, L6); 决裂 (62442, L6); 决选名单 (62446, L6); 没多久 (62654, L3); 活血止痛 (64274, L6); 炮塔 (68698, L6)

Corpus after the round: 40,866 discoverable out of 114,701 zh rows. The discoverable set is a moving subset because other shards are promoting in parallel.

## Content-policy drops
None. 残花败柳 ("fig. fallen woman") is dated and derogatory, but it is not a slur or explicit, so it was kept and flagged below.

## Per script
- These steps converged: definitions, parts of speech, word forms, HSK level, frequency score, clusters, long definitions and citations.
- **example-sentences:** 25/25 rows. Failed 0, flagged 0, repaired by Opus 0.
  - The segmentation audit reported these bad merges: 要有 (只要有), 个人 (×2: 五个人, 这个人), 好在 (只好在), 小的 (最小的), 人们 (工人们), 要是 (主要是).
  - One seg-audit answer was first wrong: `[]` for 这个人的残毒. It was corrected by appending `["个人"]`, and the re-segmented tagger prompt was answered.
- **breakdown-senses:** 23 authored + 2 needed no prompt.
  - Low-confidence picks went to reviewNotes: 机关炮 关 ("mountain pass"; 机关 = mechanism has no label), 决口 口 ("mouth" for a breach), 决明 明, 活血止痛 活.
- **breakdown-elaboration:** 25 written.
  - Notes (17): 枪炮, 止步, 残值, 残品, 残害, 残影, 残生, 残花败柳, 残部, 决不, 决口, 决心, 决裂, 决选名单, 没多久, 活血止痛, 炮塔.
  - The other 8 are null: 机关炮, 止痛, 止痛药, 正整数, 残毒, 残余, 水炮, 决明.
  - The validator rejected 6 drafts, and each was retried:

    | Word | Reason | Result |
    |---|---|---|
    | 止痛药 | restates_definition | null |
    | 水炮 | restates_definition | null |
    | 残毒 | wrong sense: 毒 read as "poison" | null |
    | 决明 | wrong_literal_translation | null |
    | 决不 | sense_correction | rewritten, accepted |
    | 决口 | sense_correction | rewritten, accepted |
- **classifier:** applicable only on the planner re-run. 25 updated. 11 got a classifier:

  | Word | Classifier |
  |---|---|
  | 机关炮 | 门/挺 |
  | 止痛药 | 片/粒/种 |
  | 正整数 | 个 |
  | 残品 | 件/批 |
  | 残影 | 道 |
  | 残部 | 支/股 |
  | 水炮 | 门/台 |
  | 决口 | 处/个 |
  | 决明 | 株/棵 |
  | 决选名单 | 份/张 |
  | 炮塔 | 座/个 |

  The other 14 got none.
- **superposition-groups:** 0 prompts; all 39 characters were already current. Apply ran and stamped 25/25.

## Cluster review flags
- CLUSTER REVIEW: 止痛 (analgesic kept with the verb sense), 残害 (slaughter vs harm), 残影 (blur vs afterimage), 残花败柳 (dated, derogatory), 残余 (surplus), 决心 (adjective split), 决裂 (physical burst is rare).
- No SENSE RENAMED or SENSE SPLIT lines.

## Guardrails / verification
- All 25 rows are discoverable and have non-null POS, long definition, sentences, frequency score, breakdown, classifier and difficulty.
- Reviewed fields moved since run start: 0.
- Discoverable rows without a level: 0.
- Breakdown sense orphans corpus-wide: 0.

## Sample content
- 枪炮 long definition: "A general word for guns and artillery taken together…"
- 决明 long definition: "A plant in the pea family whose seeds…tea said to be good for the eyes."
- Example sentences: 前面正在施工，行人请【止步】。 / 这张照片拍得太慢，跑步的人后面留下了【残影】。
- 决口 elaboration: “Burst mouth”: the water bursts open a gap, a new mouth, in the bank or dike.

## Needs a human look
- 决心's adjective sentence (看他那么【决心】的样子，我们就不再劝他了。) is marginal.
- 残毒 "cruelty" is literary.
- 机关炮's 关 breakdown sense is "mountain pass", the nearest label. 机关 ("mechanism") has no fitting 关 cluster.
