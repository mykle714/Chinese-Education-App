# Oracle run 20261204T093225Z — shard 2/4, zh `--new`

- **Scope:** zh only. The worker role was NEW, so `--discoverable` was not run. Every planner call used `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T093217Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 莫, 莫不然, 莫伯日, 莫可指数, 莫如, 莫洛尼, 莫过于, 行将, 农具, 量才录用, 金永南, 针具, 难题, 题外话, 题库, 题解, 马具, 高才, 高深莫测, 麻将, 点将, 不及格, 主编, 五笔编码, 五通桥区
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch (longDefinition, exampleSentences, definitionClusters, partsOfSpeech, frequencyScore) | 0 |
| Rows carrying the `oracle: true` stamp | 25/25 |
| validations rows created this round | 0 |
| discoverable rows without a level | 0 |
| Cross-row drift reported by the planner | none |
| Corpus after | 36,313 of 114,701 zh rows are discoverable. This subset is still growing |
| Usage | weekly_all 29% at the end; no five_hour window reported |

## Promoted (id · level)
不及格 2250 L4 · 主编 3982 L5 · 五笔编码 5046 L6 · 五通桥区 5098 L6 · 莫 93374 L6 · 莫不然 93378 L6 · 莫伯日 93382 L6 · 莫可指数 93390 L6 · 莫如 93398 L6 · 莫洛尼 93410 L6 · 莫过于 93426 L6 · 行将 97118 L6 · 农具 105826 L5 · 量才录用 109990 L6 · 金永南 110158 L6 · 针具 110382 L6 · 难题 115466 L5 · 题外话 117994 L6 · 题库 117998 L5 · 题解 118006 L6 · 马具 119410 L6 · 高才 120606 L6 · 高深莫测 120666 L6 · 麻将 122486 L4 · 点将 123266 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, POS, word-forms, hsk, frequency-score | 25/25 |
| dictionary-breakdown | 24/24 (莫 is a single character) |
| cluster-definitions | 25/25 |
| long-definitions | 25/25 |
| longdef-citations | 0 prompts; 25 rows stamped |
| example-sentences | 25/25. The 莫不然 sentence was repaired to 年轻人离不开手机，老人也【莫不然】。, and the reviewer accepted it. 10 segment exceptions were stored on 10 of the 72 audited sentences |
| classifier | 10 nouns have classifiers: 主编 位/名, 农具 件/种, 针具 支/根, 难题 道/个, 题外话 句/段, 题库 个, 题解 份, 马具 套/副, 高才 位, 麻将 副/桌. The other 15 rows are `[]` |
| breakdown-senses | 24/24 |
| breakdown-elaboration | 13 notes, 11 null. Image notes: 不及格, 五笔编码, 莫不然, 莫可指数, 莫如, 莫过于, 量才录用, 题外话, 题库, 高深莫测. Origin note: 点将. Sound notes: 莫伯日, 莫洛尼. 莫过于 was rejected once because its literal translation dropped 于; it was rewritten as “None passes beyond” and accepted |
| superposition-groups | 0 prompts (all 47 characters were already current); applied, 24/24 rows complete |

## Flags for human review
- **CLUSTER REVIEW:**
  - 莫 has a pronoun cluster, but "pronoun" is not in the word-level POS.
  - 针具 merges two kinds of needle into one cluster.
  - The 题解 gloss "notes" is vague.
- **BREAKDOWN SENSE REVIEW:**
  - Weak fits: 五通桥区/通, 莫洛尼/莫, 莫过于/过, 量才录用/录, 金永南/南.
  - 莫伯日 is a transliteration, so its per-character senses are nominal.
  - In 麻将, 麻 comes from 麻雀, which no sense covers.
- **麻将 has no elaboration note** because its etymology is disputed.
