# Oracle run 20261214T014709Z — shard 1/2, zh, role NEW (one round)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| single (cron round) | 1% → 2% (1.1 precise) | 1 | none |

Ended by §6c: the planner over the batch returned **2 prompts / 1 script** (backfill-breakdown-senses for 扣扣, 霍霍).
These are the known all-unclustered stall: their component characters 扣 and 霍 have no `definitionClusters`, so the script
skips them without a stamp and the planner keeps listing them. Per the standing note, I did not loop on it.
Flat-usage check: N/A (the reading rose).

## Backup
`server/backups/det-20261214T014709Z-20261214T014709Z-shard1-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words
Batch (25): 会泽,扣扣,更衣,有劲,有机可乘,朗朗上口,杜伊斯堡,板鸭,桥头堡,梅,梅斯梅尔,梅森素数,梅洛,梅纳德,梅花拳,梅西,毛鸭蛋,汉堡,江泽民,泽州,海德堡,海森堡,深泽县,监禁,霍霍

Promoted (23, id → difficulty): 更衣 53957→5, 会泽 54253→6, 有劲 54441→4, 有机可乘 54569→6, 朗朗上口 54821→5, 杜伊斯堡 55637→6,
板鸭 56145→5, 梅 57369→4, 梅斯梅尔 57377→6, 梅森素数 57381→6, 梅洛 57389→6, 梅纳德 57393→6, 梅花拳 57397→6, 梅西 57401→5,
桥头堡 58905→6, 毛鸭蛋 61205→6, 江泽民 62309→5, 海德堡 64773→6, 海森堡 64805→6, 深泽县 65605→6, 汉堡 67317→3, 泽州 67805→6, 监禁 76833→5.

Not promoted: 扣扣 (44655) and 霍霍 (116221), both blocked on backfill-breakdown-senses (all-unclustered components 扣 and 霍).
They will be promoted once 扣 and 霍 get clusters, or once the script stamps the all-unclustered case. That fix is a design call for the user.

Corpus after the round: 48,427 discoverable of 114,701 zh rows.

## Per script
| Script | Result |
|---|---|
| word-forms / hsk-level / frequency-score | 22 each |
| cluster-definitions | 25 |
| long-definitions | 25; 更衣 and 监禁 drafts rejected for comments_on_register, retries won |
| longdef-citations | 0 prompts; apply run |
| example-sentences | Converged over many links. Last links: 3 audits (记得住, 堡上都, 好吃的), 22 taggers (20 + 2), 2 audits (觉得很), 2 taggers |
| classifier | 22 updated. 板鸭 只; 梅 棵/朵/颗; 桥头堡 座; 毛鸭蛋 个/颗; 汉堡 个; the rest [] |
| breakdown-senses | 22 updated; 2 skipped (stall above) |
| breakdown-elaboration | 21 drafts and 17 validator reviews. 梅花拳's note was rejected as folk_etymology and the repair answered null |
| superposition-groups | 0 to author (40 characters already current) |

## A1.5 pronunciation
All readings matched the cedict primary reading; none changed.

## Cluster review flags
- ⚠ CLUSTER REVIEW 板鸭 (id=56145): (slang) Spain: cedict gives this reading capitalized (Ban3 ya1) as a separate proper-noun entry; same syllables, kept same reading
- ⚠ CLUSTER REVIEW 桥头堡 (id=58905): gateway vs bridgehead-as-base for expansion are close; split kept

Breakdown-sense review: the transliteration characters in 杜伊斯堡, 梅纳德, 海德堡, 汉堡 and others have no phonetic label, so each got a best-guess label. 泽 in 深泽县 and 泽州 is a place name.

## Guardrails
- Validator-approved or flagged fields moved: 0
- discoverable_without_level: 0
- Orphaned breakdown senses, corpus-wide: 0
- Newly promoted rows missing a required column: 0

## Content samples
- 板鸭 (Spain sense), long definition: "A joking internet name for Spain. It came about because the shape of the country on a map was said to look like a flattened salted duck."
- 霍霍, long definition: "The scraping sound a knife or sword makes when it is rubbed on a stone to sharpen it. It is best known from the old Ballad of Mulan, where a brother sharpens a knife to kill a pig for her homecoming."
- 梅, long definition: "The Chinese plum tree, its sour fruit, or its flowers, which open in late winter. Because the blossoms bloom in the cold before other flowers, they stand for strength in hard times."
- Retried example sentences: 更衣 "演出开始前，演员们都在后台【更衣】。"; 有劲 "这个游戏挺【有劲】的，我们再玩一次吧。"
- Elaboration notes: 毛鸭蛋 "“Feathered duck egg”: the egg holds a duckling that has already begun to grow feathers."; 桥头堡 "“Bridge end fortress”: a fort guarding the far end of a bridge, the foothold for pushing further in."

## Uncertain / for human review
- **Sense tags lost in the first tagger set (22 prompts).** I answered it without viewing the candidate labels, so some labels were not among the candidates. The script drops those silently (`validSenses.has`), so those segments were stored with no sense tag. Likely affected: 特别, 好 (complement), 前, 后台, 一直. Later sets were checked against the candidates.
- 老 in a university name was tagged "old (of people)". Low confidence.
- 霍霍's slang sense "squander" was not added. 有机可乘's word-form is the noun "chance".
- 扣扣, 监禁 and 霍霍 had no example-sentence prompts.
- 更衣's elaboration is an "origin" note about the toilet euphemism (robes rearranged). The validator accepted it; worth a glance.
- In the elaboration chain I re-exported once mid-chain, which overwrote the prompts file. I restored it by re-running apply (an export writes nothing). No data effect.

## Content-policy drops
None.
