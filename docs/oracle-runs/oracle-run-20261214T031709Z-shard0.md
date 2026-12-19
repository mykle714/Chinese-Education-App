# Oracle run — 2026-12-14T03:17Z (cron shard-0-2, zh only, role REFRESH)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| single | weekly_all 2% → 3% (seven_day 2.3% precise); five_hour no open window (null) | 1 | none |

**Why the round ended:** §6c convergence. The planner re-run over the batch's own words printed `0 prompt(s) total across 0 script(s).`

**Flat usage:** not applicable. Usage rose by about one point. Every prompt was captured to `oracle-prompts.shard-0-2.jsonl` and answered by this session from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261214T031709Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` (unsharded) reported nothing pending. The round fell through to `--new --limit=25 --shard=0/2`. There were no §3c drops. 闪族 ("the Semites") was authored neutrally.

## Words promoted (25/25, 0 rejected)
| Word | Id | Level |
|---|---|---|
| 薄饼 | 95008 | 4 |
| 行囊 | 97112 | 5 |
| 补充量 | 97816 | 6 |
| 西充 | 98364 | 6 |
| 设伏 | 99672 | 6 |
| 警犬 | 101240 | 5 |
| 起伏 | 103404 | 5 |
| 军旅 | 104880 | 6 |
| 追还 | 106292 | 6 |
| 退还 | 106364 | 5 |
| 还价 | 108356 | 4 |
| 还原真相 | 108360 | 6 |
| 还报 | 108364 | 6 |
| 还击 | 108368 | 5 |
| 还本 | 108372 | 6 |
| 还乡 | 108380 | 6 |
| 铁琴 | 111684 | 6 |
| 长寿 | 111924 | 4 |
| 闪光灯 | 112280 | 4 |
| 闪动 | 112284 | 5 |
| 闪失 | 112288 | 6 |
| 闪射 | 112292 | 6 |
| 闪族 | 112296 | 6 |
| 闪痛 | 112304 | 6 |
| 闪过 | 112316 | 5 |

After the round, zh had 48,500 discoverable rows out of 114,701. That is a moving subset (see CLAUDE.md).

## Per script
- dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions: all answered and applied with no validator rejections.
- long-definitions: three answers were re-authored after the reviewer step. 薄饼 had added "pizza" commentary. 还价 cited 讨价还价 and 还乡 cited 衣锦还乡; both idioms contain the headword. longdef-citations exported 0 prompts and was applied anyway.
- example-sentences: one flagged sentence (闪射) was repaired, giving "他的眼睛里闪射着兴奋的光芒。". Segment exceptions: 4 tokens on 4 of 72 audited sentences. Two resegmentations: 你好 → 你/好 and 就要 → 就/要. 一家 in "他开了一家小饭馆" was stored with no sense, because no candidate cluster fit (numeral + classifier usage).
- classifier: 25 updated. 薄饼 张/块, 行囊 个/件, 警犬 只/条, 铁琴 架/台, 闪光灯 个/盏, 闪痛 阵; the rest have none.
- breakdown-senses: 25 updated. Several guesses are noted in the reviewNotes: 西充 充 (place-name), 闪族 闪 (transliteration of Shem), 闪失 闪 "to sprain", 起伏 伏 "lie prone".
- breakdown-elaboration: 25 drafted (15 null) and 10 sent to the validator. 8 were accepted. 起伏 and 闪痛 were rejected as restates_definition and repaired to null. Final count: 8 notes, 17 null.
- superposition-groups: 0 prompts (all 39 characters already current); applied.

## Cluster review flags
- 补充量 (id=97816): technical term ambiguous
- 起伏 (id=103404): ups and downs vs undulation could merge
- 薄饼 (id=95008): 'pizza' regional/older usage
- 退还 (id=106364): refund vs give back could be one sense

No SENSE SPLIT or SENSE RENAMED lines.

## Guardrail evidence
- Validated fields moved since the run start: **0**
- discoverable_without_level: **0**
- Batch rows missing core enrichment: **0**
- Breakdown orphan drift, corpus-wide: **0**

## Sample content
- 还价 long def: "To answer a seller's price with a lower offer of your own. It is a normal part of shopping at street markets, where the first price is rarely the final one."
- 闪族 long def: "The peoples who speak or spoke Semitic languages, such as Arabs, Jews and the ancient peoples of the Middle East."
- 闪射 sentence: 阳光照在湖面上，闪射出金色的光。 / "Sunlight fell on the lake, and it shone with golden light."
- 行囊 sentence: "He shouldered his travel bag, and went south alone."
- Breakdown notes: 还价 “Return price”: answer the seller’s price with a lower one of your own. 闪族 (sound): 闪 renders the sound of “Shem”, the biblical ancestor of the Semites; 族 means people.
- Clusters: 薄饼 [pancake, pizza]; 起伏 [ups and downs, to undulate]; 退还 [to return / give back, to refund].

## Uncertain — worth a human look
- 闪族's breakdown note has kind "sound" but also glosses 族. The word is half transliteration and half native.
- 西充 (a county in Sichuan): the 充 sense tag is a guess.
- 闪失: the 闪 = "to sprain" tag is plausible but unverified.
- Oracle mode means this session authored the answers and also reviewed them.
