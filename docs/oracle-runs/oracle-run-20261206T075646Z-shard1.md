# Oracle run 20261206T075646Z (shard 1/4, zh, --new worker)

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 2026-12-06 07:17Z → 07:56Z | 77% → 77% | 1 | none |

**Ended by:** convergence. The planner re-run over the batch returned 0 prompts across 0 scripts. This was a single-round invocation.

## Backup
`server/backups/det-20261206T071715Z-shard1-r0717.sql.gz`. It has already been pruned by a later shard's backup (KEEP=1 is shared).
Restore: `gunzip -c <file> | psql -h 127.0.0.1 -U cow_user -d cow_db`

## Words promoted (24/24, none rejected)
一错再错 (945, yī cuò zài cuò, L5); 上下床 (1557, shàng xià chuáng, L4); 不减当年 (2617, bù jiǎn dāng nián, L6); 主谋 (4001, zhǔ móu, L6); 乳液 (4361, rǔ yè, L5); 以权谋私 (6473, yǐ quán móu sī, L6); 修正液 (8397, xiū zhèng yè, L4); 共谋罪 (12093, gòng móu zuì, L6); 再一次 (12269, zài yī cì, L2); 再不然 (12273, zài bù rán, L5); 简报 (82853, jiǎn bào, L5); 简本 (82865, jiǎn běn, L6); 简直 (82873, jiǎn zhí, L4); 简称 (82877, jiǎn chēng, L5); 简编 (82881, jiǎn biān, L6); 简要 (82889, jiǎn yào, L5); 简阳市 (82901, jiǎn yáng shì, L6); 经久 (85133, jīng jiǔ, L6); 观止 (99053, guān zhǐ, L6); 解决争端 (99213, jiě jué zhēng duān, L5); 重审 (109713, chóng shěn, L6); 野炮 (109925, yě pào, L6); 长生久视 (112065, cháng shēng jiǔ shì, L6); 马后炮 (119481, mǎ hoù pào, L5)

Corpus after the round: 40,643 discoverable out of 114,701 zh rows.

## Content-policy drops
1 word: 约炮 (explicit-sexual). Logged in `server/logs/oracle-concerns.md` and `oracle-excluded-words.json`.

## Per script
- frequency-score, cluster-definitions, long-definitions: all 24 applied. longdef-citations had 0 prompts.
- **example-sentences:** 24 updated over several apply loops.
  - The reviewer rejected index 2 for 观止 and for 经久; both were replaced.
  - Segmentation fixes:
    - The 简阳市 sentences were rewritten to avoid 成都 and 四川, which the segmenter split into 成+都 and 四+川.
    - 重审: the audit flagged 有了.
    - Other audits flagged 除了, 的话, 得很, 多年, 都会 and 还有 as bad merges.
  - A duplicate 乳液 free-slot sentence was replaced with 这瓶乳液的味道很好闻.
- **classifier:** 24 updated.
  - With a classifier (8): 上下床 张, 主谋 个/名, 乳液 瓶, 修正液 瓶/支, 简报 份/期, 简本 本/部, 简编 本/部, 野炮 门.
  - The other 16 got none.
- **breakdown-senses:** 24/24. Low-confidence picks were written to reviewNotes:
  - 简阳市: 简 and 阳 are place-name syllables, so no sense really applies.
  - 简本: 本 was mapped to the book-classifier sense.
  - 不减当年: 当 was mapped to "the very same".
  - 长生久视: 视.
- **breakdown-elaboration:** 24 written.
  - Notes: 上下床, 不减当年, 乳液, 简要, 野炮; origin notes for 观止 (Ji Zha / 叹为观止), 长生久视 (Laozi ch. 59) and 马后炮. Everything else is null.
  - The validator rejected 经久 (restates the definition); the repair is null.
  - The validator rejected 马后炮's first note (an invented "called too late" bridge). The repair reads 后 as "after", which matches the cedict chess gloss.
- **superposition-groups:** 0 prompts; apply stamped 24/24.

## Cluster review flags
- `CLUSTER REVIEW 主谋 (id=4001): pos: 主谋 can also be a verb 'to mastermind'; only noun glosses present`
- `CLUSTER REVIEW 乳液 (id=4361): register split: everyday cosmetic 'lotion' vs technical 'emulsion'`

## Guardrails / verification
- All 24 rows are discoverable with every required column non-null.
- Approved/flagged fields written this round: 0.
- Discoverable rows without a level: 0.
- Rows with orphaned breakdown senses: 0.

## Sample content
- 马后炮 sentence: 事情都结束了，你现在说这些就是【马后炮】。 ("It's all over, so saying this now is just hindsight.")
- 观止 elaboration: “Viewing stops”: a prince at a music show said nothing could top it, so he would watch no more.
- 乳液 sentences: 洗完脸以后，记得擦点儿【乳液】。 / 把油和水用力搅拌，就能得到一种【乳液】。

## Needs a human look
- **马后炮 pronunciation** is stored as `mǎ hoù pào`. The accent is misplaced; it should be `hòu`. This is a det data issue, not touched by this round.
- 简阳市 breakdown senses for 简 and 阳 are best guesses on phonetic place-name characters.
