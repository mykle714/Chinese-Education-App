# Oracle run 2026-12-09T01:47:10Z — shard 3/4 (zh, NEW worker)

Single autonomous cron round. zh only. NEW role: §3 refresh was skipped, and this round ran `--new` only.

## Session budget

| Window | Start → end (UTC) | Utilization before → after | Rounds | Park |
|---|---|---|---|---|
| (five_hour not reported) | 01:47 → 02:19 | weekly_all 54% → 54.1% | 1 | none |

**What ended the run:** the §6c convergence gate. Re-running the planner over the batch gave 1 prompt across 1 script: `backfill-breakdown-senses` for 闪闪, a known permanent residue (see Uncertain). Otherwise the batch is converged. The round stopped after one batch as instructed.

## Backup

`server/backups/det-20261209T014710Z-shard3-r0147.sql.gz`

Restore: `gunzip -c server/backups/det-20261209T014710Z-shard3-r0147.sql.gz | docker exec -i cow-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"`

## Words (`--new`, batch of 25)

**Promoted (24), shown as id / numbered pinyin / level:**
闪身 112311 shan3 shen1 L6 · 闪退 112315 shan3 tui4 L5 · 闪电战 112323 shan3 dian4 zhan4 L6 · 闪点 112327 shan3 dian3 L6 · 间充质 112759 jian1 chong1 zhi4 L6 · 陈寿 114047 chen2 shou4 L6 · 隐伏 114531 yin3 fu2 L6 · 隐灭 114567 yin3 mie4 L6 · 鸡犬不宁 115295 ji1 quan3 bu4 ning2 L6 · 电子伏特 115863 dian4 zi3 fu2 te4 L6 · 电子琴 115883 dian4 zi3 qin2 L5 · 震天价响 116123 zhen4 tian1 ga xiang3 L6 · 震响 116155 zhen4 xiang3 L6 · 青年旅舍 116503 qing1 nian2 lv3 she4 L4 · 青旅 116507 qing1 lv3 L5 · 音响 117291 yin1 xiang3 L4 · 响 117327 xiang3 L2 · 响器 117331 xiang3 qi4 L6 · 响度 117335 xiang3 du4 L6 · 响雷 117347 xiang3 lei2 L5 · 饼 118815 bing3 L4 · 饼子 118819 bing3 zi L5 · 松饼 120963 song1 bing3 L4 · 鱼水之欢 121279 yu2 shui3 zhi1 huan1 L6

**Not promoted (1):** 闪闪 112319. Blocker: `backfill-breakdown-senses`. Its component 闪 has no `definitionClusters`, so the step returns Skipped and never stamps. This is the known all-unclustered stall (same as 沉沉 on 2026-12-05). It needs a design decision, not another loop.

**Corpus:** 45,893 of 114,701 zh rows are now discoverable.

## Per script

| Script | Prompts | Rows updated | Rejections / retries |
|---|---|---|---|
| word-forms, hsk, frequency-score | 25 each | 25 each | — |
| cluster-definitions | 25 | 25 | 8 self-flagged CLUSTER REVIEW (below) |
| long-definitions | 25 drafts + review + adjudication | 25 | review rejected 3 drafts (闪闪, 响, 响雷); the adjudicator chose the opus draft each time |
| longdef-citations | 0 | — | — |
| example-sentences | writer, review, retries, and about 4 seg-audit/tagger cycles | 25 | review rejected 2: 响 (一声巨响 is not a classifier use, so the retry uses 二十一响) and 饼 (月饼 is a compound, so the retry uses 烙了几张饼); both retries were accepted |
| classifier | 25 | 25 | — |
| breakdown-senses | 22 | 22 | 3 review notes (电子琴 子, 震天价响 价, 松饼 松) |
| breakdown-elaboration | 23 drafts + 13 reviews + 2 repairs | 23 | 2 rejected as restates_definition (闪身, 闪点) and repaired to null; 11 notes kept, 12 null |
| superposition-groups | 0 | stamped by apply | — |

## A1.5 / pronunciation

