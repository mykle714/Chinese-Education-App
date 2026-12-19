# Oracle run 20261203T101713Z — shard 1/4, zh `--new`

- **Scope:** zh only, worker role NEW (no `--discoverable`), `--shard=1/4`.
- **Backup:** `server/backups/det-20261203T101713Z-shard1-4-new.sql.gz`. KEEP=1 rotated it out when the shard 2 backup (`det-20261203T103212Z-shard2-new.sql.gz`) was taken.
- **Batch (25):** 单点登录, 圈套, 圈状物, 圈点, 圆圈, 圆孔, 图录, 在读, 报录人, 多孔, 大清早, 天造地设, 孔子家语, 孔斯贝格, 孔林, 孔道, 孔雀, 孔雀王朝, 实报实销, 就读, 工读, 建设, 复读生, 打孔卡, 折节读书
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
| Usage at end | weekly_all 4% (resets 2026-12-07) |

## Steps
| Step | Outcome |
|---|---|
| cluster-definitions | 25 rows; multi-cluster: 孔道, 工读 |
| long-definitions (+ citations) | 25 / 25 stamped. Fixes during review: 孔雀 was over length and was shortened; 孔雀王朝 dates corrected; 就读 went through retry and chooser |
| example-sentences | 25/25. 2 sentences were rejected and retried (在读 s0, 报录人 s2); the reviewer accepted both retries |
| classifier | 25 (13 with a classifier, 12 none) |
| breakdown-senses | 24/24; no character omitted |
| breakdown-elaboration | 13 notes (all reviewer-accepted), 12 null |
| superposition-groups | 0 prompts (all 46 characters current); stamped |

## Flags for human review
- ⚠ CLUSTER REVIEW: 建设, 圈点. ⚠ SHORT GLOSS REVIEW: 工读.
- Breakdown-senses picks with weak candidate fits (reviewNotes written):
  - 单点登录 (登, 点)
  - 图录 (录)
  - 在读 (在)
  - 报录人 (录)
  - 大清早 (清)
  - 孔子家语 (子, 家)
  - 孔斯贝格 (格; 贝 is a transliteration)
  - 孔道 (道)
  - 折节读书 (节, 折)
- 孔 has no clustered sense, so its breakdown gloss is the bare "hole". That is wrong for 孔林, 孔子家语 and 孔道 (sense 2), where 孔 is the surname. Once 孔 is clustered, re-run breakdown-senses on these words.
- Segmentation defects the audit link did not catch:
  - 孔子家语 sentence "他最近在读孔子家语": 在读 is segmented as one word ("is reading") and linked to the "enrolled" headword.
  - 孔林 sentence: 曲阜 is split into 曲 + 阜, and 曲 is tagged "bent / crooked" because no sense fits.
  - 单点登录 sentence: 有了 is tagged with the "I've got it!" sense because no sense fits.
- Segmentation flags raised during the round and fixed on re-segmentation: 有的 (from 所有的), 细看 (from 仔细看), 学期 (from 大学期间).
- Elaboration 孔雀王朝 cites the traditional Maurya/mayūra ("peacock") link, hedged as "was linked to".
