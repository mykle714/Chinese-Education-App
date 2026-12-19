# Oracle run 20261203T211709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T211711Z-20261203T211709Z-shard1-4-new.sql.gz`. It has since been rotated out by `KEEP=1` when the shard 3 backup ran at 21:47.
- **Batch (25):** 软口盖, 农园, 送中, 送别, 送气, 送秋波, 送货到家, 表冠, 杂七杂八, 鸡冠花, 头七, 头冠, 头盖骨, 黑冠山雀, 五彩, 五谷, 交谈, 交错, 仙, 仙气, 仙股, 仙药, 仙游县, 倒彩, 全谷物
- **§3c drops:** none. 送中 (extradite to mainland China) is a political term, not a slur.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts. The first re-run unblocked classifier for 19 rows; after that pass, the second re-run was clean |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| Cross-row drift (planner) | none reported |
| Usage at end | weekly_all 16% (15% at start; resets 2026-12-07); five_hour not reported |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions | 25/25. 4 process-definitions re-rank prompts (五彩, 五谷, 交谈, 仙药) were left unanswered; the planner did not re-queue them |
| long-definitions + longdef-citations | 25/25. Adjudicator picks: opus for 五谷, 倒彩 and 仙; sonnet for 仙股 (the opus retry was over the cap) |
| example-sentences | 25/25. The segment audit split 于是, 长得, 吹了, 坏了, 成了, 都会, 全长 and 水表. The reviewer rejected 仙股 #1. Its replacement, 这家公司的股票已经跌成了【仙股】。, went through the audit and tagging again. One further 仙股 sentence (专家提醒投资者不要炒仙股) was audited and tagged in a later link |
| classifier | 12 rows got a classifier, 13 none (仙 位/个, 仙气 股, 仙股 只, 仙药 种/颗, 倒彩 阵/片, 全谷物 种, 农园 座/个, 表冠 个, 鸡冠花 株/朵/盆, 头冠 顶, 头盖骨 块/个, 黑冠山雀 只) |
| breakdown-senses | 22 prompts, 22 updated. No character was omitted; 4 review notes |
| breakdown-elaboration | 14 notes, 11 null. Origin notes: 仙股 (Cantonese “cent”), 送秋波 (autumn-water eyes), 头七 (seven-day mourning spans). The reviewer rejected 送中 (it restates the definition and corrects the gloss) and it was repaired to null |
| superposition-groups | 2 new characters (谈, 谷) were grouped; 3 of 3 word rows are complete |

## Flags for human review
- **CLUSTER REVIEW:** 送气, 五谷. **SHORT GLOSS REVIEW:** 仙气. **Cluster tiebreak:** 仙药.
- **Character gaps** (the breakdown has no fitting candidate sense):
  - 交 has no “mutual / each other” sense (交谈);
  - 中 has no “China” sense (送中);
  - 彩 has no “cheer / applause” sense (倒彩, 五彩 shows only “(bright) color”);
  - 谷 shows “corn” rather than “grain” (五谷, 全谷物);
  - 盖 has only “lid”.
- **Breakdown-senses review notes:** 交 in 交谈, 气 in 仙气, 游 in 仙游县 (toponym), 中 in 送中.
- **Still open from earlier rounds:** the 销 “to melt” `--force` and the 大宗 #2 / 宗主国 #2 regenerate path.
