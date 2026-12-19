# Oracle run 20261201T224326Z — shard-0-2, REFRESH role (zh)

## Session budget
| Window | Utilization at end | Rounds | Park |
|---|---|---|---|
| resets 2026-12-02T03:09Z | session 8%; weekly_all 51% | 1 | none |

The round ended at §6c case 1. The planner re-run over the batch's 25 words printed `0 prompt(s) total across 0 script(s)`.

## Backup
`server/backups/det-20261201T221713Z-shard0-refresh.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Scope
`--discoverable` reported nothing pending, so the round fell through to `--new --shard=0/2 --limit=25` (zh only):
亚齐省, 人模狗样, 保护模式, 克莱因, 克莱尔, 克莱蒙, 内省, 全省, 共模, 功成名就, 反省, 取模, 吃奶, 吉林省, 名模, 多模, 大模大样, 大规模, 奥波莱, 奶名, 奶嘴, 奶奶的, 奶水, 奶油小生, 奶油菜花.

Content screen (§3c): nothing was dropped. 奶奶的 (a mild expletive) and the 奶 words are ordinary dictionary vocabulary.

A1.5 (cedict reading check): 奥波莱 had toneless pinyin, which was corrected.

## Per script
Every manifest step ran export → author → apply until no unanswered prompts remained:
- clusters, word-forms, hsk, frequency: 25/25.
- long-definitions: 25/25, all accepted by the reviewer. 奶奶的 was rewritten to drop register commentary.
- citations: 0 prompts. Apply was still run, which stamped all 25 rows.
- example-sentences: generator, reviewer, segmentation audit (all `[]`), and 3 tagger links. Updated 25, Flagged 0. One 吃奶 sentence was built on the 吃奶的力气 idiom and was replaced.
- classifier: 4 with a classifier: 名模 位/名, 奶嘴 个, 奶油小生 个, 奶油菜花 份/道. The other 21 are empty.
- breakdown-senses: 23/23 prompted rows updated. The other 2 needed no prompt.
- breakdown-elaboration: 14 notes, all accepted by the validator. 11 rows got no note.
  - Sound notes: 亚齐省, 克莱因, 克莱尔, 克莱蒙, 奥波莱, and 吉林省 (Manchu).
  - Origin note: 奶奶的.
  - The rest are image notes.
- superposition-groups: 0 prompts. Apply was still run, which marked all 25 rows complete.

## Promotion
`promote-discoverable.js --words=<batch> --apply`: Considered 25, Promoted 25, Not ready 0.

## Verification (§5)
| Check | Result |
|---|---|
| Batch rows discoverable | 25/25 |
| Batch rows missing POS / longDef / examples / freq / breakdown / difficulty / classifier | 0 |
| Reviewed (approve/flag) fields touched since 22:17Z | 0 rows |
| `discoverable_without_level` | 0 |
| `rows_with_orphaned_sense` | 0 |
| zh discoverable (corpus-wide, both shards; a moving subset) | 32392 |

## For human review
- **CLUSTER REVIEW flags (5):**
  - 人模狗样: Taiwan pronunciation.
  - 克莱因: Felix Klein.
  - 取模: dental reading. The lead gloss was shortened to "to mold teeth" to fit the 20-character cap.
  - 大模大样: Taiwan pronunciation, clusters merged.
  - 奶嘴: the pacifier and nipple senses were merged.
- **SHORT GLOSS REVIEW lines from pda** continue the near-duplicate lead-gloss pattern noted in earlier rounds.
- **Toneless pinyin may be systemic.** 奥波莱 needed an A1.5 fix, and a rough query suggests about 4652 zh rows may carry toneless syllables. This is worth a corpus-wide check.
- **Segmenter splits:** 长春 → 长/春 and 印度尼西亚 → 印度/尼/西亚. The tags on these splits were forced.
- **Transliteration characters** (克, 莱, 因, 尔, 蒙, 奥, 波, 亚, 齐) were forced into their nearest senses, with `BREAKDOWN SENSE REVIEW` notes. There is no phonetic sense to choose.
