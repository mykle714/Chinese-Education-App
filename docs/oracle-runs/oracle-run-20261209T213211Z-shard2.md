# Oracle run 20261209T213211Z (shard 2/4, NEW, zh)

- **Scope:** `--new --shard=2/4`, zh only. The batch (25 words) is the 往/突/访/供 family:
  往来, 往前, 往常, 往复, 往日, 往死里, 微服私访, 招供, 暗访, 月供, 烟厂, 独词句, 现场采访, 磨刀霍霍,
  神往, 礼仪之邦, 种苗, 突尼斯, 突击检查, 突发, 突破口, 突突, 突变, 突起部, 米突
- **Backup:** `server/backups/det-20261209T213211Z-shard2-new.sql.gz`. It has since been pruned by the shard-0 backup at 22:02 (KEEP=1 is shared across shards).
- **Result:** converged (the planner re-run found 0 prompts across 0 scripts). **Promoted 25/25.**
- **Plan:** 345 prompts across 14 scripts at the start. `backfill-classifier` became applicable only after parts-of-speech landed, and was picked up by the convergence re-run.
- **Verification:**

  | Check | Result |
  |---|---|
  | `discoverable_without_level` | 0 |
  | Validated fields overwritten | 0 |
  | Rows with an orphaned breakdown sense (corpus-wide) | 0 |
  | Batch rows missing a required field | 0 |
  | zh discoverable rows (a moving subset) | 47,801 |

- **Usage:** weekly_all was 77.4% at the end of the round.
- **Content-policy drops:** none.

## Fixes and decisions
- **Classifiers (8 nouns):** 烟厂 家/个; 独词句 个; 现场采访 次; 礼仪之邦 个; 种苗 株/棵; 突破口 个; 突起部 个; 月供 笔. The other 17 rows got none.
- **Breakdown elaboration:**
  - 18 notes were accepted.
  - 月供's image note ("like a regular offering") was rejected as invented imagery. Its repair was answered "no note", so the stored note is NULL.
  - The other 6 notes (往前, 往日, 烟厂, 独词句, 种苗, 突变) were NULL from the start.
  - Three "sound" notes were stored: 突尼斯, 米突 ("mètre") and the onomatopoeia 突突.
- **Example sentences:** the reviewer rejected 往复 sentence 0 and 米突 sentence 2. Both were retried and accepted.
- **Seg-audit splits:** 有人, 有了, 个人, 卫生部, 门对, 头上, 全部 + 门派 (the 暗访 sentence), and 有的 (the 独词句 sentence). Segment exceptions: 9 tokens stored on 7 of 69 audited sentences.

## Review items (for a human)
- **Cluster review flagged:** 往来, 往前, 往复, 磨刀霍霍 (duplicated "fig." gloss), 神往, 突破口 (gap and breach merged), 突突 (heartbeat and engine sounds merged), 突变 (mutation split out).
- **Short gloss review:** 突尼斯 → "Tunis" (the word also means Tunisia).
- **Breakdown senses picked as a best guess:**
  - The phonetic 突 in 突尼斯 and 米突 has no transliteration candidate, so it got "to break through / dash".
  - The onomatopoeic 突 in 突突 has no sound sense among its candidates.
  - 突破口's 口 got "mouth" where the word means "opening".
  - 突起部's 起 got "to get up / rise".
  - Each of these has a reviewNote.
- 供 still has no clustered sense of its own, so 招供 and 月供 show the bound-form "offerings" gloss.
