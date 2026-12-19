# Oracle run — shard 3/4 (zh, --new), 2026-12-08

**Batch (25, all promoted):** 序号, 后起之秀, 心秀, 心血来潮, 思潮, 性高潮, 应用程序, 政治气候, 时序, 有次序, 期期艾艾, 次序, 武器禁运, 海禁, 深度学习, 减压程序, 测序, 潮人, 潮州市, 潮虫, 潮间带, 无钢圈, 熟习, 症候群, 白钢

**Backup:** `server/backups/det-20261208T034710Z-shard3-4.sql.gz`

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (25), longdef-citations (nothing to translate), example-sentences (25), classifier (6 with, 19 without), breakdown-senses (23), breakdown-elaboration (11 notes, 14 null; validator accepted 11/11), superposition-groups (0 prompts, applied/stamped 25).

**Convergence:** planner over the batch (`--shard=3/4`) → 0 prompts across 0 scripts. Promote: 25/25, 0 not ready (all difficulty 6).

**Verification (§5):** validations touched 0; discoverable rows without a 1–6 difficulty 0; corpus-wide orphaned breakdown senses 0 (no rise); batch incomplete 0. Corpus discoverable = 43,754 (moving subset). Usage at end: weekly_all 29.6% (resets 2026-12-14T01:00Z); no five_hour window open.

**Content:** no slur/explicit-sexual drops. 性高潮 kept as a clinical term (clinical long definition and sentences).

## Review lines
- ⚠ CLUSTER REVIEW 心秀: adjectival gloss kept with the noun sense
- ⚠ CLUSTER REVIEW 思潮: "surging thoughts" sense absent from the source definitions
- ⚠ CLUSTER REVIEW 时序: literary "sequence of the seasons" sense absent
- ⚠ CLUSTER REVIEW 熟习: verb and adjective uses kept as one idea
- ⚠ BREAKDOWN SENSE REVIEW 症候群: 候 = "condition / symptom"; no candidate cluster, mapped to "season / climate" (候 needs a symptom/time cluster — same gap as 时候 in earlier rounds)
- ⚠ BREAKDOWN SENSE REVIEW 期期艾艾: 期 is a stutter placeholder, no matching sense
- ⚠ BREAKDOWN SENSE REVIEW 应用程序: 应 mapped to "to deal with / comply"
- ⚠ BREAKDOWN SENSE REVIEW 减压程序: 压 mapped to "to press down"

## Notes
- Long-def reviewer rejected the first drafts of 性高潮, 应用程序, 潮人 (register commentary) and 潮州市 (dialect mention); adjudicator picked the retry for all four.
- Example-sentence reviewer flagged 熟习 #1; replaced and accepted.
- Seg-audit glues stored: 得很 ×2, 成了, 才能.
- Classifiers: 后起之秀 位; 思潮 股; 应用程序 款/个; 潮人 个/位; 潮虫 只; 潮间带 片.
- Breakdown elaborations: image notes for 后起之秀, 心秀, 心血来潮, 思潮, 性高潮, 海禁, 测序, 潮人, 潮虫, 白钢; origin note for 期期艾艾 (the stutterers Zhou Chang and Deng Ai).
- Frequency scores: 应用程序 4; 序号, 后起之秀, 心血来潮, 性高潮, 有次序, 次序, 深度学习, 潮人, 潮州市, 无钢圈, 症候群 3; 心秀, 海禁, 期期艾艾 1; rest 2.
- No SENSE SPLIT / SENSE RENAMED lines.
