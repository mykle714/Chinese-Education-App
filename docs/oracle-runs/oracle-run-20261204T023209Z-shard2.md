# Oracle run 20261204T023209Z — shard 2/4, zh `--new`

- **Scope:** zh only. Worker role was NEW, so no `--discoverable` run. Ran with `--shard=2/4`.
- **Backup:** `server/backups/det-20261204T023209Z-shard2of4-new.sql.gz`. Restore with `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 平谷区, 座谈会, 彩卷, 彩弹, 彩民, 彩礼, 彩色, 彩衣, 彩云, 心心念念, 念力, 念日, 念经, 念头, 排翅, 旋光, 旋子, 旋花科, 旋转力, 旋转木马, 旋转角, 旋转门, 日耳曼语, 时空错置, 曼哈顿
- **§3c drops:** none.
- **A1.5 reading fix:** 旋子 (id 52002) was changed to the cedict most-popular reading xuàn zi / `xuan4 zi`.
- **Ended by:** §6c convergence. The planner re-run over the batch returned 0 prompts across 0 scripts, and the batch was then promoted. This was one round, as instructed.

## Result
| Check | Result |
|---|---|
| Convergence (planner over batch) | 0 prompts / 0 scripts |
| Promotion | 25/25 promoted, 0 not ready |
| Null enrichment fields on batch | 0 |
| validations rows touched (approve/flag) | 0 |
| discoverable_without_level | 0 |
| Cross-row breakdown-sense drift (corpus-wide) | 0 (unchanged) |
| Corpus after | 35,620 discoverable of 114,701 zh. This is a moving subset; see CLAUDE.md |
| Usage | weekly_all 22% (21.5), resets 2026-12-07T01:00Z; no five_hour window reported |

## Promoted (id · level)
平谷区 37590 L6 · 座谈会 38098 L5 · 彩卷 39386 L6 · 彩弹 39390 L6 · 彩民 39394 L6 · 彩礼 39398 L5 · 彩色 39402 L3 · 彩衣 39414 L6 · 彩云 39418 L5 · 心心念念 40522 L6 · 念力 40978 L6 · 念日 40986 L6 · 念经 40990 L6 · 念头 40994 L5 · 排翅 47254 L6 · 旋光 51998 L6 · 旋子 52002 L6 · 旋花科 52018 L6 · 旋转力 52022 L6 · 旋转木马 52026 L4 · 旋转角 52030 L6 · 旋转门 52034 L5 · 日耳曼语 52254 L6 · 时空错置 53038 L6 · 曼哈顿 54074 L6

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin through cluster-definitions | 25/25 |
| long-definitions + citations | 25/25 |
| example-sentences | 25/25, three sentences each. All reviewers accepted. 彩卷 and 旋子 sentences carry explicit senses. Segmentation-audit splits: 总有, 都会, 真是, 有了, 顶上, 到手, 笔画, 把酒, 来讲, 坏了. 有了 was split because neither of its candidates ("I've got it!" / "pregnant") fit |
| classifier | 25 updated: 15 with a classifier, 10 `[]` |
| breakdown-senses | 25/25, 0 failed, no follow-up links. Review notes: 彩卷 (film vs lottery reading), 彩礼 (彩 → "color"), 日耳曼语 and 曼哈顿 (phonetic) |
| breakdown-elaboration | 13 notes, and the validator accepted all 13 on the first pass. Sound notes: 日耳曼语 (partial: 语 = language) and 曼哈顿. The other 12 are null |
| superposition-groups | 0 prompts (all 41 characters were already current); applied to confirm all 25 complete |

## Flags for human review
- **Cluster review:** 彩色, 念日, 旋子.
- **Short gloss, 旋子:** the secondary senses are glossed "tofu-making tray" and "wine warmer".
- **Sentence tag:** in 大大的旋转门, 大大 was tagged "greatly / enormously" because no "big" sense label exists.
- **Candidate gaps:** 彩 still has no luck/festive sense (this affects 彩礼), and 券 "ticket" is not separable for 彩卷 (lottery ticket).
