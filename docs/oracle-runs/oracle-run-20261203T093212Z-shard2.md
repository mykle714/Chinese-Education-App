# Oracle run 20261203T093212Z — shard 2/4 (zh, --new)

- **Scope:** zh `--new`, shard 2/4, one round. The worker role was NEW, so no `--discoverable` planner call was made.
- **Backup:** `server/backups/det-20261203T093212Z-shard2-4-new.sql.gz`
- **Usage at end:** `weekly_all` 3% (resets 2026-12-07T01:00Z). The five-hour window was not open.
- **Batch (25):** 架子鼓, 柳条, 柳树, 柳河县, 柳眉, 柳体, 欧柳莺, 水力鼓风, 河鼓二, 测定, 测温, 测速, 牛柳, 珠, 珠子, 珠母, 珠灰, 现场视察, 理财学, 瓦房店市, 生财, 登封市, 发财车, 盘察, 盘店
- **§3c drops:** none.
- **Scripts run (planner order):** the early steps through cluster-definitions, then long-definitions, longdef-citations, example-sentences, classifier, breakdown-senses, breakdown-elaboration and superposition-groups (0 prompts; apply stamped 24 of 24).
  - classifier: 25 updated, 13 with a classifier, 12 without.
  - breakdown-senses: 24 updated.
  - breakdown-elaboration: notes for 架子鼓, 柳眉, 水力鼓风, 河鼓二, 牛柳, 珠母, 瓦房店市, 登封市, 发财车; the rest are null.
- **Convergence:** the planner re-run over the batch (`--shard=2/4`) returned 0 prompts across 0 scripts.
- **Result:** 25 of 25 promoted (dry run, then `--apply`).
- **§5 verification:**
  - all 25 rows are discoverable, with 0 missing enrichment fields;
  - 0 validator-protected rows were touched;
  - 0 discoverable rows lack a level;
  - the orphaned-sense drift count is 0;
  - 0 nouns lack a classifier among the rows checked.

## Review flags
- **Cluster splits:** 珠 and 珠子 split into bead/pearl; 盘店 into sell/take over. 盘察 keeps one sense. The "pearl" sense of 珠子 got frequency 4. 发财车 is Taiwan usage.
- **Long-definition rejections, all repaired:**
  - 生财 and 珠: the definition cited an idiom that contains the headword;
  - 现场视察: filler;
  - 河鼓二: over 200 characters.
- **Example sentences:**
  - These segments were split by the segment audit: 头上 (珠), 做手 (珠子), 连坐 (瓦房店市), 有了 (生财), 一家 (盘店).
  - **Segmenter gap:** 大连 and 郑州 come out as single characters, and no candidate sense fits 大/连 or 郑/州, so I left their senses blank. The det or segmenter needs these place names as headwords (张店/山东/济南 had the same problem last round).
  - Senses left blank for 有了 and 一家 before the re-audit: they had no fitting candidate ("pregnant" and "whole family" were wrong here).
- ⚠ **Breakdown sense review flagged:** 欧 in 欧柳莺, 母 in 珠母, 登/封 in 登封市, and 生 in 生财. The in-word sense of each is missing from, or poorly matched by, the character's clusters.
- **Breakdown elaboration:**
  - My validator rejected 柳体 (sense_correction); the retry answered null.
  - It also rejected 水力鼓风, because 鼓 means "blow" there, not "drum". The repaired note, “Water power blow wind”…, was accepted.
- **Proper nouns in the `--new` batch:** 柳河县, 瓦房店市, 登封市, 河鼓二.
