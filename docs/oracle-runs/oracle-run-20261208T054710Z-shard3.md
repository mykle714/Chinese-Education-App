# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (third round)

**Batch (25, all promoted):** 联络官, 旧习, 艾卷, 艾塔, 艾实, 艾曼塔, 艾比湖, 艾片, 艾略特, 艾赛克斯, 艾酒, 花序, 华严宗, 万秀区, 落潮, 叶序, 处子秀, 补习, 西秀区, 见习医师, 解禁, 词序, 钢弹, 钢笔, 钢管

**Backup:** `server/backups/det-20261208T054710Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions (25; only 钢管 is multi-sense: "steel pipe" / "dance pole"), long-definitions (25, 0 retries; 补习 shortened under the 200-char cap before apply), longdef-citations (stamped 25), example-sentences (75 sentences, Updated 25, 0 flagged), classifier (13 with, 12 without), breakdown-senses (24 answered), breakdown-elaboration (14 notes, 11 null; validator accepted 14/14), superposition-groups (0 prompts, applied, 25/25 complete).

**A1.5 tone fixes:** 艾曼塔, 艾比湖, 艾略特, 艾赛克斯. The cedict reading here is the capitalised toneless "Ai4" form; these were corrected, then backfill-tones was run.

**Convergence:** planner over the batch (`--shard=3/4`) → 0 prompts across 0 scripts. Promote: 25/25, 0 not ready.

**Levels / frequency (id · difficulty · freq):** 联络官 88627·6·2; 旧习 91579·5·2; 艾卷 92083·6·2; 艾塔 92087·6·2; 艾实 92091·6·1; 艾曼塔 92095·6·2; 艾比湖 92103·6·2; 艾片 92115·6·1; 艾略特 92119·6·3; 艾赛克斯 92135·6·2; 艾酒 92139·6·2; 花序 92319·6·2; 华严宗 93595·6·2; 万秀区 93943·6·2; 落潮 94071·5·2; 叶序 94135·6·1; 处子秀 95847·6·3; 补习 97855·4·4; 西秀区 98535·6·2; 见习医师 98767·6·2; 解禁 99231·5·3; 词序 99867·5·2; 钢弹 110983·6·3; 钢笔 110999·3·4; 钢管 111003·5·3.

**Verification (§5):** validations touched 0; discoverable rows without a 1–6 difficulty 0; batch rows with null longDefinition/exampleSentences 0; planner reported no cross-row drift. Corpus discoverable = 43,952 (a moving subset). Usage at end: weekly_all 33% (resets 2026-12-14T01:00Z). Not parked, no resume note.

**Content:** no slur/explicit-sexual drops. 钢管 keeps its pole-dance sense (not sexual content).

## Review lines
- Seg-audit splits in example sentences: 表里 (艾塔), 里加 ×2 (艾片), 人们 and 在地下 (钢管), 多大 (艾曼塔), 种树 (叶序). 7 tokens across 6 of 75 sentences.
- Breakdown-sense review notes: 络 in 联络官 (only the TCM "channels" sense exists, no "connect/net" sense); transliteration characters in 艾塔/艾曼塔/艾比湖/艾略特/艾赛克斯/钢弹 (no phonetic-transliteration cluster on 艾/塔/曼/比/略/特/赛/克/弹); 严 in 华严宗 (no "adorn" sense); 万 in 万秀区; 处 and 子 in 处子秀 (no chǔzǐ "virgin" sense); 师 in 见习医师 (no "specialist" sense).

## Data-quality issues found (not fixed this round)
- **Transliteration characters lack a phonetic sense.** The learner sees 艾 = "Chinese mugwort", 塔 = "tower", 曼 = "long" in loanwords like 艾塔 (eta) and 艾曼塔 (Emmental). Only 斯 has a "(phonetic) transliteration syllable" gloss. The elaboration notes (kind "sound") cover this for these words.
- **Breakdown glosses read the wrong sense:** 禁 = "to endure" in 解禁 (should be jìn "ban"; carried over from the last round); 华 = "magnificent" in 华严宗 (here it means "flower").
