# Oracle run 20261214T044708Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | Start | End | Usage before → after | Rounds | Park |
|---|---|---|---|---|---|
| 1 | 2026-12-14 04:47Z | 2026-12-14 05:37Z | weekly_all 4% → 5% (4.4%) | 1 | none |

The round ended under §6c case 1, with one permanent exception. The planner re-run over the batch reports only `backfill-breakdown-senses` for 扣扣, 融融 and 霍霍 (3 prompts, 1 script). These are the known all-unclustered stall: the component characters have no clusters, so the step can never stamp. The planner prints that residue in every round, so I did not loop on it.

A PPE deploy took the DB down at about 05:04Z and interrupted the round. The round resumed after the outage cleared.

## Backup
`server/backups/det-20261214T044711Z-20261214T044708Z-shard1-new.sql.gz`
To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> -d <db>`

## Words promoted (22 of 25)
| Word | id | Difficulty |
|---|---|---|
| 试乘 | 99919 | 5 |
| 变更 | 101455 | 5 |
| 豆腐乳 | 101625 | 5 |
| 豆腐皮 | 101629 | 5 |
| 豆腐花 | 101631 | 5 |
| 丰泽区 | 101727 | 6 |
| 猪链球菌 | 101871 | 6 |
| 费劲 | 102461 | 5 |
| 赤嘴潜鸭 | 103135 | 6 |
| 走火入魔 | 103329 | 6 |
| 超我 | 103559 | 6 |
| 超链结 | 103635 | 6 |
| 迷梦 | 106153 | 6 |
| 追梦 | 106221 | 5 |
| 达朗贝尔 | 107767 | 6 |
| 都更案 | 108799 | 6 |
| 酸梅 | 109343 | 5 |
| 里朗威 | 109633 | 6 |
| 重温旧梦 | 109779 | 6 |
| 金融区 | 110259 | 5 |
| 金融家 | 110261 | 6 |
| 金融改革 | 110263 | 5 |

**Not ready:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221) are blocked by `backfill-breakdown-senses`, the permanent stall described above.

**Corpus after promotion:** 48,569 of 114,701 zh rows are discoverable.

## Per script
- **Earlier steps** (dictionary-breakdown → example-sentences, including long-definitions v16): all applied with 0 failures. longdef-citations exported 0 prompts; I ran apply anyway. example-sentences finished at Updated 22, Failed 0, and stored 2 segment exceptions.
- **breakdown-senses:** Updated 22, Skipped 3, Failed 0.
- **classifier:** 22 answered, Updated 22. 11 words got a classifier: 豆腐乳 块, 豆腐皮 张, 豆腐花 碗, 赤嘴潜鸭 只, 超链结 个/条, 迷梦 场, 都更案 个/件, 酸梅 颗/个, 金融区 个, 金融家 位/名, 金融改革 项.
- **breakdown-elaboration:** 15 elaborated, 7 with no note, 0 failed.
  - 费劲's draft was rejected as restates_definition, and its repair was answered null.
- **superposition-groups:** 0 prompts. Apply reported 22 of 22 complete.
- **backfill-icons** (a required step again since 6f07488d, which landed mid-round): 4 judge passes, all 25 linked, 0 errors.
  - Low-confidence accepts that a human should check:
    - 走火入魔 → "Eyes Cartoon" (score 2)
    - 霍霍 → "Army Knife" (score 2)
  - Score-3 stand-ins:
    - 融融 → "Helping Hand", even though the judge accepted "Hug" in the last pass. icons8 search is nondeterministic, and the link that stuck came from the cached friendship term.
    - 超我 → "Angel With Sword"
    - 达朗贝尔 → "Scientist"
    - 金融家 → "Businessman"
    - 丰泽区 → "City Guide"

## Cluster review flags
- `⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony...`
- `⚠ CLUSTER REVIEW 走火入魔 (id=103329): 'to go overboard' kept with obsession`
- `⚠ SHORT GLOSS REVIEW 走火入魔 [meditation gone astray] → "to lose oneself"`: this gloss is vague.

## Guardrail evidence
| Check | Result |
|---|---|
| Validations overwrite (approve/flag rows rewritten since 04:47Z) | 0 rows |
| `discoverable_without_level` | 0 |
| Orphaned breakdown-sense drift | 0 |

## Sample content
**酸梅** (long definition): "A plum that is smoked or dried and preserved, giving it a dark color and a sour, smoky taste. It is best known as the base of sour plum drink, a cold summer drink brewed with sugar."
Example: 夏天来一杯冰镇酸梅汤，太解渴了。 ("A glass of iced sour plum drink in summer really quenches your thirst.")

**重温旧梦** (long definition): "To go back to an old place, relationship or experience and feel the old times again. It is often said of old lovers or friends getting back together."
Example: 毕业二十年，老同学们回到母校重温旧梦。

## Uncertain / for human review
- The 豆腐 words carry a reading defect: "doù".
- 都更案: breakdown-senses tagged 都 as "capital city"; here it means "urban". In 丰泽区, 泽 was tagged "favor".
- 空心菜 is under-segmented in an example sentence. The audit has no way to report merges.
- One 一家 tag was left without a sense.

## Content-policy drops
None.
