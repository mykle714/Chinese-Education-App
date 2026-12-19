# Oracle run 20261205T173209Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 (id % 4 = 2) |
| Batch (25) | 小泡, 小祖宗, 德智体美, 心智, 急智, 手把, 打把势, 打洞, 把儿, 把脉, 把风, 明太祖, 明成祖, 明智之举, 智力, 智取, 智异山, 智育, 智能手表, 极刑, 机智, 气泡布, 水刑, 冲泡, 泡脚 |
| Backup | `server/backups/det-20261205T173212Z-20261205T173209Z-shard2-new.sql.gz` (taken at round start; KEEP=1 is shared, so another shard's backup may prune it) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none (水刑 and 极刑 are legitimate legal/historical vocabulary) |
| Usage at end | weekly_all 64% |

## Steps run
Enrichment, in manifest order: numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (25), long-definitions (25, reviewer chain), longdef-citations (0 prompts; stamped), example-sentences (25/25: generate → reviewer → retry → seg-audit → tagger links), classifier, breakdown-senses (25/25), breakdown-elaboration (25), superposition-groups (0 prompts; applied to stamp; 38 characters already current).

## Levels
| Level | Words |
|---|---|
| 4 | 智力, 智能手表, 泡脚 |
| 5 | 小祖宗, 心智, 打洞, 把儿, 把脉, 明智之举, 机智, 气泡布, 冲泡 |
| 6 | all the rest |

## §5 verification
- Validations overwritten since the run started: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **0** (no rise)
- Null required fields in the batch: **0**
- Corpus: 39,426 zh rows discoverable (a moving subset of 114,701)

## Long definitions
- 25 written. 把脉's first draft was rejected as too long; the retry won.

## Example sentences
- The reviewer rejected a 智取 sentence that cited the Wu Song story. The rewrite 对手比我们强，我们只能【智取】。 was accepted.
- 7 segment exceptions were stored. The seg-audit flagged 坏了, 完了, 要看, 不用, 总能, 多事 and 才能.

## Classifier
- 小泡, 手把, 把儿: 个. 智能手表: 块, 只. 气泡布: 张, 卷. The other 20 got none.

## Breakdown elaboration
- Image notes (12): 小祖宗, 急智, 打把势, 把风, 明太祖, 明成祖, 智力, 智取, 智异山, 智能手表, 极刑, 气泡布.
- No note (13): 小泡, 德智体美, 心智, 手把, 打洞, 把儿, 把脉, 明智之举, 智育, 机智, 水刑, 冲泡, 泡脚.
- The validator rejected 德智体美 (restates_definition), which was repaired to no note. It also rejected 把风 (invented_imagery); the repair reads 风 as word of trouble and was accepted.
- 智异山's note gives the traditional Korean explanation of the name (the foolish turn wise there), hedged as "traditionally said".

## Items for human review
- **Cluster review flags:** 急智 got noun POS despite its adjectival glosses. 把脉's figurative "diagnose (a problem)" sense is missing from the source definitions.
- **Breakdown-senses review notes:** 美 in 德智体美 (aesthetics); 急 in 急智; 把/势 in 打把势; 风 in 把风; 成 in 明成祖 (temple name); 智/异 in 智异山 (Korean place name); 能 in 智能手表.
- **Missing breakdown components:** 打洞's breakdown prompt listed only 打, and 明太祖's listed only 明 and 太. The components with no det cluster (洞, 祖) were left unassigned by design.
