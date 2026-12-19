# Oracle run — 2026-12-14, shard 1/2 (role NEW, zh only)

## How the round ended
The round ended at the convergence gate (§6c, case 1). The planner was re-run over the batch's own word list with `--shard=1/2 --words=<batch>` and printed:

```
     3  backfill-breakdown-senses  (v1, multiChar)
        --words=扣扣,融融,霍霍
  3 prompt(s) total across 1 script(s).
```

The only remaining work is the known breakdown-senses stall for words whose component characters have no clusters (扣扣/融融/霍霍). That script skips these three on every pass and never stamps them, so I did not loop on it.

## Session budget
| Window | Start | End | weekly_all before → after | Rounds | Park |
|---|---|---|---|---|---|
| 1 | 2026-12-14T12:47Z | 2026-12-14T13:27Z | 8% → 9% (8.2 precise) | 1 | none |

- The `five_hour` field came back null on this plan.
- The weekly cap resets 2026-12-21T01:00Z, and the round stayed far below the 85% gate.
- Utilization rose, so there is no flat-usage concern.

## Backup
`server/backups/det-20261214T124714Z-shard1-new.sql.gz` (61M)

Restore: `gunzip -c server/backups/det-20261214T124714Z-shard1-new.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Words promoted to discoverable (22)
| id | word | pinyin | level |
|---|---|---|---|
| 38515 | 延 | yán | 5 |
| 38521 | 延寿县 | yán shoù xiàn ⚠ | 6 |
| 38523 | 延安市 | yán ān shì | 6 |
| 38525 | 延展 | yán zhǎn | 6 |
| 38527 | 延川 | yán chuān | 6 |
| 38531 | 延平乡 | yán píng xiāng | 6 |
| 38533 | 延年益寿 | yán nián yì shoù ⚠ | 6 |
| 38535 | 延性 | yán xìng | 6 |
| 38543 | 延期 | yán qī | 5 |
| 38547 | 延烧 | yán shāo | 6 |
| 38549 | 延发 | yán fā | 6 |
| 38553 | 延续 | yán xù | 5 |
| 38555 | 延见 | yán jiàn | 6 |
| 38561 | 延边大学 | yán biān dà xué | 6 |
| 38567 | 延长县 | yán cháng xiàn | 6 |
| 39189 | 弹夹 | dàn jiā | 6 |
| 39591 | 往迹 | wǎng jì | 6 |
| 39769 | 后续 | hoù xù ⚠ | 5 |
| 39867 | 径庭 | jìng tíng | 6 |
| 39873 | 径迹 | jìng jì | 6 |
| 42145 | 恶迹 | è jì | 6 |
| 44107 | 手续费 | shǒu xù fèi | 5 |

**Not promoted:** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). The promoter reported each as `✗ not ready: backfill-breakdown-senses`, which is the known all-unclustered stall.

**Corpus after the round:** 48,744 discoverable out of 114,701 zh rows.

## Per script
The prompts were authored in the order the manifest lists the steps:
1. dictionary-breakdown
2. process-definitions-array
3. parts-of-speech
4. backfill-icons
5. word-forms
6. hsk-level
7. frequency-score
8. cluster-definitions
9. long-definitions
10. longdef-citations
11. example-sentences
12. classifier
13. breakdown-senses
14. breakdown-elaboration
15. superposition-groups

Notes on individual steps:
- **long-definitions:** I answered the 径庭 adjudicator as `{"winner":…}`. The 延安市 definition went over the length limit and I shortened it.
- **example-sentences:** this step needed several links before it converged.
  - The 延 generator kept writing sentences around compounds (延长/延期) instead of the bare character, so I rewrote them.
  - I declined the 径迹 coverage prompts with `{}`.
  - Seg-audit flags I gave: ["个人"], ["百年"], ["地上"] for both 工地上 and 雪地上, ["就要"] and ["截止日"]. Every other audit answer was `[]`.
- **classifier:** 22 rows updated, 0 errors. Four rows got a classifier: 延边大学 所, 弹夹 个, 径迹 条, 手续费 笔.
- **breakdown-senses:** 21 rows updated, 3 skipped (the stall trio), 0 failed.
- **breakdown-elaboration:**
  - Eleven words got a null note: 延寿县, 延安市, 延展, 延平乡, 延性, 延期, 延续, 延边大学, 延长县, 弹夹, 后续.
  - Ten words got drafts, and the strict reviewer saw all ten.
  - It accepted nine. It rejected 手续费 (`wrong_literal_translation`: the translation merged 手续 and skipped 续). I repaired that one to `{"kind": null}`.
  - My own length checks failed twice before apply. The first time I had used the 100-character cap for 3+-character words, whose cap is 150. The second time the 径庭 note was 103 characters, so I trimmed it.
- **superposition-groups:** the export produced 0 prompts because all 31 characters were already current. I ran apply anyway so it would stamp, and it reported 21 of 21 rows complete.

## Cluster review flags (verbatim)
- 融融 (id=96535): 'happy' kept with harmony: 融融 describes a happy, harmonious atmosphere (其乐融融), not happiness in general
- 延见 (id=38555): Literary word; 'to introduce' sense is obscure and may be a source error.
- 延期 (id=38543): 'to extend' (e.g. extend a visa/deadline) could arguably merge with 'to postpone'.
- 延烧 (id=38547): Literal fire-spreading vs figurative spread split; 'to spread' could belong to either.
- 径迹 (id=39873): 'means', 'directly', 'diameter' look like glosses of the single character 径 leaked into 径迹; they are not senses of 径迹 and likely a source error.
- 径迹 (id=39873): tied senses: way/means, directly, diameter look like 径 glosses leaked into 径迹 from the source; consider removing

The breakdown-senses step printed BREAKDOWN SENSE REVIEW notes for 延寿县, 延安市, 延川, 延平乡, 延期, 延发, 延见, 延边大学, 延长县, 径庭 and 手续费.

## Guardrail evidence
| Check | Result |
|---|---|
| `discoverable_without_level` | 0 |
| Approved or flagged validations whose row's example sentences were rewritten after the run start (2026-12-14T12:47:14Z) | 0 |
| Orphaned breakdown-sense count (cross-row drift) | 0 at the end; no rise |

## Sample content
**Long definitions**
- 延续: "Keeping something going without a break, so that a tradition, a situation, or a family line carries on into the future."
- 径庭: "Describes two things, often views or results, that are very far apart with no common ground between them."
- 后续 (three senses):
  - noun: "What comes next after an event, such as later news, a sequel, or further steps still to be taken."
  - adjective: "Describes something that comes after and builds on what came before…"
  - verb, dialect: "Said of a man who takes a new wife after his first wife has died."

**Example sentences**
- 延期: 因为台风，航班延期到明天了。 "Because of the typhoon, the flight has been postponed until tomorrow."
- 弹夹: 士兵很快换上了一个新弹夹。 "The soldier quickly put in a new magazine."

**Breakdown notes**
- 径庭 (origin): “Path, courtyard”: from Zhuangzi; a footpath and a courtyard lie far apart, so: utterly different.
- 延烧 (image): “Extend burn”: a fire creeping onward, then any crisis that keeps spreading.
- 恶迹 (image): “Evil footprints”: the trail of bad deeds someone leaves behind.

## Things a human should double-check
- **Pinyin tone marks on the wrong vowel:** 延寿县 and 延年益寿 show "shoù", and 后续 shows "hoù". These are source pronunciations; the correct forms are shòu and hòu. This is probably a corpus-wide defect in the source for the -ou finals, and it is worth a repair pass.
- **径迹 definitions:** they contain glosses of the single character 径 (means / directly / diameter). These are now on a promoted row and should be cleaned up.
- **延见:** the "to introduce" sense is dubious, and its example sentence relies on that sense.
- **后续:** this word now carries the dialect sense "remarry" alongside "sequel". Please confirm it should stay.
- **Segmenter gaps:** 哈尔滨, 西安, 延安, 工地上, 雪地上, 截止日期 and 换汇 are not handled as single segments.
- **Self-review:** in oracle mode I both drafted the answers and reviewed them, and that is inherent to how the mode works.

## Content-policy drops
None this round.
