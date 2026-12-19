# Oracle run — 2026-12-14, shard 1/2 (NEW worker, zh only)

## Session budget
| Window | Start | End | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|---|
| 1 | 2026-12-14T17:47Z | 2026-12-14T18:27Z | ~10% → 10.2% (reads 11 rounded) | 1 | none |

**How the run ended:** the round converged (§6c case 1, with an exception). The final planner run over the batch, with `--shard=1/2`, printed `3 prompt(s) total across 1 script(s)`. All 3 prompts are `backfill-breakdown-senses` for 扣扣/融融/霍霍, the known stall trio. Their component characters have no clusters, so the step can never stamp them. They were deliberately not looped on.

**Flat usage:** about +0.2 points over a full 25-word round. Ultra-plan readings were already observed near-flat (see the skill's §6b Ultra note). Every answer came from this session through `BACKFILL_ORACLE_ANSWERS`, and every apply drew from authored promptIds, so this reading does not suggest answers came from outside the session.

## Backup
`server/backups/det-20261214T174712Z-shard1-2-new.sql.gz`.
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted to discoverable (22)
| id | word | pinyin | level |
|---|---|---|---|
| 77437 | 眉批 | mei2 pi1 | 6 |
| 78453 | 石庭 | shi2 ting2 | 6 |
| 79899 | 神迹 | shen2 ji4 | 5 |
| 80155 | 福袋 | fu2 dai4 | 5 |
| 80927 | 种块 | zhong3 kuai4 | 6 |
| 82629 | 箱庭 | xiang1 ting2 | 6 |
| 83103 | 米袋子 | mi3 dai4 zi | 6 |
| 84019 | 纹 | wen2 | 5 |
| 84021 | 纹喉凤鹛 | wen2 hou2 feng4 mei2 | 6 |
| 84023 | 纹层 | wen2 ceng2 | 6 |
| 84025 | 纹章 | wen2 zhang1 | 6 |
| 84027 | 纹丝不动 | wen2 si1 bu4 dong4 | 6 |
| 84035 | 纹胸织雀 | wen2 xiong1 zhi1 que4 | 6 |
| 84043 | 纹风不动 | wen2 feng1 bu4 dong4 | 6 |
| 84657 | 组块 | zu3 kuai4 | 6 |
| 85557 | 网袋 | wang3 dai4 | 5 |
| 86465 | 续 | xu4 | 5 |
| 86467 | 续保 | xu4 bao3 | 6 |
| 86469 | 续假 | xu4 jia4 | 6 |
| 86471 | 续增 | xu4 zeng1 | 6 |
| 86481 | 续编 | xu4 bian1 | 6 |
| 86483 | 续航 | xu4 hang2 | 5 |

**Not promoted:** 扣扣 (44655), 融融 (96535), 霍霍 (116221). The blocker is `backfill-breakdown-senses`, the permanent stall trio. A later round should not loop on them.

**Corpus count after the round:** 48,853 discoverable out of 114,701 zh rows. Discoverable is a moving subset.

## Steps run
dictionary-breakdown, process-definitions-array, parts-of-speech, backfill-icons, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration, superposition-groups.

The superposition-groups export had 0 prompts; the apply stamped all 20 rows.

**Retries and rejections:**
- **Long definitions:** the reviewer rejected the first drafts for 纹层, 组块 and 福袋; the revisions won. 纹层's example sentence at index 2 was replaced.
- **Short gloss:** "stripe-throated yuhina" was over the 20-character cap and became "yuhina".
- **Breakdown elaboration:** 20 drafted. The validator rejected 4:
  - 米袋子 said "city's" grain supply → changed to "public's".
  - 纹丝不动 had an invented "ripple" → changed to “Not a trace, not a thread moves”.
  - 纹风不动 had invented imagery → changed to no note.
  - 续保 only restated the definition → changed to no note.

## A1.5 pronunciation
All readings were left as stored. None needed changing.

## Cluster review flags (verbatim)
- `⚠ CLUSTER REVIEW 纹风不动 (id=84043): 'also written 文風不動|文风不动' is a variant-spelling note, not a gloss; kept in the only cluster.`
- `⚠ CLUSTER REVIEW 续假 (id=86469): pos includes verb (to extend one's leave) though glosses are nominal.`
- `⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept together (其乐融融 = happy and harmonious); could be split.`

No `SENSE SPLIT` or `SENSE RENAMED` lines appeared.

## Guardrail evidence
- discoverable_without_level = 0.
- Validated-field check since 2026-12-14T17:47:12Z: 0 rows.
- Orphaned breakdown senses, corpus-wide: 0.

## Sample content
- **Long definitions:**
  - 福袋: "A sealed bag of goods sold for one set price… Stores sell them around New Year."
  - 续航: "How long a phone, laptop or electric car can work before its battery needs charging…"
  - 箱庭: "A kind of therapy where a person arranges small figures in a tray of sand…"
- **Example sentences:**
  - 福袋: 新年第一天，商店门口排队买【福袋】的人很多。
  - 续: 服务员，请帮我们【续】点儿茶水。
  - 续航: 这款手机的【续航】很长，充一次电能用两天。
- **Breakdown notes:**
  - 眉批: “Eyebrow comment”: the top margin sits above the text like an eyebrow, where readers jot notes.
  - 续航: “Continue sailing”: first said of ships and planes going on without refueling, now of batteries.

## Uncertain — worth a human look
- 纹's example sentence uses bare 纹.
- In 眉批's sentence, 金圣叹 is segmented one character at a time.
- process-definitions now prepends the short glosses "yuhina" (纹喉凤鹛) and "battery life" (续航).
- 纹喉凤鹛 and 纹胸织雀 are obscure bird names.
- 纹胸织雀 got no icon (all candidates were below the score floor).
- 续航's breakdown note asserts that the ship/plane sense is older. That is plausible, but nobody checked it.

## Content-policy drops
None.
