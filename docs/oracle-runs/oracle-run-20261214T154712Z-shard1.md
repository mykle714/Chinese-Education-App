# Oracle run 2026-12-14T15:47:12Z (shard 1/2, role NEW, zh only)

## Session budget
| Window | weekly_all before → after | five_hour | Rounds | Park |
|---|---|---|---|---|
| 2026-12-14 15:47Z → end | 9% → 10% (9.3 precise) | not reported (null) | 1 | none |

**How the round ended:** §6c case 1, convergence. The planner over the batch (`--shard=1/2 --words=<batch>`) prints only the accepted stall residue: `3 backfill-breakdown-senses --words=扣扣,融融,霍霍`. The 22 promoted words have no pending work.

**Usage:** weekly_all rose 9% → 10%, so usage is not flat. Every answer came through the oracle path (`oracle-prompts.shard-1-2.jsonl` / `oracle-answers.shard-1-2.jsonl`).

## Backup
`server/backups/det-20261214T154712Z-shard1-2-new.sql.gz`
Restore: `gunzip -c server/backups/det-20261214T154712Z-shard1-2-new.sql.gz | docker exec -i cow-postgres psql -U cow_user -d cow_db`

## Batch and promotion (§3b `--new`)
**Batch (25):** 扣扣, 霍霍, 融融, 有条纹, 杜秋娘歌, 板块构造, 核桃, 桃, 桃园, 桃园市, 桃心, 桃江县, 桃红, 桃色, 桃色案件, 桃花心木, 桃花水母, 桃花源, 桃金娘科, 条纹, 模块, 模块式, 横纹, 步摇, 民庭

**Promoted (22):** `Considered: 25 | Promoted: 22 | Already discoverable: 0 | Not ready: 3`

| Word | id | Level |
|---|---|---|
| 有条纹 | 54563 | 5 |
| 杜秋娘歌 | 55669 | 6 |
| 板块构造 | 56101 | 6 |
| 核桃 | 56943 | 5 |
| 桃 | 57165 | 4 |
| 桃园 | 57167 | 6 |
| 桃园市 | 57169 | 6 |
| 桃心 | 57177 | 5 |
| 桃江县 | 57181 | 6 |
| 桃红 | 57185 | 5 |
| 桃色 | 57187 | 6 |
| 桃色案件 | 57189 | 6 |
| 桃花心木 | 57191 | 6 |
| 桃花水母 | 57193 | 6 |
| 桃花源 | 57195 | 6 |
| 桃金娘科 | 57199 | 6 |
| 条纹 | 57469 | 5 |
| 模块 | 58731 | 5 |
| 模块式 | 58735 | 6 |
| 横纹 | 59161 | 6 |
| 步摇 | 60111 | 6 |
| 民庭 | 61309 | 6 |

**Not promoted (3):** 扣扣 (44655), 融融 (96535) and 霍霍 (116221). Each is blocked on `backfill-breakdown-senses`. This is the known all-unclustered stall: the step never stamps them, and they win a batch slot every round.

**Corpus after:** 48,810 discoverable of 114,701 zh rows. This is a moving subset, because other workers are also promoting words.

## Per script
| Script | Result |
|---|---|
| dictionary-breakdown, process-definitions-array, parts-of-speech, icons, word-forms, hsk-level, frequency-score | applied, PENDING 0 |
| cluster-definitions | applied; 5 cluster-review flags (below) |
| long-definitions | 25 written. Three drafts were over 200 chars and were re-authored. |
| longdef-citations | done |
| example-sentences | Done after several audit and tagger links. Reviewer rejections were rewritten for 桃, 桃红 and 桃色. Seg-audit splits: 首长, 重又, 成了 ×2, 头上, 就是, 一起, 种花, 坏了, 多年. |
| classifier | Updated 22. Nouns got: 杜秋娘歌 [首], 核桃 [个,颗], 桃 [个,颗], 桃心 [个], 桃色案件 [起,件], 桃花心木 [棵], 桃花水母 [只], 条纹 [条,道], 模块 [个], 横纹 [条,道], 步摇 [支]. Everything else got []. |
| breakdown-senses | Updated 20 (trio skipped). Six `⚠ BREAKDOWN SENSE REVIEW` notes: 桃色 色, 桃色案件 件, 桃花心木 心, 桃花水母 母, 桃金娘科 娘, 步摇 步. |
| breakdown-elaboration | 21 drafts. 10 got a note (image/origin) and 11 got null. The reviewer pass rejected 1 note: 杜秋娘歌 (sense_correction); its retry answered null. |
| superposition-groups | 0 rows; the apply pass ran anyway |

## A1.5 pronunciation
No readings were changed. **Follow-up:** 板块构造 has its tone mark on the wrong vowel ("goù" instead of "gòu").

## Review flags
- Cluster review flags (5) include: 桃园市 (dated gloss: "capital of Taoyuan county"), 桃色 (pos), 桃金娘科 (the source gloss wrongly puts rosemary and oregano in Myrtaceae; they are Lamiaceae), and 横纹. The fifth flag's text did not survive the context compaction.
- 杜秋娘歌: 杜 has no surname sense among its candidates, so it was tagged "birchleaf pear" with a review note.
- Example sentences: 长沙 is segmented as 长 / 沙. A seg-audit can only split a segment, not merge two, so it was left as is.
- Tagger 787f9090e3a7e837: I supplied the sense "pink / peach color" for 桃色 even though that key had no candidate list, and the apply accepted it. Worth a look.

## Guardrails (§5)
- A4: every promoted row has partsOfSpeech, longDefinition, exampleSentences, frequencyScore, classifier and difficulty. The only null is 桃's `breakdown`, which is expected because single-character words never get one (1,127 discoverable single-character words have the same null).
- Validated-field check since run start: 0 rows.
- discoverable_without_level: 0.
- Orphan sense drift: 0 → 0.

## Sample content
- 桃 longDefinition: "The soft, fuzzy fruit of the peach tree, or the tree and its blossoms. In China the peach stands for long life. Peach-shaped buns are served at birthday meals for older people."
- 桃花源: "A perfect, peaceful place cut off from the troubles of the world. It comes from a famous story by the poet Tao Yuanming about a fisherman who finds a hidden village behind peach trees."
- 步摇: "An old Chinese hair ornament for women, a hairpin with beads or pendants hanging from it that sway with each step. It often appears in classical poems and in period TV dramas."
- Example sentence (条纹): 这件衬衫上的条纹是蓝白色的。 "The stripes on this shirt are blue and white."
- Breakdown notes: 核桃 "“Stone peach”: a peach-like fruit you eat for its hard pit, not its flesh."; 桃花源 [origin] "“Peach blossom source”: from Tao Yuanming's tale of a fisherman who follows peach trees to a hidden, peaceful village."; 步摇 "“Step sway”: a hair ornament whose dangling pendants swing with each step."

## Uncertain
- 桃园 / 桃园市 origin notes say the names come from peach orchards once planted in the area. That is the commonly cited origin, but it was not verified.
- 桃花水母's note says the jellyfish was named for appearing in spring, when peach trees bloom. This is widely repeated but not verified.
- Oracle mode means the same model authored the answers and reviewed them.

## Content-policy drops
None. 桃色 and 桃色案件 are ordinary journalistic and legal vocabulary and were authored clinically.
