# Oracle run 20261206T011712Z (shard 1/4, zh --new)

| Item | Value |
|---|---|
| Scope | zh `--new`, shard 1/4 (id % 4 = 1) |
| Batch (25) | 拍打, 拍案而起, 拍立得, 拍电, 拍马者, 推杆, 政府军, 文创产业, 春武里府, 有嘴没舌, 杆子, 森巴舞, 森林脑炎, 森美兰, 枪杆, 乐府, 归零, 比杆赛, 洞府, 清政府, 激光, 激动, 激将法, 激波, 激进主义 |
| Backup | `server/backups/det-20261206T011712Z-shard14-new.sql.gz` (taken at round start; since pruned by shard 3's `det-20261206T014721Z-…-shard3-new.sql.gz`, because KEEP=1 is shared) |
| Convergence | planner re-run over the batch: **0 prompts across 0 scripts** |
| Promotion | 25/25 promoted; 0 not ready |
| Content-policy drops | none |
| Usage at end | weekly_all 71.1% (resets 2026-12-07T01:00Z); five_hour not reported |

## Steps run
numbered-pinyin, dictionary-breakdown, process-definitions, parts-of-speech, word-forms, HSK, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences (25/25, with the segmentation audit and sense tagger), breakdown-senses (25), breakdown-elaboration (25), superposition-groups (0 prompts; applied to stamp), classifier (unblocked on the planner re-run: 14 words got one, 11 got none).

## §5 verification
- Validations overwritten: **0**
- discoverable_without_level: **0**
- Orphaned breakdown senses (corpus-wide): **1 → 1** (no rise)
- Null required fields in the batch: **0**
- Corpus: 40145 / 114701 zh rows discoverable (a moving subset)
- Planner drift (corpus-wide, unchanged during the round): sentenceSenseOrphan 186, breakdownSenseOrphan 1. These need reconcile passes, which are outside the NEW role.

## Breakdown elaboration
- Drafts: 3 sound notes (春武里府, 森巴舞, 森美兰), 6 image notes (拍案而起, 拍立得, 有嘴没舌, 比杆赛, 洞府, 激光), 3 origin notes (拍马者, 乐府, 激将法), 13 no-note.
- The validator accepted 11 of 12. It rejected 拍马者's origin note (the herder's horse-praising story) as folk_etymology. The repair is an image note built on the slang "pat the horse's rump", and the validator accepted it.

## Items for human review
- **Missing reading clusters (the data defect behind several best guesses):**
  - 乐 has only lè senses. The yuè "music" reading is missing, so 乐府's breakdown is tagged "happy / cheerful". The elaboration note uses "music bureau" correctly.
  - 创 is glossed "(bound form) a wound" (chuāng1) in 文创产业. It should be chuàng4 "to create". The same defect showed up last round in 创造主, 创造论 and 原创性.
  - 拍 has no "to send (a telegram)" sense, so 拍电's 拍 is tagged "to pat / clap".
  - 杆 shows a bare "classifier for long objects such as guns" gloss with no sense tag in 推杆, 杆子, 枪杆 and 比杆赛. 杆子 merges the gān and gǎn readings.
- **Transliteration characters with no phonetic sense:** 春武里府 (春, 里), 森巴舞 (巴 tagged "bar, unit of pressure"), 森美兰 (美, 兰). All carry reviewNotes.
- **Cluster review:** 有嘴没舌 (mò reading), 洞府 (cluster order). Multi-cluster words: 拍打, 推杆, 杆子, 归零, 洞府. 激动 is a single cluster tagged both adjective and verb.
- **Long definitions trimmed for length:** 文创产业 (222 characters), 乐府 (201 characters).
- **Example sentences:** the reviewer rejected all three original 拍电 sentences, because 拍电 was swallowed into 拍电报. All three replacements were accepted. 3 sentences were flagged in total.
- **Segmentation audit splits:** 得很, 他用, 一一 (in 一九一一), 不服, 更是, 的话 ×2, 一个人 (re-segmented to 每/一/个人; 个人 is tagged "individual / personal", which is imperfect), 得了, 有了.
- **Classifier judgement calls:** 拍马者 → 个. 森巴舞 → 支/段.
