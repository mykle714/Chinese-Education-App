# Oracle run 20261205T184713Z (shard 3/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 3/4 (id % 4 = 3) |
| Batch (23) | 持方, 持枪, 持股, 料持, 新唐书, 断章取义, 日至, 普降, 服务规章, 正负, 水土保持, 无所不至, 甘味, 甘德县, 甘蓝, 直至, 短至, 章子, 章程, 维持生活, 背负, 至宝, 至爱 (初探 excluded: known breakdown-senses stall) |
| Backup | `server/backups/det-20261205T184713Z-20261205T184713Z-shard3-new.sql.gz`. Shared KEEP=1 has since pruned it from server/backups; the surviving copy is `/tmp/s34/det-20261205T184713Z-20261205T184713Z-shard3-new.sql.gz` |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | **23/23 promoted**, 0 not ready |
| Content-policy drops | none |
| Usage | weekly_all 65% at start and at the last check (resets 2026-12-07 01:00 UTC) |

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions-array (18 stamped), parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (cluster → rank → critic → freq → tiebreak), long-definitions (23, reviewer accepted all), longdef-citations (0 prompts, apply stamped 23), example-sentences (generator → reviewer → seg-audit → tagger × 3 sentences; 23 updated, Failed 0), classifier, breakdown-senses (22 updated), breakdown-elaboration, and superposition-groups (0 prompts; all 42 characters already current, applied to stamp).

## §5 verification
- discoverable_without_level: **0**
- Validations created or touched since the run started: **0**
- Batch rows missing POS / longDef / examples / frequency / breakdown, or not discoverable: **0**
- Breakdown-sense orphan drift (the verification query): **0**
- Corpus: 39,547 zh rows discoverable. This is a moving subset.

## Clusters
- Multi-cluster words:
  - 无所不至: "stop at nothing" and "reach everywhere"
  - 甘蓝: "cabbage" and "Chinese broccoli"
  - 章程: "rules" and "charter"
  - 背负: "carry on back" and "shoulder/bear"
- The other 19 words have one cluster each.

## Classifiers
- 持方: 个
- 新唐书: 部, 本
- 服务规章: 条, 项
- 甘蓝: 棵, 颗
- 章子: 枚, 个
- 章程: 份, 条
- 至宝: 件
- The other 16 words got none.

## Breakdown elaboration
- **Notes written (9), all accepted by the validator:**
  - Image: 持方, 新唐书, 日至, 无所不至, 短至, 至宝, 至爱
  - Origin: 断章取义 (the Book of Songs stanza-quoting practice)
  - Sound: 甘德县 (Tibetan "Gadê")
- **No note (14):** the rest.

## Items for human review
- **新唐书:** the cedict gloss "History of the Later Tang Dynasty" is inaccurate. It is the New Book of *Tang*, not the Later Tang (五代后唐). CLUSTER REVIEW flagged it.
- **料持:** the split between "arrange" and "take care of" was a judgment call (one cluster). In breakdown-senses, 料 → "to expect / anticipate" is only the closest available label.
- **甘蓝 breakdown-senses:** 蓝 was assigned "blue". "The indigo plant" is arguably the better label, since 蓝 names a plant here. Worth a validator look.
- **服务规章 breakdown-senses:** 服 → "to obey / submit". No candidate label means "to serve".
- **Segmentation:**
  - 西宁 is split into 西/宁 (甘德县 sentence 3), so 宁 is tagged as the surname sense.
  - Seg-audit split these segments: 要看, 早就, 真是, 有一点, 得很, 的话, 有一套, 有了.
- **持方 classifier 个:** borderline. The other choice was none.
