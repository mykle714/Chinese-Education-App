# Oracle run 20261202T011713Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| current 5-hour window | session 47%; weekly_all 54% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261202T011713Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
湖南省, 牛奶糖, 玉红省, 瓦莱塔, 生就, 发人深省, 省便, 省城, 省字号, 省市, 省心, 省会, 省治, 省级, 省亲, 省钱, 省电, 石头奶, 福建省, 网模, 羊奶, 老奶奶, 自省, 船模, 莱.

Content screen (§3c): nothing was dropped. 石头奶 is an anatomical/medical term (engorged breasts), not explicit content.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- numbered-pinyin through frequency-score: 25/25.
- cluster-definitions: 25/25. CLUSTER REVIEW lines:
  - 省心: "to cause no trouble" was merged into the main cluster.
  - 石头奶: 头 was assumed to take the neutral tone.
  - 自省: "self-awareness" was merged into the main cluster.
  - 老奶奶: the gloss "(coll.) father's father's mother" looks like a cedict data issue.
  - 莱: archaic single-sense word (the modern name is 藜).
- long-definitions and citations: 25/25.
- example-sentences: 25/25.
  - The audits split 的话, 十五, 才能, 较好, 母带, 得很 and 得了.
  - 7 segment exceptions were stored.
  - 省治's sentence was flagged and rewritten ("Repaired by Opus: 1").
- breakdown-senses: 24/24. Senses were forced where no candidate fits, and each forced pick carries a reviewNote:
  - 玉红省: 省 is the chemistry suffix (-cene); "province" is a placeholder.
  - 瓦莱塔: 塔 is a transliteration syllable.
  - 生就: 就 is resultative.
  - 老奶奶: 奶 is a kinship term; "milk" is a placeholder.
  - 省会: 会 is tagged "a meeting / to meet".
  - 省亲: 亲 is tagged "relative, kin".
- breakdown-elaboration: 24/24.
  - 9 notes were written and the validator accepted all 9. The other 15 got no note.
  - Sound note: 瓦莱塔.
  - Origin notes: 福建省 (Fuzhou + Jianzhou) and 省亲 (the filial visit).
  - 玉红省 got no note: the -cene reading of 省 could not be confirmed.
- superposition-groups: 0 prompts. Apply was still run, which marked all 24 rows complete.
- classifier: 25/25, ran last because POS had to unblock it. Nine words got a classifier:
  - 牛奶糖 块/颗
  - 省城 座/个
  - 省字号 个
  - 省会 个/座
  - 网模 个/位/名
  - 羊奶 杯/瓶
  - 老奶奶 位/个
  - 船模 艘/个
  - 莱 株/棵

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty | 0 |
| Validations created since 01:17Z | 0 |
| discoverable_without_level | 0 |
| Breakdown / sentence sense orphans | nothing pending in the plan |
| zh discoverable (both shards; a moving subset) | 32542 |

## Flags for review
- 老奶奶: cedict's "(coll.) father's father's mother" duplicates "paternal great-grandmother" and is probably wrong.
- 玉红省 and other chemistry names: the breakdown has no "-cene" sense of 省, so learners see "province".
- 莱: the corpus keeps an archaic plant name as a standalone discoverable word.
- This round, 省 in 湖南省 and 福建省 was glossed as province. The "to come to realize" mis-gloss from the last two rounds did not recur here, but the earlier words still carry it.
