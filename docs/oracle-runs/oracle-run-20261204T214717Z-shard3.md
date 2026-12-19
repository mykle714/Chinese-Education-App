# Oracle run — shard 3/4, zh, NEW (2026-12-04)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-04T21:47:17Z
- **Ended by:** §6c convergence — planner over this batch's own word list returned 0 prompts / 0 scripts; one round only, per invocation.
- **Backup:** `det-20261204T214717Z-shard3-new.sql.gz` was taken at round start, but **it has already been rotated out of `server/backups/`** by another shard's `DET_BACKUP_KEEP` pruning, and no copy was made in time (the previous rounds' copies live in `/tmp/s34/`). The nearest surviving pre-run dump is `/tmp/s34/det-20261204T204714Z-shard3-new.sql.gz` (one round earlier; it does not contain the previous round's 25 promotions). Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 浮华, 浮词, 浮质, 浮面, 浮点运算, 温室效应, 汉武帝, 汉灵帝, 火烧, 照烧, 烧伤, 烧味, 烧毛, 烧结, 烧制, 烧钱, 烧香, 争取时效, 特效药, 独脚跳, 生效, 白帝城, 称帝, 红烧肉, 群聚
- **Outcome:** 25/25 promoted (dry run 25 would-promote, 0 not ready). zh discoverable 37,535 / 114,701 (moving subset).
- **Verification (§5):** reviewed rows touched = 0; `discoverable_without_level` = 0; oracle long-defs on this shard since run start = 25; corpus orphaned breakdown senses = 0.
- **Usage at end:** seven_day 43% (weekly_all resets 2026-12-07T01:00Z); no session window open. No weekly override.
- **Content-policy drops:** none.

## Promoted (id · pinyin · level)
浮华 64623 fú huá 5 · 浮词 64627 fú cí 6 · 浮质 64631 fú zhì 6 · 浮面 64639 fú miàn 5 · 浮点运算 64643 fú diǎn yùn suàn 6 · 温室效应 66611 wēn shì xiào yìng 5 · 汉武帝 67351 hàn wǔ dì 6 · 汉灵帝 67383 hàn líng dì 6 · 火烧 68387 huǒ shāo 4 · 照烧 69819 zhào shāo 4 · 烧伤 70303 shāo shāng 4 · 烧味 70307 shāo wèi 6 · 烧毛 70315 shāo máo 6 · 烧结 70335 shāo jié 6 · 烧制 70343 shāo zhì 6 · 烧钱 70347 shāo qián 5 · 烧香 70351 shāo xiāng 4 · 争取时效 70647 zhēng qǔ shí xiào 6 · 特效药 71243 tè xiào yào 5 · 独脚跳 72019 dú jiǎo tiào 5 · 生效 73703 shēng xiào 4 · 白帝城 75831 bái dì chéng 6 · 称帝 80979 chēng dì 6 · 红烧肉 83855 hóng shāo ròu 4 · 群聚 87291 qún jù 5

## Steps
Full zh manifest in planner order → example-sentences 25 (浮面 #2 "浮在浮面" rejected as redundant, replaced; 生效 #1 regenerated so the tagger had a usable sense) → breakdown-senses 25 → breakdown-elaboration 25 (16 notes, all accepted by the reviewer; 9 null) → superposition-groups (0 prompts, 42 chars already current) → classifier (re-planned; 3 with / 22 without: 烧伤 处, 特效药 种, 红烧肉 块/盘).
Earlier retries: 烧香 long-def over the 200-char cap → retried; 红烧肉 Su Dongpo citation → retried.

## For human review
- **CLUSTER REVIEW flags:** 浮词, 烧钱, 称帝, 火烧.
- **SHORT GLOSS REVIEW:** 称帝 "to win best actor" sense.
- **A1.5:** 红烧肉 reading fixed; 汉灵帝 source numberedPinyin capitalization quirk.
- **Missing character senses (source data gaps):** 签 has no "to sign" sense; 成了 offers only "that will do!" / "to be done" (no "to become"); 结 has no "to form / congeal" sense (tagged "to tie / a knot" in 湖水的浮面结了一层薄冰 and in 烧结's breakdown); 生 has no "to produce / give rise to" sense (生效 breakdown tagged "to grow", with review note).
- **Breakdown-sense review notes:** 浮质 质, 浮点运算 运, 温室效应 应, 汉灵帝 灵, 照烧 照, 烧味 味, 烧毛 毛, 烧结 结, 烧制 烧, 争取时效 取, 生效 生, 称帝 称.
- **Segmentation audit offenders:** 中的, 有一点, 分钱, 要说, 小的, 才能, 成了, 结了. Possible miss: 半个 in a 生效 sentence was answered `[]`.
- Two stale tagger prompts (superseded by re-answered upstream links) remain unanswered in the shard's prompt history; harmless.

## Sample content
- **生效** — "To take effect: For a law, rule, contract or decision to start applying from a set date or moment…"; sentences: 新规定从下个月一号开始生效。 / 这份合同什么时候生效？ / 药已经吃了半个小时，怎么还没生效？
- **称帝** — clusters "to declare oneself emperor" + "to win best actor"; sentences: 袁世凯在1915年称帝，但很快就失败了。 / 他凭这部电影称帝，成了新的影帝。 / 历史上有多少人想称帝？
- **红烧肉** — "Pork belly cubes slowly cooked in soy sauce, sugar and rice wine until soft and glossy red brown…"; elaboration: “Red cook meat”: braised in soy and sugar until the pork turns glossy reddish-brown.
- **白帝城** — elaboration (origin): “White Emperor City”: named for the warlord Gongsun Shu, who styled himself the White Emperor.
- **温室效应** — elaboration: “Warm room effect”: a calque of “greenhouse effect”; Earth traps heat like a glasshouse.
