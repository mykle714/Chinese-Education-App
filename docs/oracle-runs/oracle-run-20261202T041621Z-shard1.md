# Oracle run 2026-12-02T04:16Z — shard 1/2 (role NEW, zh only)

- Backup: `server/backups/det-20261202T034715Z-shard1-new.sql.gz`
- Scope: §3b `--new` (no `--discoverable` work this round, per worker role)
- Batch (25): 由不得, 由头, 私下, 私事, 私人, 私家车, 私底下, 私心, 私会, 私有制, 私服, 私法, 私生子, 私生活, 私立学校, 私藏, 私行, 私语, 私办, 私运, 结党营私, 经由, 自由中国, 自由古巴, 自由基
- Result: **25/25 promoted** (`promote-discoverable.js --apply`). §5 check: 25 discoverable, 0 rows with a null core enrichment column.
- Convergence: the final planner re-run over the batch returned **0 prompts across 0 scripts**.
- Usage at end of round: five_hour 15%, seven_day 57%.

## Steps
| Step | Result |
|---|---|
| pinyin → clusters (manifest steps 1–8) | converged |
| long-definitions | Updated 25; longdef-citations 0 prompts |
| example-sentences | Updated 23 + 2 rewrites |
| breakdown-senses | Updated 24 |
| breakdown-elaboration | 10 notes accepted, the rest null |
| superposition-groups | 0 prompts (apply run to stamp) |
| backfill-classifier (v2) | 5 with a classifier (私事 件, 私家车 辆, 私生子 个, 私立学校 所, 自由古巴 杯), 20 without |

## Review flags
- ⚠ CLUSTER REVIEW: 由不得 (two senses kept as one construction); 私服 (cedict lacks the "casual clothes" sense); 私行 (the travel/incognito senses are literary).
- ⚠ SHORT GLOSS REVIEW: 私人 → "crony"; 私行 → "to travel incognito".
- ⚠ BREAKDOWN SENSE REVIEW: 由不得 (由 is a best fit); 私服 (服 has no "server" candidate); 私行 (行 = "to walk / to go"); 结党营私 (结 is the closest candidate); 自由中国 / 自由古巴 / 自由基 (自由 is an opaque compound); 自由古巴 (巴 in 古巴 is a transliteration).
- Example-sentence reviewer rejections, replaced by rewrites: 由不得 idx1 「我由不得哭了起来」; 私行 idx0 「私行决定」.
- Segmentation audit fixes: 有一点 (two 私心 sentences), 要有 (私生活).
- No §3c drops. No SENSE RENAMED or SENSE SPLIT lines.