No readings were changed. **Pre-existing defect:** 陈寿's display pinyin is `chén shoù`, with the tone mark on the u. `numberedPinyin` is the correct `chen2 shou4`. This is the corpus-wide "ou" tone-mark placement bug noted in earlier shard-3 runs: about 2,303 rows, 520 of them discoverable.

## Cluster review flags (verbatim)

- ⚠ CLUSTER REVIEW 闪点 (id=112327): Figurative 'flashpoint (of conflict)' is not in the source glosses.
- ⚠ CLUSTER REVIEW 陈寿 (id=114047): Proper noun; reading capitalized as a name.
- ⚠ CLUSTER REVIEW 震天价响 (id=116123): 价 here is the neutral-tone suffix ga5 (as in cedict).
- ⚠ CLUSTER REVIEW 震响 (id=116155): 'vibration' may read as physical vibration rather than sound; kept with the sound sense.
- ⚠ CLUSTER REVIEW 音响 (id=117291): Split equipment vs. acoustic quality; could be merged.
- ⚠ CLUSTER REVIEW 饼 (id=118815): 'cookie' (饼干) kept with the flat-cake sense.
- ⚠ CLUSTER REVIEW 松饼 (id=120963): Regional (Taiwan) waffle sense split off.
- ⚠ CLUSTER REVIEW 鱼水之欢 (id=121279): Literary euphemism; kept as one sense.

## Guardrail evidence (§5)

- Every promoted row has non-null partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier and difficulty. `breakdown` is null only on single-character 响 and 饼, where the step does not apply.
- Approved/flagged fields written this run: **0**.
- Rows that are discoverable but have no valid level: **0**.
- Corpus-wide orphaned breakdown senses: **0**.

## Content samples

- **响 clusters:** to make a sound (verb), loud (adj), sound / noise (noun), classifier for noises.
- **响 long-def (classifier):** "Used to count separate bangs, booms or rings, such as the shots of a gun or claps of thunder."
- **鸡犬不宁 long-def:** "Describes a place thrown into such chaos that nobody, not even the farm animals, gets any peace. It often blames a troublemaker who upsets a whole home or village."
- **闪电战 long-def:** "A war plan built on a fast, sudden attack that tries to win before the other side can react. It is also used for any quick, full-force effort in business or sport."
- **响 sentences:** 电话响了半天，也没人接。 / 音乐开得太响了，能小声一点吗？ / 夜里一点儿响都没有，安静极了。 / 欢迎仪式上，礼炮一共放了二十一响。
- **饼 sentences:** 早上我吃了一张葱油饼。 / 妈妈在厨房里烙了几张饼，香极了。 / 这种饼是用什么做的？
- **Breakdown notes:** 闪电战 “Lightning war”: a calque of German Blitzkrieg… · 鸡犬不宁 “Chickens dogs not at peace”: such an uproar that even the farmyard animals are thrown into a panic. · 鱼水之欢 (origin) “Fish and water's joy”: a fish and water belong together, an old image for a couple's closeness.

## Uncertain / double-check

- **闪闪 is blocked** by the all-unclustered breakdown-senses stall. The step is stamped only if 闪 gets clustered or the script learns to stamp this case. That is a user design call.
- **Approximate breakdown sense labels:** 电子伏特 特 (part of the transliteration 伏特, labelled "special / unusual"), 震天价响 价 (an adverbial suffix, labelled "price / value"), 陈寿 寿 (a given name, labelled "longevity"), 间充质 质 ("quality / nature" for substance).
- **Seg-audit splits:** 呼声, 小的, 吃的, 过得, 多年, 加点. The resegmentation left "得很" in 鱼水之欢's sentence, tagged as a particle. 二十一 is segmented as 二|十一; the audit cannot merge segments.
- **鱼水之欢** is kept as a literary euphemism. The sense also covers intercourse, but every authored text is non-explicit, so the §3c drop did not apply.
- **Near-miss:** during the convergence check I ran `backfill-breakdown-senses.js --words=闪闪` once **without** `BACKFILL_ORACLE=apply`. It returned Skipped before building a request, so no API call and no billing happened.

## Content-policy drops

0.
