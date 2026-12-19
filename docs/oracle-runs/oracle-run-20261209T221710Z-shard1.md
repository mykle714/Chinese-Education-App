# Oracle run 20261209T221710Z — shard 1/4, zh, NEW

- **Scope:** zh `--new --shard=1/4` (the --discoverable scope is owned by another worker)
- **Backup:** `server/backups/det-20261209T221710Z-shard1-4-new.sql.gz`
- **Batch (23):** 完形, 完形测验, 完整, 完爆, 完蛋, 敬意, 敬业, 敬老, 敬而远之, 敬词, 敬酒, 归附, 清闲, 白附片, 空闲, 管闲事, 说闲话, 起敬, 避世, 避实就虚, 避恶, 避税天堂, 避险
  - 监禁 and 霍霍 were excluded because they are known breakdown-senses all-unclustered stalls.
- **Usage at the end:** weekly_all 78% (cap 85%)

## Steps run (each was exported, answered and applied)
numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (23), classifier, breakdown-senses (22; 敬酒 had no prompt), breakdown-elaboration (13 notes, 10 NULL), superposition-groups (0 prompts; apply was run so the rows were stamped).

- **Classifiers:** 完形测验 → 次; 敬词 and 避税天堂 → 个. The other 20 got none.
- **Convergence:** the final planner run over the batch printed "0 prompt(s) total across 0 script(s)".

## Promotion
`promote-discoverable.js --apply`: Considered 23, Promoted 23, Not ready 0.

## §5 verification
- Batch: 23 rows discoverable, 0 enrichment columns NULL.
- 0 validations rows on the batch, so no validator-protected field was touched.
- `discoverable_without_level` = 0.
- Corpus-wide rows with an orphaned sense = 0.

## Review flags
- **Answer-format slip:** the long-def adjudicator was answered `{"accept":true}` instead of `{winner}`. The retry versions were stored for 完形, 完爆 and 归附, and they had already passed the reviewer. Worth a spot-check.
- **Wrong source definition, 完形测验:** it means "cloze test", but the source definition says "Gestalt test". The definition needs a correction.
- **Short glosses to review:** 完蛋 (32025), 敬业 (50573), 敬老 (50581), 白附片 (76105), 避实就虚 (108285), 完爆 (32013), 敬而远之 (50585).
- **Cluster review:**
  - 完形 is a technical term.
  - 完爆 is slang.
  - 完蛋 has a duplicate (coll.) gloss.
  - 归附 is literary.
  - 白附片 is a TCM term.
  - 说闲话: the gossip and chat senses could be merged.
- **Example-sentence reviewer:** rejected 起敬 #1 and 避恶 #2; both were rewritten and accepted.
- **Segments flagged by the seg-audit:** 国都, 真的 (inside 认真的), 组织学, 好多 (inside 最好多用), 人选 (inside 诗人选择), 有钱 (inside 没有钱).
- **Breakdown-elaboration:** the validator rejected the 完蛋 "bad egg" note as folk etymology, and the repair set it to NULL.
- **Breakdown-sense approximations:** 爆, 蛋, 意, 而, 附 (in 白附片), 虚/实, 堂.
- **Content drops:** none.
