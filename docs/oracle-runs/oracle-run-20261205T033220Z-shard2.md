# Oracle run 20261205T033220Z — shard 2/4, zh `--new`

**Outcome:** converged. The planner re-run with `--shard=2/4 --words=<batch>` returned 0 prompts across 0 scripts, and **all 25 words were promoted** to discoverable. This was a single-round invocation, so no second round was started.

| Item | Value |
|---|---|
| Backup | `server/backups/det-20261205T033220Z-20261205T033220Z-shard2-new.sql.gz`, taken at round start. It had **already been pruned** (KEEP=1 shared across shards) when this report was written. |
| Batch | 假若, 偏移, 内爆, 喉, 喉部, 喉头, 坐观成败, 安之若素, 封泥, 巴头探脑, 引爆点, 张若虚, 拉磨, 探伤, 探员, 探子, 探望, 探测, 探班, 探知, 探听, 探亲, 探路, 探针, 探险者 |
| Promote | Considered 25, Promoted 25, Not ready 0 |
| Corpus | 38,082 of 114,701 zh rows are discoverable after this round. This is a moving subset, because the backfill is still in progress and other shards are promoting too. |
| Content-policy drops | none |
| Usage | weekly_all was at 48.2% (shown as 49%) at the end, with no override set. The five-hour window is not reported (null). |

## Promoted (id → difficulty)
假若 8986→5 · 偏移 9094→6 · 内爆 11130→6 · 喉 22370→5 · 喉部 22382→6 · 喉头 22386→6 · 坐观成败 25198→6 · 安之若素 31686→6 · 封泥 33610→6 · 巴头探脑 36682→6 · 引爆点 38802→6 · 张若虚 39050→6 · 拉磨 45730→6 · 探伤 47418→6 · 探员 47422→5 · 探子 47426→6 · 探望 47438→4 · 探测 47442→5 · 探班 47446→6 · 探知 47450→6 · 探听 47458→6 · 探亲 47462→5 · 探路 47466→5 · 探针 47470→6 · 探险者 47474→5

## §5 verification
- Validated rows overwritten: **0**
- `discoverable_without_level`: **0**
- Batch: 25/25 discoverable. The only null among the checked columns is 喉's `breakdown`, which is correct because it is a single character (dictionary-breakdown applies to multi-character words only).
- Orphaned-sense drift: **0** corpus-wide. No SENSE SPLIT lines appeared.

## Step outcomes
| Step | Result |
|---|---|
| numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score | done; converged |
| clusters | 25 done. Short glosses added: 张若虚 "Zhang Ruoxu", 探伤 "to detect flaws", 探亲 "to visit family", 安之若素 "to take in stride", 巴头探脑 "to poke and pry", 拉磨 "to turn a millstone", 探班 "to visit a film set". |
| long-definitions + citations | 25 accepted; done. |
| example-sentences | 25 done; converged. **Reviewer repairs:** 喉 #1 (now 鱼刺卡【喉】), 喉 #2 (it used the 咽喉 compound; now 【喉】间一阵发痒) and 坐观成败 #1 (now an election context). **Seg-audit fixes:** 信封 (把信封好), 里人 (村里人), 人们 (工人们), 小视 (小视频), 圈地 (一圈一圈地). 7 segment exceptions were stored. |
| classifier | 6 have a classifier: 封泥 块; 引爆点 个; 探员 名/位/个; 探子 个/名; 探针 根/个; 探险者 位/名/个. The other 19 have none. |
| breakdown-senses | 22 updated, 0 failed |
| breakdown-elaboration | 12 notes, all accepted by the validator: 内爆, 坐观成败, 安之若素, 巴头探脑, 引爆点, 拉磨, 探伤, 探班, 探听, 探路, 探针, 探险者. 拉磨 needed one over-cap retry (105 characters cut to 78). The other 12 got no note (transparent compounds, a suffix, a function word, or a name). |
| superposition-groups | 0 prompts; apply run, 24/24 complete |

## For a human to double-check
- **⚠ CLUSTER REVIEW** notes on 喉部, 封泥 and 探班.
- **Breakdown-senses REVIEW:**
  - 喉头: 头 was tagged as a suffix, but it could be "top / end".
  - 安之若素: 素 means "usual state" here.
  - 巴头探脑: 巴 means "to crane"; the nearest label was used.
  - 张若虚: 张 is the surname Zhang, and there is no surname candidate label.
  - 探班: 班 was tagged "work shift".
- **Segmentation that is still not ideal** (seg exceptions could not fix it):
  - 要不要 is stored as 要不 + 要 in 飞机的零件要不要定期探伤？ and 你要不要一起去剧组探班？. A seg-audit flag that split 不要 out of 要不要 made the segmentation worse rather than better.
  - 成了 is glued together in two sentences. Both were tagged with the sense omitted, because no candidate sense fit.
