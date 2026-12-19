# Oracle run — 2026-12-14T09:47Z (cron shard 1/2, role NEW, zh only)

**Ending:** the batch converged. The final planner over the batch's own word list printed **3 prompts across 1 script**: `backfill-breakdown-senses --words=扣扣,融融,霍霍`. This is the known all-unclustered stall: these rows' component characters have no clusters, so they are never stamped and a re-run cannot clear them. Every other step printed 0. No guardrail tripped.

## Session budget
| Window | Reading at start | Reading at end | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 09:47Z → 10:22Z | weekly_all 7% (five_hour not reported) | weekly_all 7%, weekly_scoped 0% | 1 | none |

Usage stayed flat at 7% for this round. That is ordinary on Ultra: the previous round moved 6 → 7 and the reading is an integer. All answers came through the shard oracle files.

## Backup
`server/backups/det-20261214T094709Z-shard12-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261214T094709Z-shard12-new.sql.gz | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words promoted (22)
吹气 20633 (L4), 吹灰 20635 (L5), 吹牛 20639 (L4), 吹牛皮 20641 (L5), 吹管乐 20645 (L6), 吹叶机 20651 (L5), 吹风机 20655 (L4), 吹鼓手 20657 (L6), 告吹 20743 (L6), 周延 20825 (L6), 单亲家庭 22755 (L5), 国际法庭 24347 (L5), 地块 24885 (L5), 坐龙庭 25209 (L6), 块儿八毛 26061 (L5), 块根 26063 (L6), 块状 26065 (L5), 块菌 26067 (L6), 块头 26069 (L5), 寿桃包 26775 (L5), 大批特批 27821 (L6), 大相径庭 28083 (L6).

**Not ready (left un-promoted):** 扣扣 44655, 融融 96535 and 霍霍 116221, all blocked on `backfill-breakdown-senses` (the permanent stall). These three now lead **every** shard-1 `--new` batch and cost 3 of its 25 slots each round. They need either an exclusion or a fix for the stall.

**Corpus after the round:** 48,679 discoverable out of 114,701 zh rows.

## Per script
| Script | Result |
|---|---|
| Initial planner | 304 prompts across 14 scripts |
| dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | converged (PENDING 0) |
| icons | 4 passes. 吹叶机 got a low-confidence Leaf icon; 大相径庭 got "Opposite Opinion". |
| cluster-definitions | converged; no SENSE SPLIT / SENSE RENAMED lines |
| long-definitions | All reviewers accepted. Overlong drafts for 坐龙庭 and 寿桃包 were shortened. A 融融 draft cited a chengyu containing the headword and was replaced. |
| longdef-citations | converged |
| example-sentences | Chain: generation → review → rewrite → seg-audit → tagger, repeated for sentences 1–3, plus an extra 地块 sentence (audit `[]`, then tagged). Seg-audits flagged 人们, 得很, 不用找, 不要, 不着, 种植 (in 这种植物), 坏了, 家的/大多. |
| classifier | 22 prompts, 22 updated: 8 with a classifier, 14 with none |
| breakdown-senses | 22 updated, 3 skipped (the stall) |
| breakdown-elaboration | 22 generator prompts. 13 notes went to review: 10 accepted and 3 rejected. 吹牛 was rejected as invented_imagery and retried as null. 吹牛皮 was rejected as folk_etymology and retried with a hedge. 告吹 was rejected as invented_imagery and rewritten. Both rewrites were accepted. |
| superposition-groups | 0 prompts (all 41 characters already current); apply stamped 22 rows |

## A1.5 pronunciation
No readings were changed. 寿桃包's stored pinyin is "shoù táo bāo", the same misplaced-tone-mark-on-"ou" quirk as 厚古薄今 and 受夹板气 last round.

## Cluster review flags
- ⚠ CLUSTER REVIEW 吹牛 (id=20639): 'to chat' is a dialectal sense; split off on register — verify it should remain a separate cluster
- ⚠ CLUSTER REVIEW 周延 (id=20825): logic-technical sense split on register; could arguably merge with 'exhaustive'
- ⚠ CLUSTER REVIEW 坐龙庭 (id=25209): 'to ascend the throne' (an event) vs 'to reign' (a state) kept together; could split
- ⚠ CLUSTER REVIEW 块儿八毛 (id=26061): reading uses a separate 'r' syllable for erhua; pos 'numeral' for an amount phrase is approximate
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general

## Breakdown sense review flags
- 吹管乐: 乐 → "happy / cheerful". The real sense is yuè "music", but no music sense exists among 乐's clusters. **This is a gap in 乐's clusters**, and the note shows a wrong gloss.
- 告吹: 告 → "to tell / inform" (really "declare")
- 单亲家庭: 亲 → "relative, kin" (really "parent")
- 块菌: 菌 → "fungus / mold" ("mushroom" is also defensible)
- 寿桃包: 包 → "bag / package". The real sense is "steamed bun"; 包 has no bun cluster.

## Guardrail evidence
- Validator-reviewed fields overwritten since 2026-12-14T09:47:09Z: **0 rows**.
- `discoverable_without_level` = **0**.
- Orphaned breakdown senses: **0 at the end**.
- Batch rows that are discoverable but missing a core column: **0**.

## Content samples
- **吹风机:** "A small electric tool that blows hot or cool air to dry and style wet hair. Most homes and hotel bathrooms have one."
- **寿桃包** (long definition): a peach-shaped steamed bun, served as a birthday food for older people.
- **Example sentences:** 这个【地块】下个月要拍卖了。 / 洗完头以后，她用吹风机把头发吹干。 / 我们需要的是批评，不是吹鼓手。 / 开发商花了很多钱买下市中心的地块。
- **Breakdown notes:**
  - 坐龙庭: "“Sit dragon court”: to sit in the dragon's hall. The dragon stood for the emperor, so it means to rule."
  - 大相径庭: "“Greatly apart as path and courtyard”: from Zhuangzi, a narrow footpath versus a wide open courtyard."
  - 寿桃包: "“Longevity peach bun”: in legend, peaches grant long life, so peach-shaped buns are served at elders' birthdays."
- **Classifiers:** 吹叶机 [台], 吹风机 [个, 台], 地块 [块, 宗], 块根/块菌 [个, 块], 吹鼓手 [个, 名], 单亲家庭 [个], 寿桃包 [个]

## Uncertain / for a human
- **Missing clusters:** 乐 has no "music" (yuè) cluster and 包 has no "steamed bun" cluster. Both forced wrong breakdown senses (see above).
- **Breakdown gloss:** 庭 shows as "main hall" in 单亲家庭, 国际法庭, 坐龙庭 and 大相径庭. "Court" or "courtyard" would be better.
- **吹牛皮:** the oxhide-raft origin was kept as a hedged note ("often traced, perhaps loosely"). A human may prefer null.
- **Oracle mode:** every answer was authored and validated by this session.

## Content-policy drops
None.
