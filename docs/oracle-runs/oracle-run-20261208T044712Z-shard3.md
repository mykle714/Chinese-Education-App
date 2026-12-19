# Oracle run — shard 3/4 (zh, --new), 2026-12-08 (second round)

**Batch (25, all promoted):** 眉清目秀, 真人秀, 禁受, 禁夜, 禁止, 禁烟, 禁见, 禁军, 秀场, 秀气, 秀洲区, 秀雅, 程序, 程序法, 积习, 等候, 网络层, 网络语音, 罗一秀, 习, 习作, 习字, 习性, 习水县, 习语

**Backup:** `server/backups/det-20261208T044712Z-shard3-4.sql.gz` (restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`)

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions (25; 习 went reject → retry → adjudicator), longdef-citations (0 prompts, applied), example-sentences (75 sentences; reviewer rejected 积习 #2, rewrite accepted; Updated 24 + 1), classifier (6 with, 19 without), breakdown-senses (3 + 21), breakdown-elaboration (8 notes, 16 null; validator accepted 8/12, 4 rejected as restates_definition → repaired to no note: 禁夜, 禁见, 秀气, 习作), superposition-groups (0 prompts, applied, 24/24 complete).

**Convergence:** planner over the batch (`--shard=3/4`) → 0 prompts across 0 scripts. Promote: 25/25, 0 not ready.

**Levels / frequency (id · difficulty · freq):** 眉清目秀 77443·6·3; 真人秀 77575·5·4; 禁受 80019·6·2; 禁夜 80023·6·2; 禁止 80031·4·4; 禁烟 80039·5·3; 禁见 80047·6·1; 禁军 80051·6·2; 秀场 80319·6·3; 秀气 80335·5·4; 秀洲区 80339·6·2; 秀雅 80347·6·2; 程序 80839·5·4; 程序法 80843·6·2; 积习 81147·6·2; 等候 82315·4·3; 网络层 85519·6·2; 网络语音 85547·6·2; 罗一秀 86787·6·2; 习 87467·5·4; 习作 87471·6·2; 习字 87475·6·3; 习性 87479·6·3; 习水县 87491·6·2; 习语 87495·6·2.

**Verification (§5):** validations touched 0; discoverable rows without a 1–6 difficulty 0; batch rows with a null enrichment column 0; corpus-wide orphaned breakdown senses 0 (no rise). Corpus discoverable = 43,853 (a moving subset). Usage at end: weekly_all 32% (resets 2026-12-14T01:00Z); no five_hour window open. Not parked, no resume note.

**Content:** no slur/explicit-sexual drops.

## Review lines
- ⚠ CLUSTER REVIEW 禁烟 (id=80039): 'to ban smoking' vs 'to quit smoking' split (forbid others vs oneself); 'to prohibit cooking' is the Cold Food Festival custom
- ⚠ CLUSTER REVIEW 程序 (id=80839): 'procedures' vs 'sequence/order' could plausibly merge
- ⚠ CLUSTER REVIEW 习 (id=87467): bound form gloss kept in practice cluster
- SENSE RENAMED 习 → "to practice / study", "habit / custom" (carried forward by the clusterer)
- Breakdown-sense review notes: 烟 in 禁烟 (opium sense also covered), 气 in 秀气 (manner → "vital energy (qi)"), 洲 in 秀洲区 and 习 in 习水县 (place names, no name sense), 罗 in 罗一秀 (surname, no surname cluster), 音 in 网络语音.

## Data-quality issues found (not fixed this round)
- **禁 breakdown gloss is the wrong reading.** Every 禁 word shows 禁 = "to endure" (the jīn reading) in the breakdown, including 禁止/禁烟/禁夜/禁见/禁军, where it is jìn "to forbid". 禁 has no sense clusters listed in the breakdown-senses prompts, so the pointer could not be set. Elaboration notes used the right sense silently.
- **秀 = "(bound form) refined" in 真人秀/秀场/罗一秀.** The loan sense "show" (from English) is missing from 秀's gloss.
- **Misplaced tone marks in `pronunciation`.** 2,317 zh rows (471 discoverable) put the tone mark on the u of "ou" (`jīn shoù`, `děng hoù`, `roù`); it belongs on the o. `numberedPinyin` is correct. It shows up in prompts and possibly on any surface that reads `pronunciation`.
- **Weak example sentences:** 习 s1 (学而时习之，不亦说乎) tags 说 as "to say / to speak" because no 悦 "pleased" sense exists. 禁夜 s2 re-segmentation glued 街/上一个/人 after the 一个人 split; 上一个 was tagged as a numeral.
