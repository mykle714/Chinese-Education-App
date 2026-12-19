# Oracle run — shard 3/4, zh, NEW (2026-12-05)

- **Role:** NEW (§3b only; `--discoverable` skipped per invocation), `--shard=3/4`, zh only.
- **Run start:** 2026-12-05T01:47:16Z
- **Ended by:** §6c convergence. The planner, re-run over this batch's own word list, returned 0 prompts across 0 scripts. The invocation allowed one round only.
- **Backup:** `det-20261205T014719Z-20261205T014716Z-shard3-new.sql.gz`, copied to `/tmp/s34/`. To restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`.
- **Batch (25):** 混战, 混熟, 混种, 混号, 混行, 混饭, 火山爆发, 灰喉柳莺, 爆满, 爆照, 爆发, 爆破手, 爆米花, 爆音, 球磨机, 发喉急, 白喉林莺, 白腹凤鹛, 白领凤鹛, 磨刀, 磨嘴, 磨子, 磨折, 磨洋工, 磨牙
- **Outcome:** 25/25 promoted. The dry run showed 25 would-promote and 0 not ready. zh discoverable is now 37,933 / 114,701; this is a moving subset.
- **Verification (§5):**
  - Reviewed rows touched: 0.
  - `discoverable_without_level`: 0.
  - `rows_with_orphaned_sense`: 0.
  - No empty `partOfSpeechDict` / `senseDict` on any of the 75 sentences.
- **Usage at end:** seven_day 47%. No session window was open, and no weekly override was set.
- **Content-policy drops:** none.

## Promoted (id · level)
混战 65707 5 · 混熟 65723 5 · 混种 65727 6 · 混号 65731 6 · 混行 65735 6 · 混饭 65743 6 · 火山爆发 68335 5 · 灰喉柳莺 68467 6 · 爆满 70503 5 · 爆照 70511 6 · 爆发 70515 5 · 爆破手 70519 6 · 爆米花 70523 4 · 爆音 70539 6 · 球磨机 72799 6 · 发喉急 75539 6 · 白喉林莺 75783 6 · 白腹凤鹛 76023 6 · 白领凤鹛 76131 6 · 磨刀 79359 5 · 磨嘴 79367 6 · 磨子 79371 6 · 磨折 79375 6 · 磨洋工 79383 6 · 磨牙 79387 5

## Steps
The full zh manifest ran in planner order, ending with classifier → breakdown-senses (24) → breakdown-elaboration → superposition-groups. Superposition had 0 prompts because all 39 characters were already current; it still needed an apply to stamp the rows.
- **Long definitions:** 7 drafts went through the revision path. longdef-citations had nothing to translate.
- **Example sentences:** 75 written, all accepted by the review.
  - 磨牙's three sentences cover "grind one's teeth", "molar" and "pointless arguing".
  - Seg-audit offenders stored on 10 of the 75 sentences: 在场, 得了, 过时, 石磨, 得很, 个人 (×2), 百年, 能干, 坏了.
- **Classifier:** 14 nouns got one, 11 rows got none.
  - Single: 混战 场, 混号 个, 灰喉柳莺 只, 爆音 声, 球磨机 台, 白喉林莺 只, 白腹凤鹛 只, 白领凤鹛 只, 磨牙 颗.
  - Two: 混种 个/只, 火山爆发 次/场, 爆破手 名/个, 爆米花 桶/包, 磨子 盘/个.
- **Breakdown-elaboration:** 18 notes and 7 null. The reviewer rejected 混号's note ("a name picked up from the street crowd", flagged `folk_etymology`); the repair is no note. 磨洋工 has an `origin` note: laborers dragging out the work on foreign-run building projects.

## For human review
- **CLUSTER REVIEW on 混行** was raised by the clusterer (see the cluster step output); its three senses are mixed traffic, mixed use and joint operation.
- **Near picks in breakdown-senses (review notes):**
  - 号 "assumed name" (in 混号, nickname).
  - 行 "to walk / to go" (in 混行, traffic).
  - 发 "to show (a feeling)" (in 发喉急).
  - 折 "to break / snap" (in 磨折). The single-char row for 折 has no "torment" sense, as in 折磨.
- **Segmentation:** 云南 was split into 云 / 南 in a 白领凤鹛 example sentence, and the tagger tagged them cloud/south. The segmenter misses the place name.
- **磨子's reading is mò zi** (the millstone noun reading), which is correct. Note that the 磨 single-char gloss shown in breakdowns is "grindstone" for every 磨 word, including the verbs 磨刀, 磨嘴 and 磨折.

## Sample content
- **爆米花** — elaboration: “Burst rice flower”: kernels pop open in the heat and puff up like little white flowers.
- **火山爆发** — elaboration: “Fire mountain bursts out”: a volcano is a mountain full of fire, and an eruption is that fire exploding out.
- **磨嘴** — elaboration: “Grind mouth”: working your mouth over and over like a millstone, going nowhere.
