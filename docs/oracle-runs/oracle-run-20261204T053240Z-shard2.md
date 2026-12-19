# Oracle run 20261204T053240Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T053234Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 越南语, 越式, 越发, 越级, 越飞, 军迷, 迷上, 迷人, 迷失, 迷蒙, 迷航, 迷走神经, 金翅雀, 错乱, 错失, 错案, 错落不齐, 错语, 错过, 旋木, 阿莱曼, 阳谷, 双翅目, 雷曼, 首脑会谈
- **§3c drops:** none.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 35,915 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 25% at start and at the classifier step; no five_hour window reported |

## Promoted (id · level)
越南语 103666 L4 · 越式 103674 L5 · 越发 103686 L5 · 越级 103690 L6 · 越飞 103702 L6 · 军迷 104910 L5 · 迷上 106142 L4 · 迷人 106146 L5 · 迷失 106154 L5 · 迷蒙 106174 L6 · 迷航 106178 L6 · 迷走神经 106182 L6 · 金翅雀 110238 L6 · 错乱 111190 L6 · 错失 111194 L5 · 错案 111202 L6 · 错落不齐 111210 L6 · 错语 111218 L6 · 错过 111222 L4 · 旋木 111466 L6 · 阿莱曼 113610 L6 · 阳谷 114266 L6 · 双翅目 115102 L6 · 雷曼 115774 L6 · 首脑会谈 119194 L6

## Steps
| Step | Outcome |
|---|---|
| word-forms, hsk, frequency-score, cluster-definitions, long-definitions, example-sentences, classifier | 25/25 each |
| longdef-citations | stamped, 0 prompts |
| cluster-definitions | Multi-cluster: 越级 (bypass chain of command / skip a grade), 迷航 (lose one's way / drift off course fig.), 错乱 (in disorder / mentally deranged), 错失 (to miss a chance / mistake), 旋木 (wood turning / lathe) |
| example-sentences | 3 sentences each; 错乱 got a 4th (verb-use) sentence from the POS-coverage re-write because its POS is [adjective, verb]. Segmentation-audit splits: 的话, 看到, 就是, 得很, 个人, 才能 (6 tokens on 6 of 72 sentences). All reviewers accepted |
| classifier | 军迷 [个], 迷走神经 [条], 金翅雀 [只], 错案 [起, 件], 旋木 [台], 首脑会谈 [次]; all others `[]` |
| breakdown-senses | 25 updated |
| breakdown-elaboration | 14 notes and 11 null. Sound notes: 越飞, 阿莱曼, 雷曼. 越级's draft was rejected by the validator (restates_definition) and repaired to null |
| superposition-groups | 0 prompts (all 41 characters already current); applied, 25/25 rows complete |

## Flags for human review
- **Reading:** 阿莱曼 is stored toneless as "a lái màn"; 旋木 is stored as xuàn mù (check against xuán).
- **SHORT GLOSS:** 错案's lead gloss is just "miscarriage", which is ambiguous without "(of justice)".
- **CLUSTER REVIEW:** 迷人 keeps "tempting" in the same cluster as "charming". 错乱 has POS [adjective, verb] but both clusters are adjectival.
- **BREAKDOWN SENSE REVIEW (candidate gaps):**
  - Transliteration syllables in 越飞, 阿莱曼 (曼), 雷曼 have no phonetic sense.
  - 越 in 越南语 / 越式 tagged "Yue peoples (historical)" (no "Vietnam" sense).
  - 迷 in 迷人 / 迷蒙 / 迷走神经: no "to bewitch" / "blurred" / "wandering" sense; nearest "lost / confused".
  - 神经's 神 / 经 have no "nerve" sense (tagged spirit / channel (TCM)).
  - 落 in 错落不齐, 发 in 越发: weak fits.
  - 阳谷 (place name): literal sun / valley assumed.
