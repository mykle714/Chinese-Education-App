# Oracle run: shard 1/2, zh, NEW (偏/便/人/黄 batch)

- **Budget at end:** session 23%, weekly_all 70%
- **Backup:** `server/backups/det-20261202T184714Z-20261202T184714Z-shard1-new.sql.gz`
- **Convergence:** I re-ran the planner over this batch plus 皇恩 with `--shard=1/2`. It reports only `backfill-breakdown-senses` for 偏偏 and 皇恩 (2 prompts). Both are structural blocks, so the run converged. The run is not parked.
- **§5:**
  - 23 of 24 rows were promoted.
  - Validations rows touched: 0.
  - Discoverable rows without a level: 0.
  - Rows with an orphaned breakdown sense: 0.
  - Every promoted row has non-null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, breakdown, classifier and difficulty.
- **§3c drops:** none.

## Promoted (23)
- 不测 2619
- 不义之财 2755
- 中财 3723
- 人权观察 5793
- 人民警察 5821
- 人老珠黄 5887
- 令人鼓舞 6377
- 便利商店 7921
- 便衣警察 7961
- 信用观察 8323
- 偏三轮 9037
- 偏低 9039
- 偏光 9043
- 偏劳 9047
- 偏好 9053
- 偏差 9059
- 偏师 9061
- 偏微分 9065
- 偏心 9067
- 偏心眼 9069
- 偏爱 9071
- 偏房 9073
- 黄瓜 122679

## Not promoted (1)
- 偏偏 9041 — blocked on `backfill-breakdown-senses`. Its component 偏 (id 9036) is in shard 0 and is not discoverable yet, so it has no definition clusters and the script skips the word without stamping it. This clears once 偏 is clustered.
- 皇恩 76443 (from an earlier round) is still blocked for the same structural reason.

## Per-script results
| Step | Result |
|---|---|
| example-sentences | 24/24 written. The validator rejected 不测 (不测之人, 一场不测的大雨: unnatural), 偏三轮 (a travel mismatch) and 偏劳 (used as a request opener); all were rewritten and accepted |
| classifier | 24 rows, 8 with a classifier: 不义之财 笔, 人民警察 名/位, 便利商店 家, 便衣警察 名/位, 偏三轮 辆, 偏师 支, 偏房 间, 黄瓜 根/条 |
| breakdown-senses | 22 updated. Forced or uncertain labels: 中 (中财), 舞, 用 (信用), 差, 分, 心, 房 |
| breakdown-elaboration | 10 notes accepted (不测, 中财 origin, 人老珠黄, 令人鼓舞, 偏三轮, 偏劳, 偏师, 偏心, 偏心眼, 偏房). 13 null. The 黄瓜 draft was flagged as folk_etymology and repaired to null |
| superposition-groups | 偏, 测, 珠, 财 updated; 24/24 word rows complete |

## Review notes
- **SHORT GLOSS REVIEW:** 不测 → "mishap".
- **Segmentation audits** caught wrongly glued segments:
  - 从来不;
  - 天天 (in 一天天);
  - 十四 (in 二十四);
  - 天气 (in 冬天气温);
  - 天才 (in 一天才);
  - 傅说 (in 师傅说);
  - 门前 (in 出远门前).

  小王 was still split into 小/王 after re-segmentation.
- **The 黄瓜 elaboration:** the validator flagged the drafted origin story as folk etymology, and it was repaired to null. The word ships without a note.
