# Oracle run 2026-12-14T06:47:10Z: shard 1/2, NEW role, zh only

## Session budget
| Window | weekly_all before → after | Rounds | Park |
|---|---|---|---|
| 06:47Z → 07:22Z | 5% → 6% | 1 | none |

The round ended at the §6c convergence gate. The final planner run over this batch returned
`3 prompt(s) total across 1 script(s)`. All 3 prompts are the known breakdown-senses
all-unclustered stall: 扣扣, 霍霍 and 融融 can never be stamped, so the stall is not looped on.

## Backup
`server/backups/det-20261214T064710Z-shard1-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB`

## Words promoted (22)
| Word | id | Level |
|---|---|---|
| 青头潜鸭 | 116613 | 6 |
| 鞋拔 | 117041 | 5 |
| 食腐动物 | 118653 | 6 |
| 马格德堡 | 119529 | 6 |
| 惊梦 | 120121 | 6 |
| 高朗 | 120635 | 6 |
| 魔像 | 121213 | 6 |
| 魔宫 | 121217 | 6 |
| 魔怪 | 121223 | 6 |
| 魔方 | 121227 | 4 |
| 魔棒 | 121229 | 5 |
| 魔法师 | 121231 | 4 |
| 魔王 | 121235 | 5 |
| 魔术师 | 121241 | 4 |
| 魔术棒 | 121243 | 5 |
| 魔都 | 121245 | 6 |
| 魔鬼 | 121249 | 4 |
| 鸭 | 121869 | 3 |
| 鸭子 | 121873 | 2 |
| 鸭绿江 | 121877 | 6 |
| 鸭蛋青 | 121879 | 6 |
| 黄梅戏 | 122645 | 6 |

**Not promoted:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). The blocker for all three is
`backfill-breakdown-senses` (the all-unclustered stall).

**Corpus after the round:** 48,613 of 114,701 zh rows are discoverable.

## Per script
- **Done without incident:** dictionary-breakdown, process-definitions-array,
  parts-of-speech, backfill-icons, word-forms, hsk-level, frequency-score,
  cluster-definitions, long-definitions and longdef-citations.
- **long-definitions:** the 魔都 answer was over the cap. I shortened it and it applied.
- **⚠ Answerer error at the long-definitions adjudicator:** I answered with `{"accept":true}`
  instead of `{winner}`. Apply still reported Updated 22, Errors 0, and a DB check confirmed
  the stored text. The adjudicator may be too lenient about its answer shape; worth checking.
- **example-sentences:** ran through several links (audit, seg-audit, tagger) and converged
  with both drift probes at 0.
- **classifier:** 20 prompts, Updated 20. Examples: 魔方 个; 黄梅戏 出/场; 鸭 只; no
  classifier for 马格德堡, 魔都, 鸭绿江 and 鸭蛋青.
- **breakdown-senses:** 20 prompts, Updated 20, Skipped 3 (the stall).
- **breakdown-elaboration:** 21 writer prompts, 12 reviewer prompts and 2 retries.
  - 食腐动物's note was rejected (restates the definition) and retried as null.
  - 魔方's note was rejected (invented imagery), retried as a note about the Hungarian
    "magic cube" name, and accepted on the second review.
  - Nine words got a null note: 高朗, 魔怪, 魔棒, 魔法师, 魔王, 魔术师, 魔术棒, 魔鬼 and 鸭子.
- **superposition-groups:** export produced 0 prompts. Apply ran anyway and reported
  21 of 21 rows complete.

## Review flags (verbatim)
- `⚠ CLUSTER REVIEW 高朗 (id=120635): 高朗 'loud and clear' (voice) vs 'bright and clear' (sky/disposition) split; could arguably merge.`
- `⚠ CLUSTER REVIEW 鸭 (id=121869): Slang sense kept as a separate low-register cluster.`
- `⚠ CLUSTER REVIEW 鸭子 (id=121873): Slang sense kept as a separate low-register cluster.`
- `⚠ BREAKDOWN SENSE REVIEW 马格德堡: 马/格/德: phonetic transliteration of Magdeburg; no candidate carries meaning here`
- `⚠ BREAKDOWN SENSE REVIEW 高朗: 高: word covers both a ringing voice and a high clear sky`

## Content policy
No words were dropped. The "male prostitute" slang sense of 鸭/鸭子 is journalistic and
non-explicit. It was kept as a labelled low-register cluster, as §3c allows.

## Guardrails
- Validations-overwrite query: 0 rows.
- discoverable_without_level: 0.
- Orphaned breakdown senses: 0 (no rise).
- Every promoted row has partsOfSpeech, longDefinition, exampleSentences and
  frequencyScore. 鸭 has no breakdown, which is expected for a single character.

## Sample content (breakdown notes)
- 鸭绿江: "“Duck green river”: old Chinese histories say its water was green like a mallard's head."
- 魔都: "“Magic capital”: a 1920s Japanese novel named Shanghai so for its glamour and vice."
- 黄梅戏: "“Yellow plum show”: named after Huangmei County, where its tea-picking songs began."
- 鸭蛋青: "“Duck egg green”: the pale blue-green of a duck's eggshell."
- 马格德堡: "Chosen for sound, to spell out “Magdeburg”; 堡 renders the “-burg” ending."

## ⚠ Needs a human: quality problems that shipped
1. **惊梦 exampleSentences[0] is defective and live.** The sentence is
   "半夜一声雷响，把她从梦中惊梦而醒。" It is ungrammatical: 惊梦 is doubled up with 从梦中 and
   used as if it meant "be startled". On top of that, 一声 is tagged "the first tone"; the
   right sense is "a single sound".
   - Cause: I rejected sentences 0 and 2 in the audit, but sentence 0 was still kept and
     tagged. Either my audit answer did not take effect, or the regeneration fell back.
   - Fix: regenerate this sentence through the pipeline in a later round.
2. **魔像 segmentation:** the sentence was split as 传说 + 中的, and I tagged 中的 as a
   particle. The better split is 传说中 + 的.
3. **家养 re-segmentation:** in 奶奶家养了十几只鸭子, I flagged 家养. It was re-segmented as
   家 + 养, which is correct.

## Disclosure
In oracle mode the same model writes and reviews every answer.
