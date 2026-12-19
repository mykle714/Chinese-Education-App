# Oracle run 20261207T1447Z — shard 3/4 (zh, NEW worker)

- **Scope:** zh `--new`, shard 3/4, one round. Refresh scope (`--discoverable`) skipped; another worker owns it.
- **Guardrail that ended the run:** §6c convergence. The planner re-run over the batch returned **0 prompts across 0 scripts**.
- **Backup:** `server/backups/det-20261207T144712Z-20261207T1447Z-shard3-new.sql.gz` (restore: `gunzip -c <file> | psql …` per `backup-det.sh`).
- **Batch (25):** 无穷集, 热播剧, 奖池, 奖章, 发出指示, 皮革商, 益, 益智, 益生菌, 石头火锅, 破缺, 示好, 示威运动, 示性类, 示指, 穷二代, 穷山恶水, 穷极, 穷酸, 穷鬼, 网上广播, 缺, 缺位, 缺失, 缺德事
- **Result:** promoted **25 / 25** (0 not ready). Levels: 缺 4; 热播剧, 奖池, 奖章, 发出指示, 益, 益智, 益生菌, 石头火锅, 示好, 示威运动, 穷鬼, 网上广播, 缺失 5; the other 12 are 6.
- **Verification (§5):** every batch row has POS, long definition, 3 example sentences, frequency score, classifier and difficulty. Breakdown is NULL only on the single characters 益 and 缺, which is expected. Discoverable zh rows without a level 1–6 = 0. Approved/flagged validations touched = 0.
- **Corpus discoverable (zh):** 42,581 / 114,701. This is a moving subset, because the backfill is still running.
- **Usage at close:** `weekly_all` 14%; the `five_hour` window was not open.

## Review lines (need a human look)
- **CLUSTER REVIEW:** 石头火锅 ('claypot' vs 'stone pot' gloss); 穷二代 (cedict 'see also' gloss).
- **Breakdown senses (`BREAKDOWN SENSE REVIEW`):** review notes were written for 无穷集 集, 热播剧 热, 示好 好, 示威运动 运/动, 穷山恶水 恶 and 穷鬼 鬼.
  - 热 in 热播剧 is tagged "fervent, ardent". That is the closest cluster available, but it is not ideal ("popular" fits better).
  - The review note for it wrongly names 火's "popular, hot" label. The note is harmless but inaccurate.
- **Long-def adjudicator slip:** prompt `c67a446f1ab40b29` (示指) was answered `{"accept":true}` instead of `{"winner":…}`. The stored long definition is still the intended Option B text. Please check 示指's longDefinition.
- **Breakdown-elab repair:** my first 无穷集 draft commented on the 穷 gloss, and the validator flagged it as sense_correction. The repaired note was accepted: “Without-end set”: a collection whose members never run out, however far you count.

## Example sentences
- 3 per word, 25 rows updated.
- One critic rejection, regenerated: 穷极 s2 → 那座宫殿装修得穷极奢华，连门把手都是金的。
- Seg-audit splits: 人们, 就是, 线上, 有人, 得了, 得分 (inside 懂得分辨). The tagger also saw a spurious 人中 segment in 没有人中头奖.

## Long definitions (samples)
- 益生菌 — Live helpful bacteria that support your gut health. They are found in yogurt and sold as drinks or capsules.
- 示好 — To make a friendly gesture toward someone to win them over or ease tension. It is used for people, companies, and countries reaching out.
- 穷山恶水 — A wild, barren place with poor soil and dangerous rivers where life is hard. It can also hint that the people there are rough and hard to deal with.
- 缺德事 — A mean, spiteful act that hurts others for no good reason, like cheating the old or playing a cruel trick.

## Other steps
- **Classifier:** 25 rows. 8 got a classifier: 热播剧 部, 奖章 枚, 皮革商 个/位, 石头火锅 个, 示威运动 场/次, 示指 根, 穷鬼 个, 缺德事 件. The other 17 have none.
- **Breakdown senses:** 23 updated. Breakdown elaboration: 14 notes, 9 null.
- **Superposition:** 0 prompts; apply stamped 23/23.
- **A1.5 readings:** no changes.
- **Drift:**
  - breakdownSenseOrphan went from 1 to 0.
  - sentenceSenseOrphan went from 216 to 166. That scope belongs to the other worker; no reconcile was run here.
  - No SENSE RENAMED or SPLIT lines.
- **Content-policy drops:** none. 穷鬼 and 缺德事 are mild insults, not slurs, so they were kept.
