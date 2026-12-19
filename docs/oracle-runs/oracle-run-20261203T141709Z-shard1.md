# Oracle run 20261203T141709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T141711Z-20261203T141709Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 2/4 backup was taken at 14:32).
- **Batch (25):** 信用风险, 伦常, 伦理观, 全民英检, 公检法, 出险, 劳动保险, 卷层云, 卷心菜, 卷纸, 古巴比伦, 同宗同源, 呼伦湖, 哥伦布, 土伦, 大宗, 宗主国, 宗地, 宗教, 宗派主义, 宗圣公, 宁宗, 小卷, 山高水险, 巴伦支海
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 8% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | all stamped |
| cluster-definitions | 25 rows, 6 CLUSTER REVIEW lines and 3 short-gloss rewrites (see flags) |
| long-definitions + citations | 25/25 accepted on the first pass |
| example-sentences | 25/25. The reviewer flagged 3 sentences (伦常 #0, 大宗 #2, 宗主国 #2). Only 伦常 was repaired; **the other two originals were kept** (see flags). Segment audit flagged 在内, 完了, 得很, 成了, 什么样 and 早就 (in 一早就) |
| classifier | 25 (10 with a classifier: 伦理观 种, 劳动保险 份/种, 卷层云 片/层, 卷心菜 棵/个, 卷纸 卷, 宗主国 个, 宗地 块/宗, 宗教 种/个, 宗圣公 位, 小卷 只/条; 15 none) |
| breakdown-senses | 25/25; no character omitted. Transliteration syllables (古巴比伦, 呼伦湖, 哥伦布, 土伦, 巴伦支海) carry phonetic-only review notes |
| breakdown-elaboration | 20 notes, 5 null. Sound notes for 古巴比伦, 呼伦湖, 哥伦布, 土伦 and 巴伦支海. The drafts for 信用风险 (invented "wind" image) and 小卷 (an unsupported simile) were rejected and repaired to no note |
| superposition-groups | 0 to author (all 50 characters current); applied anyway to stamp the rows |

## Flags for human review
- **Example sentences kept despite rejection (needs a regenerate path):**
  - 大宗 #2, `古时候，家族里长子那一支叫大宗。`: labelled "old influential family", but the sentence shows the clan "main line" sense.
  - 宗主国 #2, `香港回归以前，英国是它的宗主国吗？`: calls Britain Hong Kong's "mother country", a political framing.

  The oracle's repair answers for these two multi-sense words left out `"sense"`, so `finalizeSentence` returned null. `validateAndRepairSentences` then kept the original (`if (!fix) continue`). The script has no flag that regenerates a done, current row (`--stale` only matches version-stale rows), so these two sentences stay until a validator flags them or a regenerate option exists.
- SHORT GLOSS REVIEW:
  - process-definitions: 宗圣公, 宁宗, 宗主国, 山高水险.
  - Clustering: 哥伦布 → "Columbus, Ohio", 大宗 → "old family".
- CLUSTER REVIEW:
  - 出险 has two opposite senses (danger arises vs. escape from danger).
  - 卷层云 keeps an "also written" variant note as if it were a sense.
  - 哥伦布: bare "Columbus" is placed with the explorer.
  - 大宗: "staple" vs "large amount" could merge.
  - 宗主国: "suzerain" vs "mother country" could merge.
  - 山高水险: the literal gloss is kept with the idiom sense.
- Breakdown-senses picks with weak candidate fits:
  - 信用风险: 风 "wind" (风险 is a fixed compound).
  - 劳动保险: 动.
  - 宗派主义: 主/义 (the -ism suffix).
  - 宁宗: 宗 (temple name).
  - 大宗: 宗 "batch" (fits only the large-amount sense).
- **Still open from earlier rounds:** 营销, 直销, 经销商, 病毒营销 and 连销店 still tag 销 "to melt (metal)". Run `backfill-breakdown-senses.js --force` on them.
