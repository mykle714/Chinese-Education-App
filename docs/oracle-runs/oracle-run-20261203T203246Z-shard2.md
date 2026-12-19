# Oracle run 20261203T203246Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T203246Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 九野, 九头鸟, 九龙, 事态发展, 二七区, 五七, 人犯, 保送, 传送服务, 共犯, 冠形词, 冠状, 冠状病毒, 冠脉, 冠军赛, 分送, 加冠, 十七, 十九, 可展曲面, 台胞证, 同犯, 后冠, 吸入, 吸力
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0. Every row has POS, long-def, 3 sentences, frequencyScore, breakdown and a difficulty from 1 to 6 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Corpus after | 35,023 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage | weekly_all 15%, weekly_scoped 0% |

## Promoted (id · pinyin · level)
九野 4290 jiu3 ye3 L6 · 九头鸟 4294 jiu3 tou2 niao3 L6 · 九龙 4298 jiu3 long2 L5 · 事态发展 4634 L5 · 二七区 4666 er4 qi1 qu1 L6 · 五七 4938 L6 · 人犯 5850 L6 · 保送 8202 L5 · 传送服务 9786 L5 · 共犯 12074 L6 · 冠形词 12422 guan1 L6 · 冠状 12426 guan1 L6 · 冠状病毒 12430 L4 · 冠脉 12434 L6 · 冠军赛 12438 guan4 L4 · 分送 13546 L5 · 加冠 15078 jia1 guan1 L6 · 十七 16422 L1 · 十九 16430 L1 · 可展曲面 19074 L6 · 台胞证 19246 L5 · 同犯 20010 L6 · 后冠 20210 hou4 guan1 L6 · 吸入 20550 L4 · 吸力 20554 L5

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin (A1.5) | 25/25. Readings corrected for 二七区 and 后冠. 冠 was checked per word: guan1 for crown/coronary, guan4 for 冠军赛 |
| dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms | 25/25 |
| hsk-level, frequency-score | 25/25 |
| cluster-definitions | 25/25. Multi-cluster: 吸力 (suction / attractive force vs appeal), 九头鸟 (sly person vs legendary bird), 加冠 (noun + verb) |
| long-definitions + citations | 25/25. 九头鸟 was redrafted so it no longer cites the 天上九头鸟 saying (the saying contains the headword). 五七 was trimmed to 185 chars. Citations: 25 stamped |
| example-sentences | 25/25, 75 sentences. Reviewer rejections, each rewritten and then accepted: 事态发展 s1 and s2 (both redone), 加冠 s0 (rewritten as a noun use), 十九 s2. Audit splits: 就是, 他用, 说中, 门把, 种花, 得了, 可是, 就算 (就+算是) |
| breakdown-senses | 22 prompted, 22 updated; 3 needed no prompt. No character was omitted |
| breakdown-elaboration | 13 notes, 12 null; the validator accepted all 13. Origin: 九头鸟, 九龙, 二七区, 冠军赛, 加冠. Image: 五七, 保送, 冠形词, 冠状, 冠状病毒, 冠脉, 可展曲面, 台胞证 |
| superposition-groups | 0 to author (all 44 characters current); applied to stamp |
| classifier | 25 answered. Nine have a classifier: 九头鸟 只, 人犯/共犯/同犯 名·个, 冠状病毒 种, 冠脉 条, 冠军赛 场·届, 台胞证 张·本, 后冠 顶. The generic 个 was deliberately dropped for 冠形词 and 可展曲面 |

## Flags for human review
- `⚠ CLUSTER REVIEW 吸力 (id=20554): Unsure whether suction and physical attraction should be one cluster.` They were kept together; figurative "appeal" is a separate cluster.
- `⚠ SHORT GLOSS REVIEW 后冠 (id=20210) [women's championship title]`. 九头鸟's short gloss was also self-flagged.
- Earlier in the run I also noted clustering judgement calls on 九野 (sky fields vs Nine Provinces), 人犯 and 冠状 (coronary vs crown-shaped). These came from my own notes and could not be recovered verbatim from the apply output.
- **Breakdown-sense gaps** (closest-fit picks, each with a review note):
  - 台 in 台胞证 has no "Taiwan" sense, so it was assigned "platform, stage". This is the most visible gap: the learner sees 台 = platform.
  - 服 in 传送服务 has no "serve" sense.
  - 加 in 加冠 has no "put on / confer" sense.
  - 展 in 事态发展 has no "develop" sense.
  - 毒 in 冠状病毒 was given "poison", for virus.
- **Segment tagging:** in 九头鸟 s1, the re-segmentation left a glued 中的 that the tagger can't split, so it is tagged as a particle.
- **九龙 elaboration:** it tells the boy-emperor eight-hills legend, framed as "legend says". The validator accepted it; worth a glance.

## Sample content
- **九头鸟 long-def:** "A clever, crafty person who is hard to outwit. It is often said half-jokingly of people from Hubei, who are known for being shrewd." / "A monster bird with nine heads from Chinese legend. It was seen as an evil omen that brought bad luck."
- **五七 long-def:** "A ritual held on the 35th day after someone dies. Family gather to burn offerings for the dead. It is one of the seven weekly rites after a death, and often seen as the most important."
- **加冠 sentences:**
  - 在古代，加冠是男子成年的标志。
  - 父亲亲手为儿子加冠。
  - 加冠以后，他就算是成年人了。
- **事态发展 sentences:**
  - 我们会密切关注事态发展。
  - 事态发展的速度比大家想的还快。
  - 我们要先看事态发展，再决定怎么做。
- **冠状病毒 elaboration:** "“Crown-shape illness poison”: the virus wears a spiky crown under the microscope; Latin “virus” itself meant poison."
