# Oracle run 20261203T111709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T111711Z-20261203T111709Z-shard1-4-new.sql.gz` (the label repeats the timestamp). KEEP=1 rotated it out when the shard 2 backup (`det-20261203T113237Z-shard2-new.sql.gz`) was taken.
- **Batch (25):** 招录, 推销, 提早, 日本脑炎, 早上好, 早先, 早场, 早安, 早年, 早早儿, 早知, 早茶, 早车, 早饭, 早点, 普林斯顿, 暴风圈, 有声读物, 毛细孔, 气圈, 消炎, 温布尔顿, 炎, 炎热, 为时过早
- **§3c drops:** none.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows on batch | 0 (untouched) |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 5% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| cluster-definitions | 25 rows. Review flags: 日本脑炎 (encephalitis headline), 气圈 (atmosphere is technical), 炎 (flame is literary) |
| short gloss | ⚠ 暴风圈 "crisis-hit area" flagged; tiebreaks on 早年, 暴风圈 |
| long-definitions (+ citations) | 25 / 25 stamped. The 炎 reviewer rejected the draft; I answered the adjudicator `{accept:true}` instead of `{winner}`, it was unparseable and fell back to the opus revision (the intended one). The stored text was checked and is correct. Citations were stamped via apply. |
| example-sentences | 25/25 (75 sentences). 7 segment exceptions stored: 个人 (有个人), 来回 (后来回国), 都会 ×3, 完了 (做完了), 才能 (才能做) |
| classifier | 25 (8 with a classifier, 17 none) |
| breakdown-senses | 24/24; no character omitted |
| breakdown-elaboration | 14 notes (all reviewer-accepted), 10 null |
| superposition-groups | 0 prompts (all 45 characters current); stamped |

## Flags for human review
- Breakdown-senses picks with weak candidate fits (reviewNotes written):
  - 招录 (录: "admit" sense missing)
  - 提早 (提: no "move up" sense)
  - 日本脑炎 (日/本: part of the proper name 日本)
  - 早上好 (上: time suffix, mapped to locative)
  - 早场 (场: no "showing" sense)
  - 早点 (点: no "snack" sense, as in 点心)
  - 普林斯顿 (林) and 温布尔顿 (尔/布/温): transliteration syllables with no transliteration candidate
- Segmenter quirks in example sentences: 广州 split into 广 + 州 (tagged adj + n); 一家 in "一家公司" had no fitting sense ("a school or group" picked).
- Mistake to note: the 炎 adjudicator answer used the wrong schema (`{accept}`); see the long-defs row.
