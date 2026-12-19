# Oracle run 20261208T214731Z — shard 1/4, zh, NEW

- **Started:** ~2026-12-08T21:17:12Z · **Finished:** 2026-12-08T21:47:31Z
- **Role:** NEW worker (`--new`, `--shard=1/4`), zh only; `--discoverable` scope skipped (owned by another worker).
- **Backup:** `server/backups/det-20261208T211714Z-shard1-r2117d8.sql.gz`
- **Usage at end:** weekly_all 50%, weekly_scoped 0% (reset 2026-12-14T01:00Z).

## Batch (24 words, all promoted)
阿荣旗, 高光时刻, 高梁川, 党徒, 龙形拳, 一炮打响, 不可磨灭, 交还, 交响乐团, 人寿保险, 伏, 伏尔加河, 伏特加, 伏线, 假充, 充值, 充分, 充实, 充当, 充血, 充电宝, 冰皮月饼, 包价旅游, 包囊

Drops: none (no slur / explicit-sexual words).

## Steps run (planner order)
numbered-pinyin → dictionary-breakdown → process-definitions-array → parts-of-speech → word-forms → hsk → frequency-score → cluster-definitions (30 clusters, 7 review flags) → long-definitions (伏, 假充 retried after adjudicator rejection) → longdef-citations → example-sentences (24 rows × 3 sentences; no empty pos/sense dicts) → classifier (24) → breakdown-senses (23) → breakdown-elaboration (17 notes accepted, 6 null) → superposition-groups (0 prompts, applied).

**Convergence:** planner re-run over the batch → 0 prompts across 0 scripts.
**Promote:** 24/24 promoted, 0 not ready.

## §5 verification
- Batch completeness (POS, longDefinition, exampleSentences, frequencyScore, classifier, difficulty, breakdown): 0 rows missing.
- Validator-reviewed fields touched since the run started: 0 rows.
- Discoverable rows without a level: 0.
- Orphaned breakdown senses (corpus-wide): 0 at start → 0 at end.

## Flags for review
- **A1.5 readings:** 人寿保险 stored pinyin has the typo `rén shoù` (should be `shòu`); 阿荣旗 has a toneless `a` (Ā).
- **Cluster review notes:** 伏, 假充, 充分, 充实, 充血, 包囊, 阿荣旗.
- **Breakdown-senses:** the 交响乐团 乐 slot has no "music" (yuè) candidate, so the label "happy / cheerful" was used. 伏尔加河 and 伏特加 are transliterations, and no transliteration sense exists for 伏/加/尔/特. 高梁川 is a Japanese place name, so literal senses were used. 险 = "danger" stands in for "insurance".
- **Example sentences:** 有了 has no fitting sense candidate, so its sense was omitted. The segmenter split 得很 (×2), 在内, 个人 and 中的.
