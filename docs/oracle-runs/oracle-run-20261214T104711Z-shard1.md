# Oracle run — 2026-12-14T10:47Z (cron shard 1/2, role NEW, zh only)

**Ending:** the batch converged apart from the known stall. The final planner over the batch's own word list printed **3 prompts across 1 script**: `backfill-breakdown-senses --words=扣扣,融融,霍霍`. Those three rows are the all-unclustered stall. Their component characters 扣, 融 and 霍 have no `definitionClusters` and are themselves non-discoverable, so the script skips the rows and never stamps them. A re-run cannot clear them. Every other step printed 0. No guardrail tripped.

## Session budget
| Window | Reading at start | Reading at end | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 10:47Z → ~12:00Z | weekly_all 7% (five_hour not reported) | weekly_all 8% (7.2 precise), weekly_scoped 0% | 1 | none |

Usage rose 7% → 8%. All answers came through the shard oracle files.

## Backup
`server/backups/det-20261214T104711Z-shard1-new-1047.sql.gz`
Restore: `gunzip -c server/backups/det-20261214T104711Z-shard1-new-1047.sql.gz | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words promoted (22)
大长今 28337 (L6), 天庭 28589 (L6), 夹 29175 (L4), 夹克 29179 (L4), 夹塞儿 29181 (L5), 夹子 29183 (L4), 夹尾巴 29185 (L6), 夹带 29189 (L6), 夹心族 29191 (L6), 夹批 29193 (L6), 夹击 29195 (L6), 夹断 29197 (L6), 夹江县 29201 (L6), 夹生饭 29203 (L6), 夹竹桃 29207 (L6), 夹脚拖 29211 (L5), 夹起尾巴 29215 (L6), 夹链袋 29219 (L5), 夹头 29221 (L6), 奥迹 29597 (L6), 奶娘 29781 (L6), 娘 30551 (L5).

**Not ready (left un-promoted):** 扣扣 44655, 融融 96535 and 霍霍 116221. All three are blocked on `backfill-breakdown-senses` (the stall). This is the fourth consecutive shard-1 round where they took 3 of the 25 batch slots. They need an exclusion or a fix for the stall: either stamp the all-unclustered case, or enrich 扣/融/霍 first.

**Corpus after the round:** 48,701 discoverable out of 114,701 zh rows.

## Per script
| Script | Result |
|---|---|
| process-definitions-array, parts-of-speech, icons, word-forms, hsk-level, frequency-score | converged |
| cluster-definitions | 25 updated; no SENSE SPLIT / SENSE RENAMED lines |
| long-definitions | 25 updated, all reviewers accepted. Early drafts for 融融, 霍霍 and 夹起尾巴 cited a chengyu that contains the headword (其乐融融, 磨刀霍霍, 夹着尾巴做人); all were replaced before submission. |
| longdef-citations | 0 prompts; apply updated 0 |
| example-sentences | 22 words generated (扣扣/融融/霍霍 already had sentences). Chain: generate → review → seg-audit → tagger for sentences 0–2, plus repair links for 娘 and 夹. Seg-audits flagged 天冷, 成了, 带孩子, 个人, 考试卷, 个子, 坏了 and 他用. |
| classifier | 22 updated: 11 with a classifier, 11 with none |
| breakdown-senses | 20 updated, 3 skipped (the stall) |
| breakdown-elaboration | 20 generator prompts: 5 null notes and 15 to review. 14 were accepted. 大长今 was rejected (wrong_kind: it is the Korean name written in its own Hanja, not a sound loan) and rewritten as an origin note, which was accepted. |
| superposition-groups | 0 prompts (34 characters already current); apply stamped 20 rows |

## A1.5 pronunciation
No readings were changed.

## Cluster review flags
- ⚠ CLUSTER REVIEW 夹克 (id=29179): 'also pr. [jia2 ke4]' is a pronunciation note placed with the only sense.
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general
- ⚠ CLUSTER REVIEW 夹带 (id=29189): '(hydrology etc) to entrain' placed with 'to carry within it'; it is technical register and could be split.
- ⚠ CLUSTER REVIEW 夹击 (id=29195): 'attack on a flank' is not strictly two-sided; kept with pincer attack.
- ⚠ CLUSTER REVIEW 夹生饭 (id=29203): Taiwan pronunciation note placed with the literal sense.
- ⚠ CLUSTER REVIEW 夹起尾巴 (id=29215): Literal vs figurative split; could be merged since the literal sense is mostly used figuratively.
- ⚠ CLUSTER REVIEW 娘 (id=30551): 'effeminate' is colloquial and can be disparaging; kept as last cluster.

## Breakdown sense review flags (best guesses)
- **大长今, 夹克:** phonetic or name characters, so no real sense applies.
- **夹带 夹:** "to carry under the arm" (really "tuck in / hide among").
- **夹批 批:** the document-handling sense (really "comment / annotate").
- **夹脚拖 拖:** "to drag" (really short for 拖鞋 "slippers").
- **夹链袋 链:** "chain" (really "zipper").
- **奶娘 娘:** "mother" (really "woman / nurse").
- **夹起尾巴 起:** "to get up" (really a directional complement).
- **夹江县, 夹生饭, 夹竹桃 夹:** guesses.

## Guardrail evidence
- Validator-reviewed fields overwritten since 2026-12-14T10:47Z: **0 rows**.
- `discoverable_without_level` = **0**.
- Orphaned breakdown senses: **0 at the start and 0 at the end**.
- Promoted rows missing a core column: **0**.

## Content samples
- **夹心族** (long definition): "People in middle age who must care for their aging parents and their own children at the same time, and feel squeezed by both."
- **夹竹桃** (long definition): "A bushy shrub with long narrow leaves and pink, red or white flowers, often planted along roads. Every part of the plant is poisonous to eat."
- **夹 repair sentences:** 桌上的文件都放在那个红色的【夹】里了 / 他从书包里拿出一【夹】试卷 / 这个【夹】是用来夹头发的
- **Breakdown notes:**
  - 天庭: "“Heaven hall”: the court where the gods hold audience, and by extension an emperor's court."
  - 夹生饭: "“Mixed raw rice”: rice with raw grains mixed in, the picture behind a job botched at the start."
  - 大长今: "“Great Jang-geum”: the Korean heroine's name written in its own Chinese characters, with “great” added as an honorific title."
- **Classifiers:** 夹克 [件], 夹子 [个, 只], 夹生饭 [锅, 碗], 夹竹桃 [棵, 株], 夹脚拖 [双, 只], 奶娘/娘 [个, 位], 大长今 [部]

## Uncertain / for a human
- **娘 "young lady" repair:** the first repair tagged the wrong word, 【娘】子. It was overwritten with 戏里那个卖花的小【娘】唱得真好听。 That sentence is low confidence.
- **夹 noun sentences:** bare 夹 used as a noun ("folder" / "clip") is somewhat unnatural; the review accepted it with low confidence.
- **大长今 note:** the claim that 大 is an honorific title is plausible but unverified.
- **Oracle mode:** every answer was authored and validated by this session.

## Content-policy drops
None.
