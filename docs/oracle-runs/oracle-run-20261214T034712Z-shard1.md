# Oracle run — 2026-12-14T03:47:12Z (cron shard 1/2, role NEW, zh only)

**Ending:** §6c case 1 (convergence). This was a single unattended round. The final planner run over the batch's own word list printed only the known permanent residue: `3 prompt(s) total across 1 script(s)`, from `backfill-breakdown-senses` on 扣扣, 融融 and 霍霍. In each of these reduplicated words the component character (扣 / 融 / 霍) has no `definitionClusters`, so the script skips them every time. An export over those 3 rows captured 0 prompts (Processed 3, Skipped 3). This is the all-unclustered stall: it cannot be finished by authoring, so it was not looped on.

## Session budget
| Window | Before | After | Rounds |
|---|---|---|---|
| Ultra plan | — | five_hour n/a (null), seven_day 4% (3.1 precise) | 1 |

Utilization is low, which is expected on Ultra (see skill §6b). Every answer came from `oracle-answers.shard-1-2.jsonl`.

## Backup
`server/backups/det-20261214T034712Z-20261214T034712Z-shard1-new.sql.gz`
Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U <user> <db>` (see `backup-det.sh`).

## Words promoted (22, all zh)
| Word | id | Difficulty |
|---|---|---|
| 腐败 fǔ bài | 89927 | 5 |
| 腐生兰 | 89933 | 6 |
| 腐肉 | 89935 | 6 |
| 腐旧 | 89937 | 6 |
| 脚链 | 90173 | 5 |
| 临泽县 | 90709 | 6 |
| 自我 zì wǒ | 90899 | 5 |
| 自我意识 | 90905 | 6 |
| 自拔 | 90923 | 6 |
| 色泽 | 92027 | 6 |
| 色魔 | 92057 | 6 |
| 花脸鸭 | 92423 | 6 |
| 万齐融 | 93999 | 6 |
| 着劲 | 94185 | 6 |
| 融入 | 96515 | 5 |
| 融化 | 96517 | 5 |
| 融合为一 | 96521 | 6 |
| 融会 | 96525 | 6 |
| 融然 | 96533 | 6 |
| 融资 | 96537 | 6 |
| 融雪 | 96539 | 6 |
| 解梦 | 99175 | 6 |

Not promoted: 扣扣 (44655), 融融 (96535) and 霍霍 (116221). Each is blocked by `not ready: backfill-breakdown-senses` because its component character has no clusters. They clear once 扣, 融 and 霍 are clustered.

Corpus: 48,522 of 114,701 zh rows are discoverable.

## Per script
All steps went through export → author → apply:
- dictionary-breakdown
- process-definitions-array
- parts-of-speech
- word-forms
- hsk-level
- frequency-score
- cluster-definitions: 25 rows, 2 flagged
- long-definitions: 25 rows
- longdef-citations
- example-sentences: the final link was Updated 2 / Repaired 2
- classifier: 23 rows, 10 with a classifier
- breakdown-senses: 21 updated, 3 skipped (the stall above)
- breakdown-elaboration
- superposition-groups: 0 prompts; all 37 characters were already current, and the apply stamped 23 of 23 rows

Rejections and retries:
- **long-def**: chengyu citations that contained the headword were removed. The reviewer rejected 万齐融's draft, and the retry was accepted.
- **example-sentences**: the reviewer rejected the 着劲 and 融然 sentences; both were replaced.
- **pda**: the short glosses are 自拔 "to extricate oneself" and 着劲 "to exert oneself". 着劲 printed a SHORT GLOSS REVIEW line.
- **breakdown-elaboration**: 9 words were written as "no note" (NULL): 腐肉, 脚链, 临泽县, 自我意识, 色泽, 万齐融, 融化, 融雪, 解梦. The validator accepted 12 notes and rejected 2, which were then repaired:
  - 自拔 [invented_imagery]: a mud simile was removed. Final note: “Self pull out”: pulling yourself free of a bad situation by your own effort.
  - 融资 [wrong_literal_translation, sense_correction]: final note “Circulate funds”: money is made to flow to whoever needs it.
  - Both repairs print `⚠ BREAKDOWN ELABORATION REVIEW` lines.

## Cluster / sense review flags (verbatim)
- `⚠ CLUSTER REVIEW 腐败 (id=89927): 'to corrupt' placed with the corruption (moral) sense rather than physical rot.`
- `⚠ CLUSTER REVIEW 自我 (id=90899): 'self-' (reflexive prefix use, 自我介绍) vs psychological 'ego' split; could arguably merge.`
- BREAKDOWN SENSE REVIEW lines: 临泽县 (place name), 自我意识 (意), 万齐融 (personal name), 着劲 (着 = "to apply / to use"), 融会 (会).

## Guardrails (§5)
- Validations-overwrite query since the run start returned 0 rows.
- `discoverable_without_level` = 0.
- Orphaned breakdown senses (corpus-wide) = 0.

## Content sample
- **腐败 long def (noun):** "Dishonest use of power for private gain, like officials taking bribes or misusing public money. It is a constant topic in news and politics."
  - Example sentence: "The government decided to crack down hard on corruption."
- **自我 (noun, ego):** "In psychology, the part of the mind that deals with reality and balances inner drives against the rules of society, as in Freud's model."
- **融化 clusters:**
  - [4] to melt: to melt / to thaw / to dissolve
  - [2] to blend / fuse: to blend into / to fuse / to combine
- **解梦:** "To explain what a dream means or what it predicts about the future. There is a long tradition of dream reading in China, linked to a famous old dream guide named after the Duke of Zhou."
  - Example sentence: "Grandma loves interpreting dreams for others."

## Uncertain / for a human
- **腐肉 pronunciation:** the stored reading is "fǔ roù". The vowel mark is on the wrong letter; it should be ròu. This was not changed in this round.
- **色魔:** authored with clinical, neutral treatment ("sex fiend / sexual predator"). Not dropped under §3c.
- **Segmentation:**
  - Gap: 甘肃 is segmented as 甘 + 肃.
  - Seg-audit splits: 岁时, 家的/成了, 才能 ×2, 得很.
  - 6 segment-exception tokens were recorded.
- **Oracle mode:** the same session authored and reviewed every answer. Treat the validator-accepted output with that in mind.

## Content-policy drops
None.
