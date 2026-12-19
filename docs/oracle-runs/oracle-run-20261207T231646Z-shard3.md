# Oracle run — shard 3/4 (zh, --new), 2026-12-07

**Batch (25, all promoted):** 敌特分子, 敌视, 数字时钟, 文墨, 斯坦福, 斯坦顿, 新墨西哥, 新宾县, 时钟, 暗井, 有希望, 校监, 树敌, 死敌, 气逆, 水墨画, 沙井, 减震鞋, 火尾希鹛, 无敌, 狂人, 狂喜, 狂想, 狂放, 狂顶

**Backup:** `server/backups/det-20261207T224717Z-20261207T2247Z-shard3-new.sql.gz`

**Scripts run (oracle export/apply):** numbered-pinyin, dictionary-breakdown, process-definitions-array, parts-of-speech, word-forms, hsk-level, frequency-score, cluster-definitions, long-definitions, longdef-citations, example-sentences, breakdown-senses, breakdown-elaboration (13 notes, 12 null; validator accepted 13/13), superposition-groups (0 prompts, applied), classifier (10 with, 15 without).

**Convergence:** planner over the batch (`--shard=3/4`) → 0 prompts across 0 scripts. Promote: 25/25, 0 not ready.

**Verification:** 25/25 discoverable; discoverable rows without a 1–6 difficulty = 0; null enrichment columns in batch = 0. Usage at end: weekly_all 22%.

## Review lines
- ⚠ CLUSTER REVIEW 文墨 (id=50919): 'writing' and 'culture' may be one literary-learning sense; split per translation test
- ⚠ CLUSTER REVIEW 无敌 (id=69315): 'a paragon' is a noun gloss; kept with unrivaled
- ⚠ BREAKDOWN SENSE REVIEW 敌特分子: 特: abbreviates 特务 'special agent / spy'
- ⚠ BREAKDOWN SENSE REVIEW 斯坦福: 福: phonetic in the transliteration Stanford; no transliteration label offered
- ⚠ BREAKDOWN SENSE REVIEW 斯坦顿: 顿: phonetic in the transliteration Stanton; no transliteration label offered
- ⚠ BREAKDOWN SENSE REVIEW 新墨西哥: 墨/西: phonetic in 墨西哥 (Mexico); no transliteration label offered
- ⚠ BREAKDOWN SENSE REVIEW 新宾县: 宾: part of the place name Xinbin; no proper-name label offered
- ⚠ BREAKDOWN SENSE REVIEW 死敌: 死: 'to the death' (mortal); intensifier reading also plausible
- ⚠ BREAKDOWN SENSE REVIEW 火尾希鹛: 火: fire-colored (red) tail

## Notes
- Example-sentence reviewer replaced 文墨 #2 and 狂喜 #2.
- Seg-audit flagged multi-char segments: 人们, 多年, 得很, 在下面, 不太好.
- Sentence 29ee86ce0ab9cff7 segments 沈阳 as 沈 + 阳 (seg audit cannot merge); 阳 tagged "sun". Minor segmentation defect.
- No SENSE SPLIT/RENAMED or SHORT GLOSS REVIEW lines this round.
