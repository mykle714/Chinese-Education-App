# Oracle run 20261205T174718Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (24) | 受持, 受降, 周章, 周至县, 唐三藏, 唐代宗, 唐太宗, 唐德宗, 唐手道, 唐文宗, 唐朝, 唐武宗, 唐花, 唐顺宗, 图章, 大唐, 官样文章, 实至名归, 几至, 后果自负, 从天而降, 把持, 投降, 持守 (初探 excluded: known breakdown-senses stall) |
| Backup | `server/backups/det-20261205T174718Z-20261205T174718Z-shard3-new.sql.gz`. Shared KEEP=1 later pruned this file, but a copy survives at `/tmp/s34/det-20261205T174718Z-20261205T174718Z-shard3-new.sql.gz` |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | **24/24 promoted**, 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 64%, resets 2026-12-07 01:00 UTC |

## Steps run
§A1.5 tone fixes, then the full zh manifest: process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations (24 stamped), example-sentences (validator → repair → seg-audit → tagger; Failed 0), classifier, breakdown-senses, breakdown-elaboration, and superposition-groups (0 prompts; all 39 characters already current, applied to stamp).

## §5 verification
- discoverable_without_level: **0**
- Validations touched since run start: **0**
- Batch rows missing POS / longDef / examples / frequency / breakdown / classifier / difficulty, or not discoverable: **0**
- Corpus-wide breakdown-sense orphan drift: **1** (unchanged during the round). The row is 载歌载舞 (id 105103, discoverable): the 载 label "also; and; as well as; simultaneously" no longer matches a cluster on 载. It is refresh scope, which belongs to the other worker, so this round did not touch it. Repair: `backfill-breakdown-senses.js --reconcile --words=载歌载舞`.
- Corpus: 39,450 zh rows discoverable (a moving subset)

## Classifiers
- 图章: 枚, 个
- 唐花: 盆, 朵
- The other 22 words got none.

## Breakdown elaboration
- **Notes written (16), all accepted by the validator:**
  - Image: 受持, 唐三藏, 大唐, 官样文章, 实至名归, 后果自负, 从天而降, 把持, 投降, plus the six emperor temple names (唐代宗/太宗/德宗/文宗/武宗/顺宗, each written as "Tang … ancestor").
  - Origin: 唐手道 (唐 = China).
- **No note (8):** 受降, 周章, 周至县, 唐朝, 唐花, 图章, 几至, 持守.

## Items for human review
- **唐代宗:** the cedict gloss says "Emperor Taizong of Tang (727-779)". The correct emperor is **Daizong**. This is a source typo, flagged by CLUSTER REVIEW.
- **周章:** CLUSTER REVIEW flag (opaque literary binome). The reviewer rejected example sentence 1 ("一片周章"). The repair is "听到敌军来了，守城的士兵【周章】失措。"
- **后果自负:** the lead gloss "own risk" is weak.
- **Segmentation:** 西安 is split 西/安, so 安 is tagged "safe" in the second sentences of 周至县 and 唐朝. Seg-audit splits: 有一点, 真是, 地上, 只当, 正是, 正在.
- **Breakdown-senses review notes:** 周章, 周至县 (phonetic substitute for 盩厔), 唐代宗, 唐花 (唐 here is a variant of 堂), 唐顺宗, 图章, 实至名归, 投降.
- **Tone-mark placement:** 396 discoverable and 1,950 non-discoverable zh rows have misplaced tone marks. This is refresh scope and was not fixed.
