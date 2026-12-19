# Oracle run 20261207T1347Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4 (`id % 4 = 3`), one round. Refresh scope (`--discoverable`) skipped — owned by another worker.
- **Backup:** `server/backups/det-20261207T134711Z-20261207T1347Z-shard3-new.sql.gz` (server copy since pruned by another shard's backup; local copy kept at `/tmp/s34/`).
- **Batch (25):** 明示, 春播, 有染, 有氧操, 有益, 有色无胆, 李怀远, 东亚峰会, 林怀民, 染布, 染织, 染发剂, 比划, 民穷财尽, 民变峰起, 法国革命, 波峰, 洗心革面, 流播, 混合感染, 汤武革命, 满怀, 炎夏, 无益, 无穷小
- **Result:** promoted **25 / 25** (0 not ready). Convergence: planner re-run over the batch → **0 prompts across 0 scripts**.
- **Verification (§5):** every batch row has POS, long definition, example sentences, frequency score, breakdown, classifier and difficulty; discoverable zh rows without level 1–6 = 0; approved/flagged validations touched = 0; breakdownSenseOrphan = 1 (flat vs start).
- **Corpus discoverable (zh):** 42,506 (a moving subset; the backfill is still in progress).
- **Usage at close:** `weekly_all` 14%; `five_hour` not open.

## Review lines (need a human look)
- **CLUSTER REVIEW:** 民穷财尽 (causative "drive the nation to bankruptcy" paraphrase kept); 民变峰起 (POS uncertain); 满怀 (2 notes: "full on" collision sense and the livestock sense); 有色无胆 (lustful-but-timid vs all-talk split); 比划 (gesture vs fight clusters may merge).
- **SHORT GLOSS:** 比划 → "to practice moves".
- **Long definitions:** 22 accepted first pass; 明示, 比划, 炎夏 rejected by review → opus won all 3 adjudications.
- **Breakdown senses (`BREAKDOWN SENSE REVIEW`):** 汤 in 汤武革命 is King Tang (no proper-name cluster on 汤); 命 in 革命 tagged "fate" (no "mandate" cluster). Also noted: 峰 in 民变峰起 is a stand-in for 蜂 "bee" (no fitting cluster); 李怀远 / 林怀民 given-name chars tagged by literal reading; 染 in 有染 tagged "to contaminate".
- **Det gaps:** 汤 lacks a proper-name sense; 命 lacks "(heavenly) mandate"; 峰 lacks the 蜂-variant reading.

## Example sentences
- 3 per word. Critic rejections regenerated: 有色无胆 s0 → 他总爱跟女同事开暧昧的玩笑，真有机会了却又不敢，是个典型的【有色无胆】。; 有益 s2 → 你觉得玩游戏对孩子【有益】吗？
- Seg-audit splits: 好用, 有人, 百年, 对心, 了却, 有办法, 常用, 一个人, 零时, 个人, 不安, 上学, 真是 (11 exception tokens stored).
- Samples: 比划 — 他不会说中文，只好用手比划。 / 满怀 — 毕业那天，她满怀希望地走出了校门。

## Breakdown elaboration
- 11 notes, all validator-accepted; 14 words got no note (literal = definition, names).
- Samples: 有色无胆 — “Have lust, no gall”: the gall bladder was thought to hold courage, so it is desire without the nerve to act. / 法国革命 — “France strip-the-mandate”: the old term for ending a dynasty's heavenly mandate came to mean “revolution”.

## Other
- Classifier: 8 with classifiers (有氧操 节/套, 东亚峰会 届/次, 染发剂 瓶/支/盒, 法国革命 场/次, 波峰 个, 混合感染 种, 炎夏 个, 无穷小 个), 17 none.
- Superposition: 0 prompts (all 50 chars current); apply stamped 25/25.
- Drift: sentenceSenseOrphan 266 → 216 (other worker's reconcile; none run here); breakdownSenseOrphan flat at 1.
- Content-policy drops: none (有染 / 有色无胆 are non-explicit; kept).
