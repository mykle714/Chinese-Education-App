# Oracle run 2026-12-14T14:47:14Z → 15:24:44Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 14:47Z–15:24Z | 9% → 9% | not reported (null) | 1 | none |

**How the round ended:** §6c case 1, convergence. The planner over the 22 promotable words printed `0 prompt(s) total across 0 script(s)` with `--shard=1/2`.

**Flat usage:** `weekly_all` read 9% at both ends of the round. This is expected on Ultra, where a 25-word round has read as 0.0% before. Every answer came through the oracle path: prompts were exported to `oracle-prompts.shard-1-2.jsonl` and answered from `oracle-answers.shard-1-2.jsonl`. This is not a guardrail.

## Backup
`server/backups/det-20261214T144714Z-shard1-2-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261214T144714Z-shard1-2-new.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Batch and promotion (§3b `--new`)
**Batch (25):** 扣扣, 霍霍, 融融, 招摇过市, 持续, 掉书袋, 接续, 推延, 摇, 摇光, 摇战, 摇摇车, 摇笔杆, 摇号, 摇身一变, 摇电话, 改换门庭, 文件夹, 斑纹, 新娘, 方块字, 旅行袋, 时断时续, 时至今日, 书迹

**Promoted (22):** `Considered: 25 | Promoted: 22 | Already discoverable: 0 | Not ready: 3`

| Word | id | Level |
|---|---|---|
| 招摇过市 | 46123 | 6 |
| 持续 | 46447 | 5 |
| 掉书袋 | 47111 | 6 |
| 接续 | 47555 | 6 |
| 推延 | 47637 | 6 |
| 摇 | 48219 | 4 |
| 摇光 | 48221 | 6 |
| 摇战 | 48225 | 6 |
| 摇摇车 | 48229 | 5 |
| 摇笔杆 | 48247 | 6 |
| 摇号 | 48253 | 5 |
| 摇身一变 | 48255 | 6 |
| 摇电话 | 48257 | 6 |
| 改换门庭 | 49835 | 6 |
| 文件夹 | 50889 | 4 |
| 斑纹 | 51103 | 6 |
| 新娘 | 51445 | 4 |
| 方块字 | 51787 | 6 |
| 旅行袋 | 51973 | 4 |
| 时断时续 | 53021 | 6 |
| 时至今日 | 53043 | 5 |
| 书迹 | 54037 | 6 |

**Not promoted (3):** 扣扣 (44655), 融融 (96535) and 霍霍 (116221), each blocked on `backfill-breakdown-senses`. This is the known stall trio: the planner keeps a residue of 1 prompt per word and the step never stamps, the same as in earlier rounds. A human or code fix is needed; looping on them does not help.

**Corpus after:** 48,788 discoverable of 114,701 zh rows. This is a moving subset, since other workers are promoting words too.

## Per script
| Script | Result |
|---|---|
| dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk, frequency | all applied |
| icons | 20 linked; 推延 and 方块字 stamped with iconId NULL |
| cluster-definitions | Updated 22 |
| long-definitions | 22 written. 持续 needed one retry. |
| citations | done |
| example-sentences | 22 written. 20 landed on the main apply. 招摇过市 and 接续 needed 2 more audit links (answered with a `[]` audit, then the labeler) before they wrote. 5 segment exceptions stored. A labeler answer for 中 needed an override. |
| classifier | Updated 22. 9 nouns got a classifier: 摇光 [颗], 摇摇车 [台,辆], 摇号 [次], 文件夹 [个], 斑纹 [条,道], 新娘 [位,个], 方块字 [个], 旅行袋 [个,只], 书迹 [幅,件] |
| breakdown-senses | Updated 20; trio skipped |
| breakdown-elaboration | 21 processed: 13 notes written, 8 null. 摇光's answer ran over the 100-character cap, so it became null (the name's origin is not firmly attested). 书迹's answer also ran over the cap and was shortened. The reviewer rejected 摇战 for sense_correction; its repair was accepted. The reviewer rejected 时断时续 and 时至今日 as restates_definition; both were repaired to null. |
| superposition | 0 prompts; apply reported "21 of 21 word rows complete" |

## Review flags (verbatim)
- ⚠ CLUSTER REVIEW 摇战 (id=48225): Whole word is literary/rare; no register split needed since both glosses share it.
- ⚠ CLUSTER REVIEW 摇电话 (id=48257): Word itself is old-fashioned (crank telephones); both glosses kept together.
- ⚠ CLUSTER REVIEW 文件夹 (id=50889): Computer folder and paper file folder kept together as one object type.
- ⚠ CLUSTER REVIEW 时至今日 (id=53043): 'at this late hour' could be read as a separate sense (so late in the day); kept with 'even now'.
- ⚠ CLUSTER REVIEW 掉书袋 (id=47111): 'a person who does so' only makes sense relative to the verb sense; split as a noun cluster.
- ⚠ CLUSTER REVIEW 持续 (id=46447): 'preservation' is an unusual gloss for 持续 (likely from 持续保存-type contexts); kept as its own cluster — check whether it belongs in the source definitions at all.
- ⚠ CLUSTER REVIEW 持续 (id=46447): 'sustainable' split from the verb sense as an attributive use (可持续); could arguably merge.
- ⚠ CLUSTER REVIEW 摇 (id=48219): 'to crank' (摇把手, 摇车窗) and 'to row' (摇橹) split from shaking as distinct actions; could be seen as one turning/swinging motion.
- ⚠ SHORT GLOSS REVIEW 改换门庭 (id=49835) [to switch patrons]: "to switch one's allegiance to a new patron" → "to switch patrons"
- ⚠ BREAKDOWN SENSE REVIEW 时断时续: 时: 时…时… = 'at times'; no exact label, 'time; a period' closest
- ⚠ BREAKDOWN SENSE REVIEW 时至今日: 至: 'to arrive' (time has arrived at) vs 'to / until' both arguable
- ⚠ BREAKDOWN SENSE REVIEW 书迹: 书: 书迹 = traces of writing/calligraphy; 'to write' chosen over 'book'

## Content samples
**Long definitions**
- 摇光: "The star at the very end of the handle of the Big Dipper. In old Chinese star lore it was the seventh of the seven stars of the Northern Dipper."
- 摇号: "A draw where numbers are picked at random to decide who gets something in short supply. In China it is best known for car license plates and school places."
- 方块字: "A name for Chinese writing that points to how each character fits into a neat square, unlike letters strung together in a line."
- 持续 (noun cluster, after the retry): "The keeping up of something so that it does not stop or fade away, such as a tradition, a supply or a steady effort."

**Example sentences:** 这场大雨【持续】了三天。 / 老人摇着小船慢慢过了河。 / 请把车窗摇下来一点。 / 爷爷指着北斗的尾巴说，那颗就是摇光。 / 父亲一直希望儿子能改换门庭。 / 他开着新跑车，在街上【招摇过市】。 / 下一位同学【接续】了他的发言。

**Breakdown elaborations**
- 掉书袋: “Swing the book bag”: waving your bag of books around so others notice how much you have read.
- 摇电话: “Crank the telephone”: old phones had a handle you turned to ring the operator before you could talk.
- 方块字: “Square block characters”: each Chinese character fills its own square, unlike letters strung in a line.
- 改换门庭: “Change the gate and hall”: the gate and courtyard stand for a family's standing, so changing them means rising in status.

## Guardrail evidence (§5)
- `discoverable_without_level` = **0**
- Validated-field check since 2026-12-14T14:47:14Z: **0 rows**. No approved or flagged field was written.
- Orphaned breakdown senses: **0** at the start and **0** at the end, so no drift was created.
- All 22 promoted rows have `longDefinition`, `exampleSentences`, POS, `frequencyScore`, `breakdown` and `difficulty` filled in.

## Uncertain / for a human
- 持续's 'preservation' gloss may not belong in the source definitions at all.
- 摇光's breakdown elaboration was left null because the origin of the star name is uncertain.
- The stall trio (扣扣/融融/霍霍) still needs a fix in breakdown-senses (see the `oracle-breakdown-senses-unclustered` memory).

## Disclosure
In oracle mode the same session authors the answers and also acts as reviewer, both in the validator chains (elaboration review and breakdown-sense review) and in the cluster self-review. The flags above are where I judged my own answers to be uncertain.

## Content-policy drops
None.
