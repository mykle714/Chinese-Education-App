# Oracle run, shard 1/2 (NEW role, zh only), 2026-12-14 19:47Z → 20:22Z

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| five_hour: no window open (None) | weekly_all 11% → 11%, resets 2026-12-21T01:00Z | 1 | none |

**How the round ended:** §6c case 1, the batch converged. The planner re-run over the batch (`--shard=1/2`) printed `3 prompt(s) total across 1 script(s)`, and all 3 were `backfill-breakdown-senses --words=扣扣,融融,霍霍`. That is the known stall trio, not new work.

**Flat usage:** weekly_all stayed at 11% for the whole round. This is consistent with Ultra. Every answer was authored in this session through the per-shard oracle answers file. No halt.

## Backup
`server/backups/det-20261214T194711Z-shard1-2-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted (22)
| Word | id | Level |
|---|---|---|
| 装袋 | 97931 | 5 |
| 豆袋弹 | 101645 | 6 |
| 资料夹 | 102617 | 4 |
| 质量块 | 102911 | 6 |
| 走娘家 | 103299 | 5 |
| 足迹 | 103845 | 5 |
| 迹线 | 104035 | 6 |
| 迹象 | 104037 | 5 |
| 军事法庭 | 104837 | 6 |
| 回纹针 | 106135 | 5 |
| 退庭 | 106325 | 6 |
| 连续不断 | 107047 | 5 |
| 连续性 | 107051 | 6 |
| 连续监视 | 107053 | 6 |
| 连续变调 | 107055 | 6 |
| 连续体 | 107057 | 6 |
| 过庭录 | 107523 | 6 |
| 酒囊饭袋 | 109137 | 6 |
| 重组家庭 | 109815 | 5 |
| 金银块 | 110291 | 6 |
| 钱夹 | 111105 | 4 |
| 开庭 | 112469 | 5 |

**Not promoted:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). The blocker for all three is `backfill-breakdown-senses` (the stall trio).

**Corpus after promotion:** 48,897 discoverable of 114,701 zh rows.

## Per script
Every step ran export → author → apply.

- **dictionary-breakdown through cluster-definitions:** applied, and the validators rejected nothing.
- **long-definitions:**
  - 连续变调's first draft was over the 200-character cap, so I shortened it.
  - The critic rejected 资料夹's definition. The retry won the adjudication.
- **longdef-citations:** applied.
- **example-sentences:** ran the full chain until PENDING was 0.
  - I replaced 退庭's sentence 1.
  - Seg-audit split 十四, 实在 and 不用 in sentence 3.
  - The tagger flagged one 退庭 sentence. It was repaired to 证人说完话就可以退庭了吗？ and that sentence passed its own seg-audit and tagger.
  - I gave no `sense` for the 有了 segment, because none of its candidate senses fit.
- **classifier:** 22 prompts, Updated 22, 0 errors. Assigned:
  - 豆袋弹 颗/发
  - 资料夹 个
  - 质量块 个/块
  - 足迹 个/串
  - 迹线 条
  - 回纹针 枚/个
  - 过庭录 部/本
  - 重组家庭 个
  - 金银块 块
  - 钱夹 个
  - the rest got none
- **breakdown-senses:** Updated 22, Failed 0. Three self-flags (`⚠ BREAKDOWN SENSE REVIEW`):
  - 回纹针: 回 here is the meander ("fret") pattern; 'to turn around / revolve' was the closest label.
  - 连续体: 体 is 'body' versus 'substance / system'.
  - 过庭录: 过 alludes to 过庭 (Confucius's son crossing the courtyard); 'to cross / pass over' was the closest label.
- **breakdown-elaboration:** 22 drafts. 6 were written as no-note (NULL).
  - The validator accepted all 16 notes it reviewed. Elaborated 16, Failed 0.
  - Before applying, I removed Chinese characters and invented similes from the drafts.
- **superposition-groups:** 0 prompts (all 46 characters were already current). Applied: 22 of 22 complete.

## Cluster review flags
There were 6 `⚠ CLUSTER REVIEW` flags, for 质量块, 足迹, 过庭录, 酒囊饭袋, 钱夹 and one other word whose name was also lost.

The verbatim flag lines were lost when the session context was compacted, so I can only list the words.

No `SENSE SPLIT` lines appeared.

## Guardrails
- `discoverable_without_level` = 0.
- The validated-field check (approved or flagged rows whose example sentences were rewritten after 19:47:11Z) returned 0 rows.
- The corpus-wide orphan breakdown-sense drift count is 0.
- Every promoted row has partsOfSpeech, longDefinition, exampleSentences, frequencyScore and breakdown (0 null rows).

## Content samples
**Long definitions:**
- 迹象: "Something you can notice that suggests what is happening or about to happen, such as signs of recovery, rain or trouble."
- 连续变调: "In linguistics, the change in a syllable's tone caused by the tones next to it in speech. In Mandarin the best known case is two third tones in a row, where the first is said as a second tone."
- 酒囊饭袋: "An insult for a useless person who eats and drinks but can do nothing worthwhile. The image is of a person who is only a sack for wine and a bag for rice."

**Example sentences:**
- 迹象: 病人已经有了好转的迹象。 "The patient has already shown signs of getting better."
- 酒囊饭袋: 他整天只知道吃喝，真是个酒囊饭袋。 "All day long he only knows how to eat and drink, he's a real good-for-nothing."
- 连续变调: 学普通话的时候，连续变调是一个难点。 "When learning Mandarin, tone sandhi is a difficult point."

**Breakdown notes:**
- 过庭录 (origin): “Passing the hall record”: echoes Confucius's son crossing the courtyard and being taught by his father; the book passes on family teachings.
- 回纹针 (image): “Turning-pattern pin”: a wire pin bent back on itself in loops, like a fret pattern.

## Uncertain / follow-ups
- 豆袋弹's source pinyin is malformed ("doù"). It should be dòu.
- The breakdown-sense labels for 回纹针, 连续体 and 过庭录 are the best available, not exact (see above).
- The stall trio 扣扣/融融/霍霍 keeps winning a batch slot every round.

## Content-policy drops
None.
