# Oracle run 20261203T131709Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T131709Z-20261203T131709Z-shard1-4-new.sql.gz` (since rotated out by KEEP=1 when the shard 3/4 backup was taken at 13:47).
- **Batch (25):** 选录, 销势, 销户, 销号, 录入, 录影机, 录制, 录音带, 开销, 杂录, 顿, 顿时, 顿然, 顿首, 高呼, 黑眼圈, 不便险, 不伦, 世宗大王, 乱伦, 五险一金, 亚伦, 佛罗伦萨, 保险人, 保险丝
- **§3c drops:** none. 乱伦 and 不伦 were kept and written neutrally (no explicit content).

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| Nouns without a classifier stamp | 0 |
| validations rows touched | 0 |
| discoverable_without_level | 0 |
| rows_with_orphaned_sense (corpus) | 0 (no rise) |
| Usage at end | weekly_all 7% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … frequency-score | all stamped |
| cluster-definitions | 25 rows. **销 was re-clustered into 5 senses** (to sell, to cancel / annul, to spend / expend, pin / bolt, to melt (metal)). 不伦 keeps "unseemly" and "improper relationship" apart; 乱伦 keeps incest apart from the older "moral depravity" sense; 顿 has the "at once", "arrange" and "stamp" senses. 顿时 has a single sense |
| short gloss | 销户 was over 20 characters and was redone with `--force` as "to deregister". 亚伦 → "Yaren", 乱伦 → "depravity" |
| long-definitions | 25/25. 16 accepted and 9 replaced by the adjudicator. The 五险一金 definition was shortened |
| example-sentences | 25/25. 不伦 sentence 1 was rejected for using 不伦不类 and replaced with the improper-relationship sense, so the "unseemly" sense now has **no example sentence**. The segment audit flagged 有的, 的话, 得很, 多数, 他用, 得直, 成了 and 个人 (in 两个人) |
| classifier | 25 (8 with a classifier: 保险人 家, 保险丝 根/条, 选录 篇, 录影机 台/部, 录音带 盘/盒/卷, 开销 笔, 杂录 本/部, 黑眼圈 对; 17 none) |
| breakdown-senses | 23/23 multi-character rows; no character omitted. The phonetic syllables in 亚伦 and 佛罗伦萨 have notes saying they are transliterations |
| breakdown-elaboration | 16 notes, 8 null. 亚伦 and 佛罗伦萨 are sound notes. The 不便险 draft read 险 as "danger" and was repaired to "Not-convenient insurance". The 佛罗伦萨 draft said "Firenze" and was corrected to "Florence" |
| superposition-groups | 3 characters (伦, 宗, 险) |

## Flags for human review
- **Earlier batch, follow-up needed:** 营销, 直销, 经销商, 病毒营销 and 连销店 were tagged in round 20261203T121712Z, while 销 was still unclustered, so their breakdown stores 销 = {"definition": "to melt (metal)"} with **no sense tag** (verified). The rows are stamped current, and an untagged character is not an orphan, so neither the planner nor the drift probe will pick them up. Re-run `backfill-breakdown-senses.js --force --words=营销,直销,经销商,病毒营销,连销店` so they are tagged "to sell".
- Breakdown-senses picks with weak candidate fits:
  - 世宗大王: 世 was tagged "generation" (it is a temple name).
  - 开销: 开 was tagged "to write out".
  - 销户: 户 was tagged "household" (the word now means an account).
- 不伦: the "unseemly" sense has no example sentence.
