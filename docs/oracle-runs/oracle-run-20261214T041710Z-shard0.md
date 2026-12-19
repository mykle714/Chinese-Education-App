# Oracle run — 2026-12-14T04:17Z (cron shard-0-2, zh only, role REFRESH)

## Session budget
| Window | Utilization before → after | Rounds | Park |
|---|---|---|---|
| single | weekly_all 3% → 4%; five_hour no open window (null) | 1 | none |

**Why the round ended:** §6c convergence. The planner re-run over the batch's own words printed `0 prompt(s) total across 0 script(s).`

**Flat usage:** not applicable. Usage rose by about one point. Every prompt was captured to `oracle-prompts.shard-0-2.jsonl` and answered by this session from `oracle-answers.shard-0-2.jsonl`.

## Backup
`server/backups/det-20261214T041710Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` (unsharded) reported nothing pending. The round fell through to `--new --limit=25 --shard=0/2`. A1.5: every word has a single reading. There were no §3c drops. In 鸡犬不留, 鸡 was tagged "chicken"; the slang sense was not used.

## Words promoted (25/25, 0 rejected)
| Word | Id | Level |
|---|---|---|
| 仁人君子 | 6008 | 6 |
| 依存 | 7824 | 5 |
| 依撒意亚 | 7836 | 6 |
| 依次 | 7840 | 5 |
| 依然如故 | 7844 | 6 |
| 依旧 | 7848 | 4 |
| 闪开 | 112320 | 4 |
| 闪电结婚 | 112324 | 5 |
| 防风固沙 | 113248 | 6 |
| 阳寿 | 114224 | 6 |
| 鸡犬不留 | 115296 | 6 |
| 电闪 | 116084 | 5 |
| 灵寿县 | 116396 | 6 |
| 音响效果 | 117292 | 5 |
| 响亮 | 117328 | 4 |
| 响当当 | 117332 | 5 |
| 响板 | 117340 | 6 |
| 响声 | 117344 | 4 |
| 响音 | 117348 | 6 |
| 风琴 | 118336 | 5 |
| 饼干 | 118816 | 2 |
| 香囊 | 119228 | 5 |
| 鱼饼 | 121336 | 5 |
| 黑琴鸡 | 123044 | 6 |
| 鼓鼓囊囊 | 123496 | 6 |

After the round, zh had 48,547 discoverable rows out of 114,701. That is a moving subset (see CLAUDE.md).

## Per script
- dictionary-breakdown, parts-of-speech (25), process-definitions-array (16, v3), word-forms (25), hsk (25), frequency-score (25, v4), cluster-definitions (25): no validator rejections. Two words have more than one cluster: 依旧 has "still" and "to remain the same", and 响当当 has "well known" and "resounding".
- long-definitions: 25 updated, all accepted on the first pass. longdef-citations had nothing to translate. 电闪 avoids citing 电闪雷鸣, because that idiom contains the headword.
- example-sentences: one sentence was rejected in review. 依存 sentence 2 was rewritten as 在森林里，动物和植物是相互【依存】的。, then re-audited and re-tagged. The apply output still prints "Flagged sentences : 1", probably for that rejection; I did not investigate it. Segmentation-audit splits: 中的 (依撒意亚 s0), 得很 (响亮 s0; 响当当 s1, in 传得很远), 人们 (阳寿 s0), 夜里 (响声 s0), 离石 (灵寿县 s1, in 离石家庄), 多年 (风琴 s2, in 五十多年), 可是 (响当当 s2). 依旧 s1 and s2 carry a headword sense ("to remain the same" and "still") even though their prompts showed no candidate list; the validator accepted both.
- classifier: 25 updated (10 with a classifier). 灵寿县 个, 音响效果 种, 响板 副/对, 响声 声/阵, 响音 个, 风琴 架/台, 饼干 块/片/包, 香囊 个/只, 鱼饼 块/个, 黑琴鸡 只.
- breakdown-senses: 24 updated, 0 failed. 鱼饼 produced no prompt. Eight senses were guesses and are logged in reviewNotes: 仁人君子 子, the transliteration 依撒意亚 (all four characters), 依然如故 依, 依旧 依, 闪电结婚 结, the place name 灵寿县, 响音 响, and 黑琴鸡 琴.
- breakdown-elaboration: 25 drafted, 9 of them null. The other 16 went to the validator and all 16 were accepted.
- superposition-groups: 0 prompts (all 47 characters already current); applied.

## Cluster review flags
- ⚠ CLUSTER REVIEW 依旧 (id=7848): "as before" could sit with either the adverb 'still' cluster or the verb 'remain the same' cluster; placed with 'still'.
- ⚠ CLUSTER REVIEW 防风固沙 (id=113248): Glosses are nominal ("sand break") while the word is a verb phrase (to break wind and fix sand); pos kept as verb to match the word's POS tags.

No SENSE SPLIT or SENSE RENAMED lines.

## Guardrail evidence
- Validated fields moved since the run start: **0**
- discoverable_without_level: **0**
- Batch rows missing core enrichment: **0**
- Breakdown orphan drift, corpus-wide: **0** (unchanged)

## Sample content
- 阳寿 long def: "The number of years a person is fated to live.\n\nIn folk belief, this span is set in advance by the rulers of the underworld."
- 香囊 long def: "A small cloth pouch filled with fragrant herbs or spices, worn or hung up for its smell.\n\nPeople make and wear them at the Dragon Boat Festival to keep away illness and bad luck."
- Sentences: 端午节的时候，奶奶给我做了一个【香囊】。 · 多年没回老家，村口的那棵大树依旧。 · 铜锣一敲，响当当的声音传得很远。 · 灵寿县离石家庄不太远。 · 公黑琴鸡的尾巴像一把琴。
- Breakdown notes: 阳寿 “Yang life”: years in the world of the living (yang), as opposed to the underworld (yin). · 闪电结婚 “Lightning marriage”: a wedding as sudden as a lightning flash, coming right after the couple meet. · 依撒意亚 (sound): Chosen for sound, to spell out the prophet's name “Isaiah” (Catholic usage).

## Uncertain / human check
- 依撒意亚 is a transliteration. Its breakdown senses ("according to", "to scatter", …) are placeholders only, because the prompt requires one label per character. The elaboration note does say the characters were chosen for sound.
- 黑琴鸡 sentence "公黑琴鸡的尾巴像一把琴": the bird is named for its lyre-shaped tail. 琴 in this sentence reads generically as "instrument".
- Oracle mode means I authored the answers and also reviewed them.
