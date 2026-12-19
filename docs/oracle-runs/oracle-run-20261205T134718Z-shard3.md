# Oracle run 2026-12-05T13:47:18Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`, and it reports `0 prompt(s) total across 0 script(s)`. Not parked.
- **Budget:** weekly_all was 59% at the end (resets 2026-12-07T01:00Z). No five_hour/session window was returned. I completed one round.
- **Backup:** `server/backups/det-20261205T134718Z-20261205T134718Z-shard3-new.sql.gz`. Another shard's KEEP=1 prune has already deleted it. The surviving copy is `/tmp/s34/det-20261205T134718Z-20261205T134718Z-shard3-new.sql.gz`.
- **§5:**
  - All 24 rows were promoted (dry run 24/24 ready, then apply 24/24).
  - Discoverable zh rows without a valid level (difficulty outside 1–6), corpus-wide: 0.
  - Validations created since the run started: 0.
  - The planner reported no cross-row drift (no orphaned breakdown or sentence senses).
  - Corpus count is 39,063 zh discoverable out of 114,701. This is a moving subset.
- **§3c:** no drops. 把马子 ("to pick up a girl") is slang but not explicit, so I kept it.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 压紧 | 26623 | 5 | — | 手紧 | 44103 | 6 | — |
| 大寒 | 27731 | 5 | — | 手头紧 | 44155 | 5 | — |
| 官盐 | 32151 | 6 | — | 把戏 | 45011 | 5 | 种/套 |
| 寒士 | 33035 | 6 | 位/个 | 把立 | 45023 | 6 | 个/根 |
| 寒心 | 33039 | 6 | — | 把门 | 45031 | 6 | — |
| 寒武爆发 | 33043 | 6 | 次 | 把马子 | 45035 | 6 | — |
| 寒毛 | 33047 | 6 | 根 | 收紧 | 49771 | 5 | — |
| 寒门 | 33059 | 6 | — | 数九寒天 | 50743 | 6 | — |
| 山埃 | 35375 | 6 | — | 智 | 53411 | 5 | — |
| 山洞 | 35439 | 4 | 个 | 智力低下 | 53415 | 6 | — |
| 张之洞 | 38967 | 6 | — | 智商 | 53419 | 4 | — |
| 心智图 | 40555 | 5 | 张/幅 | 智多星 | 53423 | 6 | 个/位 |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … hsk-level, frequency-score | Converged |
| cluster-definitions | Converged, with review notes (below) |
| long-definitions, longdef-citations | Converged |
| example-sentences | 24/24. The re-reviews of the 寒士 and 寒心 sentences were repaired and accepted |
| seg-audit | Reported glued tokens: 个人 (他这个人很手紧), 手用 (凶手用), 上学 (课上学过). Exceptions stored |
| classifier | 24 updated, 8 with a classifier |
| breakdown senses | 23 updated. 寒 was not offered (it has no clusters) |
| breakdown elaboration | 18 notes (14 image, 2 origin, 2 sound) and 5 null (压紧, 山洞, 张之洞, 把戏, 智力低下). The reviewer rejected 2: 寒武爆发 and 手头紧 (both for wrong_literal_translation). Their first repairs were still flawed and were stored with ⚠. I re-ran both with `--words=… --force`, and the new drafts passed the reviewer cleanly |
| superposition | 1 character grouped (盐: 土 / 卜 / 皿) |

## Flags for a human
- **CLUSTER REVIEW:** 寒心, 寒门, 手紧, 把戏, 把门, 智.
- **Breakdown senses (best guesses):**
  - 张 in 张之洞 has no surname sense; I used "to open up / spread" with a review note.
  - 山埃 is a Cantonese phonetic loan for cyanide, so its characters' senses are nominal.
- **Example sentences:**
  - 武汉 in one sentence was segmented 武/汉. Single characters can't be reported by the audit, so 汉 was tagged without a sense.
  - 智力低下: the gloss is "mental retardation", but the sentences use "intellectual disability". The gloss may need modernizing.
- **Elaboration:** I nulled 把戏 to avoid a folk etymology.
