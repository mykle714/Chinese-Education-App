# Oracle run 20261205T213229Z (shard 2/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 2/4 |
| Batch (25) | 甘托克, 甘比亚, 甘草, 空降兵, 章, 章太炎, 章鱼烧, 老成持重, 自由降落, 自负, 至人, 至德, 至此, 至亲, 至高, 苦尽甘来, 盖章, 表面文章, 规章, 调降, 负一楼, 负伤, 负向, 负心, 负有 |
| Backup | `server/backups/det-20261205T213229Z-20261205T213229Z-shard2-new.sql.gz` (taken at round start; already pruned by another shard's backup — KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 67.2% (resets 2026-12-07 01:00 UTC) |

## Steps run
- parts-of-speech, hsk-levels, frequency-score, cluster-definitions
  - ⚠ CLUSTER REVIEW notes: 至人, 至德, 至亲, 至高, 盖章.
- long-definitions (25), longdef-citations (stamped)
- example-sentences (25/25). Three sentence sets, each seg-audit → tagger. Seg-audit flagged unmergeable segments 小的, 里加, 得很, 完了.
- classifier (25): 空降兵 [名,个], 章 [个], 章鱼烧 [个,颗], 至人 [位], 至亲 [位,个], 规章 [条,项]; every other word [].
- breakdown-senses (24 multi-char). Transliteration / surname fallbacks noted for 甘托克, 甘比亚, 章太炎, and 章鱼烧 (章 has no octopus sense).
- breakdown-elaboration (24): 12 notes, 12 null; validator accepted all 12. Sound notes for 甘托克, 甘比亚; image notes for 甘草, 章鱼烧 (takoyaki calque), 老成持重, 自负, 至人, 苦尽甘来, 盖章, 表面文章, 负一楼, 负心. 盖章 was over the 100-char cap at 104 and was shortened.
- superposition-groups (0 prompts; applied to stamp; 24/24 complete)

## Levels
| Level | Words |
|---|---|
| 4 | 章, 盖章, 负一楼 |
| 5 | 甘草, 章鱼烧, 自负, 至此, 至高, 苦尽甘来, 规章, 负伤, 负有 |
| 6 | 甘托克, 甘比亚, 空降兵, 章太炎, 老成持重, 自由降落, 至人, 至德, 至亲, 表面文章, 调降, 负向, 负心 |

## §5 verification
- Validations created since the run started: **0**.
- discoverable_without_level (corpus-wide): **0**.
- Null-check: only 章 is flagged, for `breakdown` IS NULL. Expected: it is single-char, where `dictionary-breakdown` does not apply.
- Rows with an orphaned breakdown sense (corpus-wide): **0**.
- Corpus discoverable: 39,795 / 114,701 (a moving subset).

## Data-quality notes (not fixed by this round)
- 章 classifier [个] is borderline; 枚 fits seal/badge senses better.
- 负有's short gloss "to bear" is weak (no object hint, e.g. "to bear (responsibility)").
- 苦尽甘来's `wordForms` is `{}` (idiom; probably fine, but check).
