# Oracle run 20261203T213218Z — shard 2/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=2/4`.
- **Backup:** `server/backups/det-20261203T213218Z-shard2-4.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 吸奶, 吸引子, 吸收, 吸气, 吸烟室, 吸盘, 吸积, 吸声, 吸血鬼, 吸铁石, 告送, 呼吸管, 单位犯罪, 园丁, 园地, 园长, 天灵盖, 学园, 宝盖, 展位, 展室, 展平, 展期, 展眉, 展销
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0. Every row has POS, long-def, citations, word forms, 3 sentences, frequencyScore, breakdown, a classifier column, the superposition stamp, and a difficulty from 1 to 6 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 |
| Corpus after | 35,123 discoverable of 114,701 zh (a moving subset; see CLAUDE.md) |
| Usage | weekly_all 16% (15.8), weekly_scoped 0% |

## Promoted (id · pinyin · level · classifier)
吸奶 20562 xi1 nai3 L5 · 吸引子 20566 L6 · 吸收 20570 L4 · 吸气 20574 L4 · 吸烟室 20582 L4 间/个 · 吸盘 20586 L5 个 · 吸积 20590 L6 · 吸声 20594 L6 · 吸血鬼 20602 L5 个/只 · 吸铁石 20606 L5 块 · 告送 20770 gao4 song L6 · 呼吸管 20974 L5 根/个 · 单位犯罪 22638 L6 · 园丁 24438 L5 位/名/个 · 园地 24442 L5 块/片 · 园长 24446 L5 位/个 · 天灵盖 28798 L6 · 学园 31490 L5 所 · 宝盖 33530 L6 · 展位 35190 L5 个 · 展室 35194 L5 间/个 · 展平 35198 L5 · 展期 35202 zhan3 qi1 L6 · 展眉 35206 L6 · 展销 35218 L5

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin (A1.5) | 25/25. Every reading matched cedict's most popular reading |
| pre-cluster steps (breakdown, defs array, POS, word forms, HSK, frequency) | 25/25 |
| cluster-definitions | 25/25 |
| long-definitions + citations | 25/25 |
| example-sentences | 25/25, 75 sentences. Two reviewer rewrites (吸引子, 天灵盖). Audit split `家人` into 这/家/人 in 这家人请了…. A mistaken 收拾 merge was reverted |
| example-sentences re-tag | Sentence 3 had been tagged with wrong senses and was already written: 请 as "please", 来 as "to come", 家 as "home", 名 as "ranking place", 再 as "then", 一 in 一听到 as the number, plus some 了/的/是 senses and plural 展位/展室. I re-answered 11 tagger prompts and ran `--all-discoverable --words=吸收,园丁,吸盘,展位,展眉,吸积,呼吸管,吸烟室,展室`. It wrote 9 rows from cached answers, with no new captures |
| breakdown-senses | 25 updated. Review notes on 单, 送, 展期, 宝, 盘 |
| breakdown-elaboration | 9 notes: 吸积, 吸血鬼, 吸铁石, 呼吸管, 单位犯罪, 园丁, 园长, 宝盖, 展眉. The other 16 are null. The validator rejected 吸盘 (it restated the definition) and 天灵盖 (possible folk etymology); both were repaired to null |
| superposition-groups | 0 prompts; applied to stamp 25/25 |
| classifier | 11 words have a classifier and 14 are `[]` (see the table above) |

## Flags for human review
- `⚠ SHORT GLOSS REVIEW 展位 (id=35190) [booth location]: "relative position of exhibition booth" → "booth position"`.
- 园长 is glossed "park director". The kindergarten-principal sense is the more common one today, so its ordering is worth a look.
- In 一家, 家 is a numeral + classifier ("one establishment") and none of the candidate senses fits. Its sense tag was omitted (stored with no sense) rather than forced.
