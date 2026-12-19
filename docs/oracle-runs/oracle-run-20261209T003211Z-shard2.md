# Oracle run 20261209T003211Z — shard 2/4, NEW worker, zh only

## Session budget
| Window | weekly_all before → after | five_hour | Rounds |
|---|---|---|---|
| 2026-12-09 00:32Z → ~01:45Z | 53% → 53% | not reported | 1 |

**Ending guardrail:** §6c convergence. The planner re-run over this batch's word list (`--shard=2/4`) printed **0 prompts across 0 scripts**. This was a one-round invocation.

## Backup
`server/backups/det-20261209T003217Z-20261209T003211Z-shard-2-4.sql.gz`. Another shard's later backup may prune it (the shared KEEP=1 rule).

## Words promoted (25/25, `promote-discoverable.js --apply`)
三伏#1190 L6 · 不欢而散#2586 L6 · 中提琴#3538 L6 · 交欢#5414 L6 · 交响#5486 L5 · 交响乐队#5490 L6 · 人寿年丰#5694 L6 · 仁寿#6018 L6 · 万荣乡#93926 L6 · 虚荣#95918 L5 · 丰功#101698 L6 · 丰度#101714 L6 · 丰满#101722 L5 · 丰产#101730 L6 · 丰美#101738 L6 · 丰衣足食#101742 L5 · 丰都县#101746 L6 · 丰顺县#101750 L6 · 资优班#102606 L6 · 赤手空拳#103154 L6 · 长荣#112006 L6 · 露宿#116306 L6 · 高梁市#120650 L6 · 斗拳#121014 L6 · 黑虎拳#123118 L6

- Rejected by the promoter: none.
- Corpus zh discoverable: **45,770** after this round (45,671 at the end of the previous shard-2 round). The count is a moving subset, and the other shards promote in parallel.
- 交欢 (it also means "to have sex") is ordinary vocabulary, not explicit content. It was kept, and every authored field is neutral. Its example sentences use the "on good terms" sense.

## Per script
- **frequency-score:**

  | Score | Words |
  |---|---|
  | 3 | 三伏, 不欢而散, 中提琴, 交响乐队, 虚荣, 丰满, 丰衣足食, 赤手空拳, 露宿 |
  | 1 | 万荣乡, 高梁市 |
  | 2 | the rest |
- **clusters:** 交欢 has two clusters: "to be on good terms" and "to have sex". Each other word has one. An earlier tiebreak answer for 交欢 was wrong and was corrected before apply.
- **long definitions:** 25 updated.
  - The 丰功 draft cited 丰功伟绩, an idiom that contains the headword, so it was replaced.
  - The validator rejected 4 drafts, and the retry won the adjudication each time.
- **example-sentences:** 25 updated.
  - The reviewer rejected 6 sentences:
    - 交响 ×2
    - 丰功
    - 丰产
    - 丰美
    - 高梁市

    Their rewrites all passed. Five regenerated sentences took extra seg/tag links, and one more 交响 sentence (贝多芬的交响作品) went through a further link.
  - Seg-audit flagged these splits:
    - 个人, in 两个人
    - 里拉, in 乐队里拉
    - 得了, in 获得了 (×2)
    - 真是, in 真是人寿年丰
    - 得出, in 听得出
    - 古城, in 古城堡
- **classifier:** 4 words got a classifier: 中提琴 把 · 交响乐队 支/个 · 资优班 个 · 黑虎拳 套. 21 got `[]`.
- **breakdown-senses:** 25 updated. Review notes:
  - 交响乐队 乐 is read yuè ("music"), but the only candidates are "happy / cheerful" and "to laugh". The closest was picked and a reviewNote was added. **This is a gap in 乐's clusters: it has no music sense.**
  - 资优班 资 means aptitude, and there is no candidate for that sense.
  - 中提琴 提 comes from the lexicalized word 提琴.
  - 仁寿, 万荣乡, 丰都县, 丰顺县, 长荣 and 高梁市 are place or company names, so literal senses were picked.
- **breakdown-elaboration:** 7 notes shipped:
  - 中提琴
  - 交响
  - 虚荣
  - 资优班 (its sense-correction wording was rejected and then repaired)
  - 赤手空拳
  - 长荣
  - 不欢而散 and 人寿年丰 were rejected for `restates_definition` and repaired to no note.

  The other 18 words got no note (NULL).
- **superposition-groups:** 0 prompts. All 49 characters were already current. Apply was run.

## Guardrail evidence
| Check | Result |
|---|---|
| Batch discoverable after promote | 25/25 |
| Discoverable rows with no level (`difficulty IS NULL`) | 0 |
| Validator approve/flag rows on batch entries | 0, so there was nothing to overwrite |
| Cross-row drift (planner re-run) | none reported |

## For review
- Malformed "où" pinyin: 人寿年丰 and 仁寿 (`shoù`), and 斗拳 (`doù`). This is the recurring malformation.
- The segmenter splits 四川, 成都 and 梅州 into single characters in example sentences. In one sentence, 成 was tagged "Chengdu (abbr.)" and 都 was tagged "capital city". The seg-audit can't flag a single-character split.
- 乐 has no "music" (yuè) cluster, which affects every 乐-as-music compound's breakdown-senses.
- 那是 is stored as a single segment in 那是一片水草丰美的土地.
