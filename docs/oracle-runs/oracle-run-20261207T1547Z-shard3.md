# Oracle run 20261207T1547Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `det-20261207T154711Z-20261207T1547Z-shard3-new.sql.gz`. The copy in `server/backups/` was pruned by shard 1's next backup (KEEP=1 is shared across shards). A surviving copy is at `/tmp/s34/det-20261207T154711Z-20261207T1547Z-shard3-new.sql.gz` (restore: `gunzip -c <file> | psql …` per `backup-det.sh`).
- **Batch (25):** 缺油, 缺血, 缺钱, 缺额, 罗锅桥, 联播, 胆力, 胆大包天, 胆小, 胆战, 胆结石, 胆识, 自由体操, 色胆包天, 虚怀若谷, 表示层, 补益, 西夏区, 计划生育, 诺贝尔奖, 赫, 赫拉, 赫斯提亚, 赫然, 赫尔曼德
- **Result:** promoted **25 / 25** (0 not ready). Levels: 缺钱, 胆小, 诺贝尔奖 4; 缺油, 联播, 计划生育 5; the other 19 are 6.
- **Verification (§5):** batch rows discoverable = 25. Discoverable zh rows without a level 1–6 = 0. Validations created since round start = 0. Corpus breakdown sense orphans = 0.
- **Corpus discoverable (zh):** 42,656 / 114,701 (was 42,581). This is a moving subset, because the backfill is still running.
- **Usage at close:** `weekly_all` 15%.

## Review lines (need a human look)
- **CLUSTER REVIEW:** 联播 (awkward gloss); 胆小 ("cowardice" is a noun gloss on an adjective); 赫尔曼德 (personal name vs Helmand province split); 赫然 (soft boundary between "suddenly/strikingly" and "furiously"); 缺血 (blood-bank shortage split from medical ischemia).
- **Breakdown senses:** transliteration characters (赫拉, 赫斯提亚, 赫尔曼德, 诺贝尔奖) were tagged with the best-guess cluster plus a review note — the characters are used for sound only.
- **Det gap:** 赫 has no "hertz" sense cluster.
- **Breakdown-elab repair:** the 胆战 note was flagged `wrong_literal_translation` (战 here means "to tremble", not "to fight"). Repaired to “Gall trembles” and accepted ("Repaired by Opus: 1").

## Example sentences
- 3 per word, all 25 rows written; retried sentences went through seg-audit and taggers again.
- Seg-audit splits: 真是, 的话 (胆大包天); 得了 (胆结石); 除了 (色胆包天); 一个 (诺贝尔奖); 开门, 顶上 (赫然); 和平 (自由体操); 国家 (计划生育); 才能 (虚怀若谷); 百年 (罗锅桥); 人才 (胆大包天); 那是 (赫, retry).

## Other steps
- **Classifier:** 25 rows. 3 got a classifier: 罗锅桥 座, 胆结石 颗/块, 诺贝尔奖 项. The other 22 have none.
- **Breakdown senses:** 24 updated (赫 is single-char). Breakdown elaboration: image notes for the 胆 words, 罗锅桥, 自由体操, 虚怀若谷; sound notes for 诺贝尔奖, 赫拉, 赫斯提亚, 赫尔曼德.
- **Superposition:** 0 prompts; apply stamped 24/24.
- **Drift:**
  - breakdownSenseOrphan stayed at 0.
  - sentenceSenseOrphan went from 166 to 116 corpus-wide. That scope belongs to the other worker; no reconcile was run here.
- **Content-policy drops:** none. 色胆包天 is a mild idiom about lust, not explicit content, so it was kept.
