# Oracle run 20261203T014712Z — shard 1/2 (zh, --new)

- **Scope:** zh `--new`, shard 1/2, one round. Role NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T014719Z-20261203T014712Z-shard1-new.sql.gz`. It was written successfully. `DET_BACKUP_KEEP=1` means shard 0's 02:17 dump has since pruned it. The surviving pre-image is `det-20261203T021712Z-shard0-refresh.sql.gz`.
- **Usage:**

  | | Session | Weekly |
  |---|---|---|
  | Mid-run | 38.6% | 77.3% |
  | End | 49% | 79% |

- **Batch (25):** 偏偏, 百货店, 省察, 眼珠儿, 石鼓区, 破财, 私偏, 美容店, 考察, 考察船, 肉眼观察, 自封, 花柳病, 花鼓, 落地鼓, 药店, 见财起意, 亲测, 观察, 观察力, 观察者, 观测台, 观测者, 解封, 护封
- **§3c drops:** none. 花柳病 (venereal disease) is a medical term, not explicit content, so it was kept.
- **Result:** 24 of 25 promoted (dry run, then apply).
  - **偏偏 (id 9041) is still not ready.** Its component 偏 (id 9036, shard 0, not discoverable) has no `definitionClusters`, so `backfill-breakdown-senses` skips 偏偏 and exports no prompt. This is its third round as a carry-over.
  - **Convergence:** the planner re-run over the 24 promoted words returned 0 prompts across 0 scripts. Before the classifier ran, a promote dry run showed 19 rows "not ready: backfill-classifier": the step became applicable only once POS landed. The re-plan picked it up.
- **§5 verification:**

  | Check | Result |
  |---|---|
  | Reviewed fields overwritten since run start | 0 |
  | Discoverable rows without a level | 0 |
  | Promoted batch rows missing a required column | 0 (24 of 24 discoverable) |
  | Corpus-wide breakdown-sense orphan drift | 0 |

## Review flags
- **Long definitions:** first drafts were rejected for these reasons:

  | Word | Reason |
  |---|---|
  | 考察 (verb), 考察船, 自封 (limit sense), 花鼓 (dance), 药店, 观察 (verb), 解封 | over 200 characters |
  | 花柳病 | register commentary |
  | 自封 | cited 故步自封, an idiom containing the headword |

  All were retried and accepted.
- **Pronunciation:** 肉眼观察's pronunciation is stored as `roù`, with the tone mark misplaced. This is pre-existing and was left untouched; it needs a pinyin repair.
- **Example sentences:**
  - 72 drafted (3 × 24), with sense picks for 眼珠儿, 考察, 自封, 花鼓 and 护封.
  - One was rejected and rewritten: 肉眼观察 #1 became 细菌太小了，用【肉眼观察】是看不见的。
  - Segmentation exceptions: 12 tokens on 11 of 69 audited sentences: 都会, 真是, 我去, 才能, 奶奶的, 定时, 有一点, 十四, 上去, 坏了.
- **Breakdown-sense review notes:**
  - 石鼓区: the stone drums are the place-name source.
  - 破财: 破 as "spend / break into" (破费); the closest candidate is "to break / destroy".
  - 肉眼观察: 肉 as "of the body / unaided".
  - 花柳病: 花柳 as a euphemism for the pleasure quarters.
  - 落地鼓: 落地 as "floor-standing".
  - 亲测: 测 as "to test"; the closest candidate is "to measure".
  - 解封: 封 as "to close off" (lockdown).
  - 护封: 封 as "cover / wrapper". No such cluster exists on 封, so "to seal" was used.
- **Classifier:** 24 updated, 11 with a measure word:
  - 家: 百货店, 美容店, 药店
  - 颗: 眼珠儿
  - 艘/条: 考察船
  - 面: 花鼓, 落地鼓
  - 位/名: 观察者, 观测者
  - 座: 观测台
  - 张: 护封
- **Breakdown-elaboration:** 9 notes were drafted and the validator accepted all 9:
  - image: 眼珠儿, 破财, 自封, 花鼓, 落地鼓, 见财起意, 解封, 护封
  - origin: 花柳病

  15 words have no note by design.
- **Superposition:** all 39 characters were already current, so there were 0 prompts. The apply run stamped all 24 rows.
