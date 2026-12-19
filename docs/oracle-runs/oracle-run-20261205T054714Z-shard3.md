# Oracle run 2026-12-05T05:47:14Z, shard 3/4, NEW worker (zh)

- **Ended by:** §6c case 1. I re-ran the planner over this batch with `--shard=3/4`. It reports `0 prompt(s) total across 0 script(s)`. The run is not parked.
- **Budget:** weekly_all was 50% at the start and 51% at the end; it resets 2026-12-07T01:00Z. The endpoint returned no five_hour/session window. I completed one round.
- **Backup:** `server/backups/det-20261205T054717Z-20261205T054714Z-shard3-new.sql.gz`.
- **§5:**
  - All 24 rows were promoted. All 24 have non-null POS, long definition, example sentences, frequency score and difficulty.
  - 23 have a breakdown. The 24th, 境, is a single character, where breakdown does not apply.
  - Discoverable rows without a level: 0.
  - Validations touched since the run started: 0.
  - Orphaned breakdown senses, corpus-wide: 0.
  - Corpus count is 38,302 discoverable of 114,701 zh rows. This is a moving subset.
- **§3c:** no drops.
- **Excluded from the batch:** 初探 (13811), the carried-over structural residual. Neither 初 nor 探 is clustered, so breakdown-senses can never stamp it.

## Promoted (24): id, difficulty, classifier

| Word | id | Diff. | Classifier | Word | id | Diff. | Classifier |
|---|---|---|---|---|---|---|---|
| 像话 | 9975 | 5 | — | 富于想像 | 32979 | 5 | — |
| 可想像 | 19091 | 5 | — | 川震 | 36055 | 6 | — |
| 呼救 | 21003 | 5 | — | 年纪 | 37699 | 3 | — |
| 四不像 | 23563 | 6 | 头/只 | 张震 | 39059 | 6 | — |
| 国境 | 24107 | 5 | — | 形像 | 39327 | 5 | 个 |
| 图像 | 24519 | 4 | 幅/张 | 影像 | 39483 | 5 | 幅/张 |
| 图像识别 | 24523 | 5 | — | 心境 | 40495 | 5 | 种 |
| 地震学 | 25039 | 6 | — | 志留纪 | 40815 | 6 | — |
| 地震波 | 25043 | 6 | 道 | 战略 | 43715 | 5 | 项 |
| 境 | 26319 | 5 | — | 战略性 | 43719 | 5 | — |
| 境界 | 26327 | 5 | 种 | 救世 | 50227 | 6 | — |
| 大纪元 | 28127 | 6 | — | | | | |
| 大红大紫 | 28131 | 6 | — | | | | |

## Steps
| Step | Outcome |
|---|---|
| numbered-pinyin … longdef-citations | Converged |
| example-sentences | Converged. The reviewer flagged 2 sentences, and both were repaired: 救世 became 这部电影讲的是一个关于【救世】的故事。 and 形像 became 画上人物的【形像】很逼真，好像要走出来一样。. My first 形像 repair left out `"sense"` and was silently dropped. I re-answered it with the sense included, per the known trap |
| classifier | Updated 24; 8 got a classifier (table above) |
| breakdown senses | Updated 22, with 8 review notes (below). One more row was already current |
| breakdown elaboration | 23 drafts. 11 were null from the start. 12 notes went to the validator. It accepted 10 and rejected 2, both for sense_correction: 川震 was repaired to “Sichuan quake”: the 2008 disaster, named by the province's one-character abbreviation., and 战略 to “War plan”: a battle plan, widened to any big-picture plan. Both repairs were accepted. Final count: 12 notes, 11 null |
| superposition | 3 characters (救, 略, 震). Stamped 23/23 multi-char rows. 震's top bar of 雨 had to be a lone 1-stroke tile, because the frame and middle vertical form a closed natural part |

## Flags for a human
- **CLUSTER REVIEW, 形像 (39327):** 形像 is a variant of 形象. The "image" and "form" senses might belong in one cluster.
- **Breakdown-senses review notes:**
  - 可想像 / 富于想像: 像 here stands for 象. It was tagged "an image / portrait".
  - 境界: 境 was tagged "circumstances, condition", although the word also carries the "boundary" sense.
  - 大纪元: 元 was tagged "era of a reign". No candidate means "epoch".
  - 富于想像: 于 was tagged "in"; the actual sense is "rich in".
  - 川震: 川 is the abbreviation for Sichuan. No candidate offers that, so it was tagged "river".
  - 张震: 张 is the surname. No candidate offers it, so it was tagged "to open up".
  - 志留纪: 志留 is a phonetic transliteration of Silur-, so 志 and 留 carry nominal senses only.
- **Single-character rows missing senses:** the 川 and 张 rows have no "Sichuan (abbr.)" or "surname" cluster. Words like 川震, 川菜 and 张震 will keep getting forced picks.
- **境's example sentences** put the target inside compounds (出境, 仙境, 处境). The segmenter splits them so that 境 is its own segment, which is a little unnatural.
- **Planner drift lines seen mid-round** (sentenceSenseOrphan 1, breakdownSenseOrphan 2) no longer appear in the final plan, and the corpus-wide breakdown-orphan count is 0.

## Sample content
- **四不像, long definition:** "Something that mixes several styles or kinds and ends up fitting none of them. It is said with mild scorn about plans, buildings or work."
- **Elaboration, 大红大紫:** “Very red, very purple”: red and purple were the colours of high rank, so fame and success.
- **Elaboration, 志留纪 (sound):** Chosen for sound: 志留 spells out “Silur-” (from the Silures tribe); 纪 marks a geological period.
