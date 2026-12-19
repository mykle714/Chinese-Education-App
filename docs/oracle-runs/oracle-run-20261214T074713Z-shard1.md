# Oracle run 2026-12-14T07:47Z — shard 1/2 (role NEW, zh only)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-14 07:47Z → ~09:00Z | 6% → 6% (5.8 precise) | 1 | none |

- **How the round ended:** §6c case 1. The planner re-run over the batch (`--shard=1/2 --words=<batch>`) printed **3 prompts across 1 script**: `backfill-breakdown-senses --words=扣扣,融融,霍霍`. That is the known all-unclustered stall: the components of these words have no clusters, so they can never be stamped. It is not new work.
- **Flat usage:** expected on Ultra. A full 25-word round has read around 0.0% weekly before. The answer path was this session: every prompt went through the shard prompts and answers files.

## Backup
`server/backups/det-20261214T074713Z-20261214T074713Z-shard1-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Level | Word | id | Level |
|---|---|---|---|---|---|
| 一块 | 481 | 2 | 今日头条 | 6091 | 5 |
| 不周延 | 2323 | 6 | 今朝 | 6097 | 6 |
| 不连续 | 2905 | 5 | 今音 | 6105 | 6 |
| 事到今日 | 4605 | 5 | 他娘的 | 6161 | 5 |
| 今 | 6075 | 4 | 仙桃 | 6245 | 6 |
| 今世 | 6077 | 5 | 仙桃市 | 6247 | 6 |
| 今人 | 6079 | 5 | 冰袋 | 12627 | 5 |
| 今儿个 | 6081 | 4 | 出庭 | 13101 | 5 |
| 今夜 | 6083 | 3 | 分庭抗礼 | 13411 | 6 |
| 今文经 | 6087 | 6 | 分批 | 13423 | 5 |
| 今日 | 6089 | 1 | 分桃 | 13461 | 6 |

- **Not promoted:** 扣扣 (44655), 融融 (96535), 霍霍 (116221). Promotion reported "not ready: backfill-breakdown-senses" for each (the stall above).
- **Corpus after the run:** 48,635 of 114,701 zh rows are discoverable.

## Per script
- **dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations:** all completed.
  - **Long-definition chain:** 22 generator answers. 16 were accepted and 6 rejected for register; the 6 retries needed 2 compressions and 6 adjudications, and opus won every adjudication.
- **icons:** 22 linked. 分庭抗礼 needed 4 judge passes and 分批 needed 3.
- **example-sentences:** applies updated 19 and then 3, with 0 failures.
  - 4 of 57 audited sentences stored segment exceptions.
  - The sentence-2 audits flagged 上装 (今日头条) and 桃园 (仙桃).
  - 3 sentences were repaired: 古为今用 (今), 今世只想照顾家人, and 今朝有酒今朝醉.
- **classifier:** 15 updated.
  - 今文经 got 部, 仙桃 got 个/颗, and 冰袋 got 个/袋. The other 12 got [].
- **breakdown-senses:** 20 updated, 3 skipped (the stall).
- **breakdown-elaboration:** 21 rows. 11 got no note and 10 got a note.
  - The validator accepted 9 notes.
  - It rejected 分庭抗礼 for a wrong literal translation: 抗 was rendered as "return". The repair was accepted.
- **superposition-groups:** 6 characters updated (庭 续 延 袋 块 娘).
  - 延 has a lone top 丿 tile and 块 has a lone 夬 hook tile. Both are forced by component boundaries.

## A1.5 pronunciation
- 仙桃: unchanged.
- 今儿个: reads "jīn r ge" and was left as it is.

## Cluster review flags (verbatim)
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general
- ⚠ CLUSTER REVIEW 今文经 (id=6087): Second gloss names the scholarly school rather than the texts; kept together as one learner sense.
- ⚠ CLUSTER REVIEW 他娘的 (id=6161): Vulgar expletive; reading given without tone on 的 (de5 expected).
- ⚠ CLUSTER REVIEW 今世 (id=6077): 'this life' (lifetime) vs 'this age' (era) split; could be judged one sense.
- ↪ SENSE RENAMED 今: "current; contemporary" → "current / contemporary" (sentence tags 2 in 2 rows, long-def keys 0, learner picks 0, breakdown rows 0)
- ⚠ SENSE SPLIT 今 (id=6075): "now; the present time" — pointers left orphaned; run reconcile-sentence-senses.js --segments=今

## Breakdown sense review (verbatim)
- 今世: 世: word also means 'this age', where 'age / era' would apply
- 今儿个: 个: colloquial suffix in 今儿个, closest candidate is the classifier
- 今朝: 朝: in 今朝 'morning' has bleached to 'day'

## Guardrails
- validations overwrite check (example-sentences ranAt > 07:47Z): **0 rows**.
- discoverable_without_level: **0**.
- breakdown-sense orphan drift:
  - The first planner run showed 1 orphan: 今天, outside the batch, probably caused by the 今 re-cluster split.
  - A later planner run showed a corpus total of 1 with 0 in the batch.
  - At the end of the round the corpus-wide count is **0**.
- A4 non-null check: all 22 promoted rows are complete.
  - classifier is NULL only on non-nouns.
  - breakdown is NULL only on 今, which is a single character.

## Samples
- **冰袋 long-definition:** "A pouch filled with ice or a frozen gel, held against the body to cool a fever, ease swelling or numb pain from an injury."
- **仙桃 long-definition (peaches sense):** "Magic peaches from Chinese myth that give eternal life to whoever eats them. Peach-shaped buns are common birthday gifts for elders as a wish for long life."
- **分桃 long-definition:** "Refers to love between men, through an allusion to a classic tale. The story tells of a ruler of Wei who shared a half-eaten peach with his male favorite as a sign of affection."
- **Example sentences:**
  - 一块: 周末我们【一块】去爬山吧！ / 妈妈给我切了【一块】西瓜。 / 找完钱，我口袋里只剩【一块】了。
  - 分庭抗礼: 这家小公司现在已经能和大公司【分庭抗礼】了。
  - 仙桃: 传说吃了王母娘娘的仙桃就能长生不老。
- **Clusters:**
  - 一块: together; a piece / chunk; one yuan; aspect / area
  - 今: now / the present; this (day, year); current / contemporary
  - 今朝: the present / this age; today (dialect)
  - 仙桃: Xiantao (city); peaches of immortality
- **Breakdown notes:**
  - 分庭抗礼: “Split the courtyard, match courtesies”: host and guest stood on opposite sides of the yard and bowed to each other as equals.
  - 今朝: “This morning”: the morning stands for the whole day, and so for the present time.
  - 今文经: “Current script classics”: Han scholars' Confucian texts copied out in the script of their own day, not in ancient script.

## Uncertain / to double-check
- **冰袋 classifier** is ["个","袋"]; ["个","只"] would read better. A `--force --words=冰袋` re-apply found 0 entries, so the value stayed as it was.
- **今朝 example sentences:**
  - One is a Wu-dialect sentence in which 白相 was segmented 白/相/相, and its sense tags are imperfect.
  - In 今朝有酒今朝醉, 今朝 is tagged "today (dialect)", but the sense there is literary.
- **他娘的 and 分桃** were handled neutrally, with a register label. No content-policy drops.
- **Slip:** a stray `oracle-plan.js --help` ran a default, unsharded, read-only plan. It reported 50 discoverable rows needing backfill-icons. Nothing was acted on.
