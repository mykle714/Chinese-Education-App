# Oracle run 20261204T041710Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable` scope worked), `--shard=1/4`.
- **Backup:** `server/backups/det-20261204T041713Z-shard1-4-new.sql.gz`. ⚠ It was **rotated out** by shard 3's 04:47Z dump (`DET_BACKUP_KEEP=1` is shared across shards).
- **Batch (25):** 家具, 将来, 将就, 将才, 将乐县, 将要, 将领, 专题, 小标题, 工具书, 待, 待人接物, 待定, 待机, 待考, 征才, 德才, 成才, 才不, 才干, 才高八斗, 招待会, 指日可待, 接待, 文具商
- **§3c drops:** none.
- **Ended by:** §6c convergence over the 24 promotable rows. The planner re-run reports 0 prompts across 0 scripts. One round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over the 24) | 0 prompts / 0 scripts |
| Promotion | 24/25 promoted. **将才 is blocked** (see below) |
| Promoted rows with null enrichment | 0 |
| validations rows on batch entries | 0 |
| discoverable_without_level | 0 |
| Breakdown-sense orphans (corpus-wide) | 0 |
| Corpus after | 35,792 / 114,701 discoverable zh (a moving subset; see CLAUDE.md) |
| Usage at end | weekly_all 24% (resets 2026-12-07); five_hour not reported |

## Promoted (id · level)
家具 32577 L4 · 将来 33685 L3 · 将就 33693 L5 · 将乐县 33701 L6 · 将要 33705 L4 · 将领 33713 L6 · 专题 33801 L5 · 小标题 34345 L5 · 工具书 36141 L5 · 待 39621 L4 · 待人接物 39625 L6 · 待定 39629 L5 · 待机 39637 L5 · 待考 39641 L6 · 征才 40309 L6 · 德才 40385 L6 · 成才 43453 L5 · 才不 44161 L4 · 才干 44169 L5 · 才高八斗 44189 L6 · 招待会 46113 L5 · 指日可待 46509 L6 · 接待 47517 L4 · 文具商 50893 L6

## Blocked: 将才
Neither 将 nor 才 has `definitionClusters` yet, because neither is discoverable. `backfill-breakdown-senses` therefore skips 将才 without stamping it. The planner will keep listing the row until one of the two characters is clustered. A later `promote-discoverable.js` sweep will pick 将才 up once that happens. Its other steps are complete.

## Steps
| Step | Outcome |
|---|---|
| A1.5 reading check | 待 was corrected from dāi to dài (`dai4`), and its enrichment columns were nulled for re-derivation. |
| ⚠ incident | `backfill-tones.js --help` ran **unscoped**. The script is deterministic and makes no API call. It filled `tone` on 21 zh rows where it was NULL, 待 among them. |
| numbered-pinyin … frequency-score | Complete |
| cluster-definitions | 25 updated. CLUSTER REVIEW: 专题, 待, 德才. SHORT GLOSS: 待机 → "to bide one's time". |
| long-definitions | 25 updated. The reviewer rejected 待, 待机 and 待考 for "appears-in" filler. The adjudicator picked the opus retry for all three. |
| longdef-citations | 0 prompts. Apply was run to stamp the rows. |
| example-sentences | 25 updated. 指日可待: the reviewer rejected "看病难的问题指日可待解决", which was rewritten to "看病难的问题解决指日可待". Segmentation audits re-split 家的 ×2, 要看, 真是, 可是, 还有 and 得很. |
| classifier | 7 got a classifier: 家具 件/套, 将才 位, 将领 位/名, 专题 期, 工具书 本/部, 招待会 场/次, 文具商 家. 18 got none. |
| breakdown-senses | 22 updated, 1 skipped (将才). Review notes: 将就 就, 将乐县 乐, 工具书 工, 才高八斗 斗 (no candidate covers the dǒu "peck" reading), 招待会 招. |
| breakdown-elaboration | 10 notes, 14 null. The validator rejected 将才 and 招待会 as restates_definition; both were repaired to no note. |
| superposition-groups | 0 prompts. All 38 characters were already current; apply was run to stamp. |

## Flags for human review
- **将 unclustered:** the breakdown gloss "(Chinese chess) general" shows on 将来, 将就, 将要, 将领 and 将乐县. It is also what blocks 将才.
- **才高八斗:** 斗 has only dòu "fight" clusters, so the breakdown gloss reads "to fight" where it should read "peck".
- **将乐县:** a place name. It has weak learner value.
