# Oracle run 20261204T043210Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T043210Z-shard2-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 谷神星, 谷草, 空谈, 笔仙, 约谈, 罗曼司, 翅展, 翻越, 听错, 着迷, 记念, 谈, 谈价, 谈情说爱, 谈话, 谈起, 诺伊曼, 诺曼底人, 谷底, 贝塔斯曼, 财迷, 走错, 超越主义, 越出界线, 越南战争
- **§3c drops:** none.
- **A1.5:** each word has exactly one det row, so no reading changes.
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
| Corpus after | 35,817 discoverable of 114,701 zh. This is a moving subset |
| Usage | weekly_all 24%; no five_hour window reported |

## Promoted (id · level)
谷神星 81058 L6 · 谷草 81062 L6 · 空谈 81390 L6 · 笔仙 82254 L6 · 约谈 83730 L6 · 罗曼司 86866 L6 · 翅展 87454 L6 · 翻越 87642 L6 · 听错 88858 L4 · 着迷 94226 L5 · 记念 99590 L6 · 谈 100638 L4 · 谈价 100642 L6 · 谈情说爱 100658 L6 · 谈话 100666 L4 · 谈起 100670 L5 · 诺伊曼 100858 L6 · 诺曼底人 100866 L6 · 谷底 101582 L6 · 贝塔斯曼 101978 L6 · 财迷 102126 L6 · 走错 103370 L4 · 超越主义 103622 L6 · 越出界线 103658 L6 · 越南战争 103662 L6

## Steps
| Step | Outcome |
|---|---|
| word-forms, hsk, frequency-score, cluster-definitions, long-definitions, example-sentences, classifier | 25/25 each |
| longdef-citations | stamped, 0 prompts |
| example-sentences | Segmentation-audit splits: 有用 (空谈 s1), 天才 (翻越 s1), 有的 (笔仙 s2), 上学 (超越主义 s2), 认 / 为人 (超越主义 s3). Some tag prompts had no fitting candidate sense, so the sense was omitted: 一家 "one company", 签 "to sign", 张 the surname |
| classifier | 谷草 [根, 捆], 罗曼司 [段], 谈话 [次, 番], 诺曼底人 [个], 财迷 [个]; all others `[]` |
| breakdown-senses | 24 updated |
| breakdown-elaboration | 14 notes and 10 null. Sound notes: 罗曼司, 诺伊曼, 诺曼底人, 贝塔斯曼. The first draft for 诺曼底人 opened with a literal translation, and the script's sound-note check rejected it. The rewrite passed, and the validator accepted all 14 |
| superposition-groups | 0 prompts (all 46 characters were already current); applied to confirm all 24 multi-char rows complete |

## Flags for human review
- **CLUSTER REVIEW:**
  - 空谈 (81390): noun and verb parts of speech.
  - 记念 (99590): a variant of 纪念, but the glosses don't say so. Its "to miss" reading is also the less common one.
  - 谷底 (101582): literal vs figurative senses.
- **SHORT GLOSS:** 越南战争.
- **BREAKDOWN SENSE REVIEW (candidate gaps):**
  - Transliteration syllables in 罗曼司, 诺伊曼, 诺曼底人, 贝塔斯曼 have no phonetic sense.
  - 财迷: 迷.
  - 走错: 走.
  - 超越主义: 主 / 义 have no "-ism" sense.
  - 越南战争: 越 = Yue.
  - 空谈: 空.
  - 谷神星: 谷.
  - 谈起: 起.
