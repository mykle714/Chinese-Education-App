# Oracle run 2026-12-07T05:32:51Z — shard 2/4 (zh, NEW worker)

- **Scope:** `oracle-plan.js --new --shard=2/4`, zh only. The `--discoverable` scope was skipped because another worker owns it.
- **Backup:** `server/backups/det-20261207T053251Z-shard2-new.sql.gz`. It was taken successfully and then **pruned** by a later shard's backup (the shared KEEP=1 rotation). The newest dump on disk is now `det-20261207T060209Z-shard04-refresh.sql.gz`.
- **Batch (25):** 磁片, 磁县, 磁通门, 磁铁, 磁体, 祖父母, 票据, 罗姆酒, 老父, 舌尖前音, 花掉, 莱姆病, 兰姆达, 蛇夫座, 蛇形, 蛇皮, 蛇精病, 蛇绿混杂, 血透, 行为准则, 规则化, 透信, 透平, 透水性, 透视
- **Usage:** weekly_all was 5% at the end of the round, against an 85% cap. The five-hour window reading was null.

## Steps run (planner order)
Full manifest:
- numbered-pinyin. The A1.5 check fixed the malformed reading toù to tòu.
- breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- HSK level
- frequency-score
- cluster-definitions. 票据, 老父 and 透视 came out multi-cluster.
- long-definitions
- longdef-citations
- example-sentences
- classifier
- breakdown-senses
- breakdown-elaboration
- superposition-groups. It exported 0 prompts; apply then stamped 25 of 25.

## Convergence and promotion
- The planner re-run over the batch returned **0 prompts across 0 scripts**.
- `promote-discoverable.js --apply`: **25 promoted**, 0 not ready. Difficulty ranged from 5 to 6.

## §5 verification
- All 25 rows are discoverable.
- Validator-protected fields touched: **0**.
- Discoverable rows without a level: **0**.
- Corpus-wide orphaned breakdown senses: **0** (flat).
- Classifier: 15 of 25 got one. Elaborations: 11 notes and 14 null.

## Flags for human review
- **磁县 breakdown sense:** I first tagged 磁 as "porcelain", reasoning from the Cizhou kilns. That is likely folk etymology, because the old Cizhou is said to be named for the magnetite of nearby 磁山. I re-tagged it "magnetic; magnetism" with `--force --words=磁县`. The elaboration was left as no note (null), because I could not verify the place-name history.
- **BREAKDOWN SENSE REVIEW** (the nearest available label was used):
  - 据 in 票据 ("according to"; the real sense is evidence or document)
  - 票 in 票据 (banknote)
  - 准 in 行为准则 (accurate; the real sense is standard)
  - 门 in 磁通门 (valve / switch)
  - 夫 in 蛇夫座 (man / laborer; the real sense is bearer)
  - These characters were tagged for transliterations: 罗, 兰, 达, 平.
- **Example sentences:**
  - 花掉 sentence 3 was ungrammatical ("…都花掉在打游戏上了"). It was rewritten as "一个月的零花钱，他两天就【花掉】了。"
  - Seg-audit splits: 里加, 得了, 得很, 表里, 地上.
  - In 规则化's sentence, 没有 was tagged with the sense "to not have". It works as an adverb there; this is a minor imperfection.
- **Long definitions:** 蛇绿混杂 needed the verbatim label "ophiolite mélange". 票据 went through the compressor.

No slurs or explicit content were found, and nothing was added to the exclusion list.
