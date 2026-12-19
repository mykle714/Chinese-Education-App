# Oracle run 20261208T223219Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-08 22:32Z → 22:59Z | 51% → 51% (50.6 precise) | not reported (null) | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4 --full`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261208T223219Z-20261208T223219Z-shard-2-4.sql.gz`. The dump is no longer on disk because another shard's backup pruned it (the shared KEEP=1 rule). Restore command, had it survived: `gunzip -c <file> | docker exec -i cow-postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'`.

## Words promoted (25/25, `promote-discoverable.js --apply`)
徒手#39886 (tú shǒu) L5 · 徒有虚名#39890 L6 · 徒步路径#39894 L5 · 得荣#39946 L6 · 复刻#40094 L5 · 恶徒#42090 L6 · 打拳#44374 L4 · 拳师#46270 L6 · 拳拳#46274 L6 · 拳击台#46278 L5 · 拳法#46282 L6 · 拳术#46286 L6 · 新宿#51458 L6 · 新荣#51518 L6 · 时刻表#52998 L4 · 暴徒#53706 L5 · 林丰正#56270 L6 · 查拳#56594 L6 · 梁山#57346 L6 · 梁山县#57350 L6 · 梁书#57354 L6 · 梁河#57358 L6 · 梁龙#57366 L6 · 荣任#58274 L6 · 荣成市#58282 L6

- Rejected by the promoter: none.
- Corpus zh discoverable: **45,572** after this round (45,473 at the end of the previous shard-2 round). The count is a moving subset, and the other shards promote in parallel.

## Per script
- **A1.5**, process-definitions-array, POS, word-forms, numbered-pinyin, dictionary-breakdown, hsk-level, frequency-score, clusters, long definitions, citations: each converged. No validator rejections. Clusters: 徒手 has an adverb/adjective split, and 复刻 has a verb/noun split.
- **example-sentences:** the only reviewer rejection was 徒手 sentence 2. Its rewrite, 他徒手制服了那个小偷, passed. All three sentence positions were audited and tagged.
  - Seg-audit re-splits: "上去" in 我们晚上去新宿逛街吧, and "目的" in 开源项目的复刻.
- **breakdown-senses:** 25 updated. Review notes record the literal readings in place and person names.
- **breakdown-elaboration:** 19 words got no note. 6 drafts all passed the validator:
  - 徒手 image “Bare hand”
  - 徒有虚名 image
  - 复刻 image (re-cutting printing blocks)
  - 拳拳 origin (the 拳拳服膺 classic line)
  - 梁龙 image (a calque of Greek “double beam”)
  - 荣任 image
- **superposition-groups:** 0 prompts. All 38 characters were already current. Apply was run.
- **classifier** (unblocked after POS, planner re-run): 25 rows updated. 12 got a classifier (for example 徒步路径 条, 时刻表 张/份, 梁龙 只/头, 梁书 部, 复刻 款). 13 got `[]`: place and person names, plus non-nouns.

## Guardrail evidence
| Check | Result |
|---|---|
| Discoverable rows with no level | 0 |
| Validator approve/flag rows on batch entries | 0, so there was nothing to overwrite |
| Batch rows missing an enrichment column | 0 |
| breakdownSenseOrphan, corpus-wide | 0, no higher than at the start |

## Sample content
- **徒手, long definition:** “Describes doing something with only your hands, with no tool, glove or weapon. People use it for catching a fish, climbing a rock face, or fighting someone without arms.” Example: 他徒手抓住了一条大鱼。
- **复刻, example:** 这家公司复刻了八十年代最有名的那款球鞋。
- **拳拳, example:** 信里写满了他对家乡的拳拳之心。 Long definition: “…It suggests holding the feeling close and never letting go.”
- **梁龙, example:** 博物馆里有一副很大的梁龙骨架。

## Uncertain / for human review
- **Segmenter gap:** 四川, 云南, 成都 and 山东 came out of the example sentences as single characters (四/川, 云/南, 成/都, 山/东). These sentences belong to 得荣, 梁河, 梁山 and 梁山县. The seg-audit only judges multi-character segments, so it could not flag them. They were tagged per character, for example 川 → “plain”. These words are probably not discoverable yet; once they are promoted, re-segment these sentences.
- 拳拳's origin note and 梁龙's calque note rely on etymology claims (拳拳服膺 in the Doctrine of the Mean, and Diplodocus = “double beam”). I believe both are accurate, but they are worth a spot-check.
- 查拳's name origin is disputed, so its note was deliberately null.

## Content-policy drops
None.
