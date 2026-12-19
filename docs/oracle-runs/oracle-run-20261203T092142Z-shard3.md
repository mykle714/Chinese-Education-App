# Oracle run — 2026-12-03 (shard 3/4, zh `--new`, worker role NEW)

## Session budget
| Window | Start → end | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| 1 | 2026-12-03T08:47Z → 09:21Z | weekly_all 2% → 2%; five_hour not reported | 1 | none |

**Ended by:** §6c convergence. The planner re-run over this batch (`--shard=3/4 --words=<batch>`) returned **0 prompts across 0 scripts**. The invocation allows one round only.

## Backup
`server/backups/det-20261203T084713Z-shard3-4-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261203T084713Z-shard3-4-new.sql.gz | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## `--new` round: promoted 25/25 (none rejected, none left behind)
| id | word | reading | level |
|---|---|---|---|
| 3667 | 中耳炎 | zhōng ěr yán | 6 |
| 6795 | 伊顿公学 | yī dùn gōng xué | 6 |
| 8431 | 修读 | xiū dú | 5 |
| 8991 | 假设性 | jiǎ shè xìng | 5 |
| 9683 | 传呼 | chuán hū | 5 |
| 10159 | 尽早 | jǐn zǎo | 4 |
| 10759 | 克林顿 | kè lín dùn | 6 |
| 11907 | 公设比 | gōng shè bǐ | 6 |
| 13071 | 出圈 | chū quān | 5 |
| 13559 | 分销店 | fēn xiāo diàn | 6 |
| 15679 | 劳顿 | láo dùn | 6 |
| 16203 | 北极圈 | běi jí quān | 5 |
| 16279 | 北马其顿 | běi mǎ qí dùn | 6 |
| 16727 | 半工半读 | bàn gōng bàn dú | 5 |
| 17179 | 博客圈 | bó kè quān | 6 |
| 18795 | 古早 | gǔ zǎo | 6 |
| 19063 | 可圈可点 | kě quān kě diǎn | 6 |
| 20979 | 呼呼声 | hū hū shēng | 6 |
| 21007 | 呼机 | hū jī | 5 |
| 21487 | 哈利伯顿 | hā lì bó dùn | 6 |
| 24043 | 圈内人 | quān nèi rén | 5 |
| 24047 | 圈地 | quān dì | 6 |
| 24051 | 圈定 | quān dìng | 6 |
| 113199 | 防滑 | fáng huá | 5 |
| 113947 | 阴婚 | yīn hūn | 6 |

Corpus counter after promotion: **33,848 of 114,701** zh rows are discoverable. These counts come from all workers.

## Per script
| Script | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | All batch rows updated. No validator rejections. |
| A1.5 reading check | 出圈 (id 13071) was set to chū quān, the modern "break out of the circle" reading. cedict also lists chū juàn, "to leave the pen". |
| cluster-definitions | 25 rows. Five CLUSTER REVIEW flags were raised (see below). |
| long-definitions | 25 rows. Retries for 古早 and 圈地 won adjudication. |
| longdef-citations | Stamped. |
| example-sentences | The reviewer rejected 3 sentences (传呼 #0, 半工半读 #0, 呼呼声 #3). All were replaced by accepted retries. The segmentation audit flagged 上都, 上去 (twice), 几年, 完了 and 在台, and they were re-split. Fill prompts were answered for 圈定 and 呼呼声. |
| classifier | 25 updated. 6 rows got a classifier: 伊顿公学 所, 分销店 家, 呼呼声 阵/声, 呼机 个/台, 圈内人 个/位, 阴婚 门/桩. The other 19 are empty arrays. |
| breakdown-senses | 24 updated. Every component was assigned. |
| breakdown-elaboration | 25 written. Sound notes went to 克林顿, 北马其顿 and 哈利伯顿. 伊顿公学 got an origin note. The validator rejected the 圈内人 note (restates_definition), and its repair is no note. The first 伊顿公学 answer did not open with the curly-quoted literal translation, so it was dropped silently. It was re-answered with the correct format and accepted. |
| superposition-groups | 6 characters (呼, 圈, 炎, 设, 销, 顿), 6 updated. |

## Cluster review flags (verbatim)
- CLUSTER REVIEW 克林顿 (id=10759): Bill and Hillary Clinton are different referents but both translate as 'Clinton'; kept as one surname cluster.
- CLUSTER REVIEW 出圈 (id=13071): Reading chu1 quan1 chosen for the modern 'break out of the circle' sense; cedict also lists chu1 juan4 (to leave the pen).
- CLUSTER REVIEW 古早 (id=18795): Mainly Taiwanese usage; also used attributively (古早味 'old-fashioned flavor').
- CLUSTER REVIEW 圈地 (id=24047): 'enclosure' (cf. 圈地运动, the English Enclosure movement) kept with land grab; could be split as a historical sense.
- CLUSTER REVIEW 圈定 (id=24051): Split the figurative 'designate/select' from the literal 'mark out by circling'; ordered figurative first as the more common modern use.
- No SENSE SPLIT or SENSE RENAMED lines were printed this round.

## Guardrail evidence
- No approved or flagged validation row was touched: the `reviewed_touched` count since run start is **0**.
- `discoverable_without_level` = **0**.
- `rows_with_orphaned_sense` (breakdown) corpus-wide = **0**. It did not rise.
- All 25 batch rows have non-null POS, long definition, example sentences, frequency score, breakdown, classifier and difficulty.

## Uncertain / for human review
- **Breakdown senses for transliterations.** 伊顿公学, 克林顿, 北马其顿 and 哈利伯顿 have sound-only characters. Their sense assignments are closest-candidate picks and carry BREAKDOWN SENSE REVIEW notes. 博客圈 客 has the same issue.
- **阴婚 阴 → "yin (principle)".** This is the nearest available cluster. The intended meaning is "the netherworld / of the dead".
- **出圈 reading.** chū quān was chosen over cedict's chū juàn (see the flag above).

## Content-policy drops
None.
