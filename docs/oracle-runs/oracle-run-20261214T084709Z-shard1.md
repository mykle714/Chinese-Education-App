# Oracle run — 2026-12-14T08:47Z (cron shard 1/2, role NEW, zh only)

**Ending:** the batch converged. The final planner over the batch printed **3 prompts across 1 script**: `backfill-breakdown-senses` for 扣扣/融融/霍霍 only. These three rows never get stamped, because their component characters have no clusters (a known all-unclustered stall). Re-running would never clear them, so the round is treated as converged with that residue. No guardrail tripped.

## Session budget
| Window | Reading at start | Reading at end | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 08:47Z → 09:29Z | weekly_all 6% (five_hour not reported) | weekly_all 7% (6.3 precise) | 1 | none |

## Backup
`server/backups/det-20261214T084711Z-shard1-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261214T084711Z-shard1-new.sql.gz | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`

## Words promoted (22)
刑庭 13707 (L6), 刺花纹 14199 (L6), 前庭 14357 (L6), 功能模块 15047 (L6), 动摇 15507 (L5), 区块链 16403 (L5), 博古通今 17165 (L6), 厚古薄今 17737 (L6), 原生家庭 17867 (L5), 反批评 18245 (L6), 受夹板气 18481 (L6), 口袋饼 18697 (L5), 古今 18739 (L5), 古今小说 18741 (L6), 古往今来 18781 (L5), 合议庭 19725 (L6), 名胜古迹 20107 (L5), 吹干 20615 (L5), 吹冷风 20617 (L6), 吹吹拍拍 20619 (L6), 吹孔 20625 (L6), 吹拍 20627 (L6).

**Not ready (left un-promoted):** 扣扣 44655, 融融 96535, 霍霍 116221. Each is blocked on `backfill-breakdown-senses` (the permanent stall).

**Corpus after the round:** 48,657 discoverable out of 114,701 zh rows.

## Per script
| Script | Result |
|---|---|
| dictionary-breakdown | 22 updated |
| process-definitions-array | done |
| parts-of-speech | 25 updated |
| icons | 22 of 22 stamped. 受夹板气 took ~8 judge passes because icons8 returns different candidates each time. Its last pass stamped "No icon found". 动摇 and 吹吹拍拍 also have no icon. |
| word-forms | 22 updated |
| hsk-level | 22 updated |
| frequency-score | OK |
| cluster-definitions | 25 updated |
| long-definitions | 25 updated. Retries for 古往今来 and 厚古薄今: the 厚古薄今 draft was over length and was shortened. |
| longdef-citations | 1 updated |
| example-sentences | Converged over several links: generation, seg-audits, then taggers (20 + 2 updated). Two self-rejected sentences were replaced (刺花纹, 动摇). |
| breakdown-senses | 22 updated, 3 skipped (the stall) |
| breakdown-elaboration | 22 generator prompts: 7 null, 15 image notes. The validator accepted 14 of the 15 notes and rejected 原生家庭 as `restates_definition`. Its retry answered `{"kind": null}`. |
| superposition-groups | 5 characters authored: 吹, 夹, 摇, 纹, 迹 |
| classifier | 22 updated: 10 with a classifier, 12 without |

## A1.5 pronunciation
No readings were changed.

**Data quirk:** the stored pinyin is **"hoù gǔ bó jīn"** (厚古薄今) and **"shoù jiā bǎn qì"** (受夹板气). The tone mark sits on the u of "ou" and should sit on the o (hòu/shòu). This looks like a corpus-wide numbered-to-marked pinyin bug on the "ou" final and deserves its own check.

## Cluster review flags
- ⚠ CLUSTER REVIEW 前庭 (id=14357): 'vestibule' (entrance hall; also the inner-ear vestibule in anatomy) and 'front courtyard' (an outdoor yard) split by the translation test; could be argued as one 'front area' sense.
- ⚠ CLUSTER REVIEW 动摇 (id=15507): Split intransitive 'to waver' (信心动摇) from transitive 'to undermine' (动摇军心); close enough that a merge is defensible.
- ⚠ CLUSTER REVIEW 古今小说 (id=18741): Proper noun (book title); pos given as noun.
- ⚠ CLUSTER REVIEW 吹冷风 (id=20617): 'to blow cold' could be read literally (cold wind blowing); kept with the figurative sense since the entry is the idiom.
- ⚠ CLUSTER REVIEW 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general

## Breakdown sense review flags
- 功能模块: 功 → 'function' (closer to effect/achievement than physics work); 能 → 'can / to be able to'; 模 → model/pattern
- 博古通今: 博 'extensive' vs 'learned', either defensible
- 原生家庭: 生 → 'to give birth / be born'
- 反批评: 反 → 'to oppose / anti-' for a counter- prefix
- 受夹板气: 板 → literal board; 气 → 'to anger / be angry' (the real sense is grievance suffered)
- 吹冷风: 风 → literal 'wind'
- 吹吹拍拍 / 吹拍: 拍 → 'to pat / clap', the literal source of 拍马屁

## Guardrail evidence
- Validator-reviewed fields overwritten since the run started: **0 rows**.
- `discoverable_without_level` = **0**.
- Orphaned breakdown senses: **0 at the start, 0 at the end**.
- Batch rows that are discoverable but missing a core column: **0**.

## Content samples
- **刑庭:** "The court, or the division of a court, that hears cases where someone is charged with a crime. It decides guilt and sets the punishment."
- **受夹板气:** "To be stuck between two people or sides in a conflict and get blamed by both. A classic example is a husband squeezed between his mother and his wife."
- **区块链:** "A shared digital record kept by many computers at once, where new entries are added in linked blocks that are very hard to change later. It is the technology behind Bitcoin and other cryptocurrencies."
- **厚古薄今:** "To admire old ways while looking down on what is new. It is a criticism of people who think everything was better long ago. The 1958 slogan 厚今薄古 called for the reverse."
- **Example sentences:** 婆婆和妻子吵架，他在中间受夹板气。 / 大家正高兴呢，你就别吹冷风了。 / 他是古往今来最伟大的诗人之一。 / 这些谣言动摇了人们对公司的信心。
- **Breakdown note (厚古薄今):** "“Thick ancient, thin now”: giving the past a generous share of respect and the present a meager one."

## Uncertain / for a human
- **Bad breakdown glosses:** 夹's gloss in 受夹板气's breakdown displays as "Taiwan pr. [jia2]", and 庭 shows as "main hall".
- **Segmentation splits in example sentences:** 客人们 → 客+人们; 都会; 就是 (区块链 sentence); 一个人 (原生家庭 sentence). The seg-audits flagged 就是 and 一个人.
- **Superposition 夹:** the top bar 一 (from 夫) was grouped with the 丷 dots to avoid a lone-stroke tile. This crosses the component boundary.
- **Classifiers:** 区块链 → 条 and 古今小说 → 部/本 are judgment calls.
- **Oracle mode:** every answer was authored and validated by this session.

## Content-policy drops
None.
