# Oracle run — shard 3/4 (zh, --new), 2026-12-09 r1247

**Batch (24; 24 promoted):** 采样, 采纳, 采制, 采办, 采食, 支付宝, 文采, 未能免俗, 查扣, 没精打采, 泥腿, 减免, 温厚, 火腿, 男童, 神童, 神采飞扬, 科隆, 积年累月, 积德累功, 童儿, 童子, 童心, 童生

**Backup:** `server/backups/det-20261209T124716Z-shard3-r1247.sql.gz`. Another shard's KEEP=1 backup has **already pruned** this file. To restore, use the newest `det-*` file in `server/backups/`: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.

**Scripts run (oracle export/apply), in planner order:**
- Every manifest step for the batch, through example-sentences, classifier, breakdown-senses, breakdown-elaboration and superposition-groups (24 of 24 stamped).
- parts-of-speech → word-forms: the word-forms export overwrote the pending POS reviewer prompts. Fixed by re-running POS apply.
- process-definitions-array: given the whole batch, it selects all 19 multi-definition rows. It was re-run with only the planner's two words (采制, 神采飞扬). The short-gloss link was answered "to gather and make" / "in high spirits": Updated 2.
- long-definitions: the adjudicator's prompts for 文采, 男童 and 童子 were first answered with `{accept:true}` instead of `{winner}`. They were corrected and the DB holds the intended versions (verified). The 支付宝 long definition ran over 200 characters and was shortened.
- example-sentences: all words written. Two known segmentation defects remain (see below).
- classifier: 火腿 [根,块,条], 男童 [名,个], 神童 [个,位], 童儿 [个], 童子 [个,名], 童生 [名,个], 泥腿 [个], 童心 [颗]. Every other row got [].
- breakdown-senses: review notes say no candidate sense fits 采 in 文采, 没精打采 and 神采飞扬 (literary "complexion / spirit"). Further review notes cover 采办 (采), 支付宝 (支) and 科隆 (科, a transliteration).
- breakdown-elaboration: the validator rejected 4 notes. 文采 (sense_correction) and 童生 were repaired and accepted. 积德累功 and 火腿 were nulled.

**Convergence:** the planner over the batch (`--shard=3/4`) returned 0 prompts across 0 scripts. Promotion: "Considered: 24 | Promoted: 24 | Already discoverable: 0 | Not ready: 0".

**Verification:**
- All 24 rows are discoverable, with no null enrichment fields.
- longdef-citations are stamped on all 24.
- weekly_all was 68% at the start and 68% at the end.
- Corpus discoverable count: 46969.

**For human review:**
- A pinyin tone-mark placement bug (pre-existing, not caused by this round): 查扣 "chá koù", 温厚 "wēn hoù". The mark should be on the o: kòu, hòu.
- 泥腿 ("country bumpkin") is mildly derogatory. It was kept, with a review note.
- 火腿 sentence 2: a split of 加点 left a "里加" segment (面/里加/点/儿).
- 火腿 sentence 3: 金华 is split into 金 / 华. Seg-audit judges only multi-char segments, so it could not catch this.
