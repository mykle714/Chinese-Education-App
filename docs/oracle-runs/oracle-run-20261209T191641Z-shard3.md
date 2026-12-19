# Oracle run 20261209T191641Z — shard 3/4 (zh, NEW worker, round r1947)

- **Scope:** `oracle-plan.js --new --shard=3/4`, zh only. The --discoverable scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261209T184715Z-shard3-r1947.sql.gz`
- **Batch (25):** 扣扣, 苗条, 莫霍面, 万邦, 制造厂, 复句, 见访, 访员, 访问量, 访港, 访亲问友, 设厂, 语句, 证供, 警句, 读破句, 豆苗, 贝尔墨邦, 走亲访友, 车厂, 邦, 邦硬, 酒厂, 金句, 霍克海姆
- **Promoted:** 24. **Not ready:** 1 (扣扣).

## Convergence
The final planner re-run over the batch found 1 prompt across 1 script: `backfill-breakdown-senses` on 扣扣. This is the known all-unclustered stall: the word's component characters have no clusters, so the word is never stamped. I recorded 扣扣 as blocked and did not loop on it. Superposition-groups exported 0 prompts; I still ran apply, which reported 23/23 complete.

## Review flags
- ⚠ CLUSTER REVIEW 车厂 (id=104719): one sense, "car factory or repair shop", covers both manufacturing and repair. I kept it as a single sense.
- ⚠ CLUSTER REVIEW 邦 (id=108547): mostly a bound or literary form. I kept it as a single noun sense.
- BREAKDOWN SENSE REVIEW:
  - 莫霍面: 莫 is phonetic.
  - 见访: 见 is a literary marker of an action done to the speaker.
  - 贝尔墨邦: every character is phonetic.
  - 霍克海姆: every character is phonetic.
- ⚠ BREAKDOWN ELABORATION REVIEW 访亲问友: I rejected my own first draft because it only restated the definition. The retry returned `{"kind": null}`, so no note was written.
- **Seg-audit:** 11 segment exceptions were stored across 72 sentences. Flagged segments: 频发, 长得, 一家, 在地下, 好不, 要有.
- **Long-definitions:** 25 updated. The chooser picked the opus draft 3 times; I rejected my own drafts for 酒厂, 访员 and 语句.
- **Breakdown elaboration:** 8 notes accepted:
  - image: 苗条, 警句, 读破句, 金句
  - sound: 莫霍面, 贝尔墨邦, 霍克海姆
  - origin: 见访

  Every other word got no note.
- **Content policy (§3c):** nothing dropped.

## Verification
- Discoverable rows with no level: **0**
- frequencyScore drift among discoverable rows: **0**. Corpus-wide, 166 non-discoverable rows drift; none are in this batch.
- Validator-approved or flagged rows in this batch: **0**, so no validated field could have moved.
- zh discoverable count: **47532**. This counts a moving subset that grows as the backfill continues.
- weekly_all usage at the end: **74.3%** (cap 85%; resets 2026-12-14T01:00Z).
