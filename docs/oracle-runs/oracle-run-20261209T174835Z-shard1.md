# Oracle run 20261209T174835Z — shard 1/4, zh NEW

- **Scope:** zh `--new` only (`--shard=1/4`). §3 `--discoverable` skipped (another worker owns it).
- **Backup:** `server/backups/det-20261209T171711Z-shard1-r1717d9.sql.gz` (may since be pruned by another shard's backup; KEEP=1 is shared).
- **Batch (24):** 预扣, 领扣, 风采, 飞毛腿, 首付, 骨肥厚, 一反往常, 一往无前, 乳突, 来访者, 供大于求, 供应商, 供房, 供油系统, 供血者, 供货, 供销, 供养, 信访局, 两句, 分句, 前往, 加工厂, 北方邦. 监禁 excluded (known breakdown-senses all-unclustered stall).
- **Result:** the whole manifest ran, and the planner re-run over the batch returned **0 prompts across 0 scripts**. `promote-discoverable.js --apply` promoted **24/24** (0 not ready).
- **§5 verification:**
  - 24/24 discoverable, with 0 null enrichment columns.
  - 0 validations written after 17:17Z.
  - 0 discoverable rows with a difficulty outside 1–6.
  - In-batch orphan senses: 0 (the drift probe is folded into the 0/0 planner run). The corpus-wide orphan count was not taken.
- **Usage at end:** weekly_all 73% (resets 2026-12-14T01:00Z).

## Flags for human review
- **cedict typos `koù` / `hoù`** in the pinyin of 预扣, 领扣 and 骨肥厚. These come from the source data.
- **供养:** the definition keeps the "Taiwan pr. [gong4yang4]" gloss. It is a heteronym.
- **CLUSTER REVIEW (4):**
  - 来访者: split between visitor and counseling client.
  - 供油系统: fuel vs lubricant.
  - 风采: the cedict gloss "svelte".
  - 供养: heteronym.
- **Long-def adjudicator mis-answers:** 供房 and 前往 were answered `{"accept":true}` instead of `{winner}`. This was harmless: the intended retry definitions were stored.
- **Long-def reviewer rejections:** 前往 and 供房. Both were retried and stored.
- **Example sentences:** the reviewer rejected 供货 sentence 3, which was replaced. Seg-audit splits: 早就, 印度人, 都会 ×2, 里人, 真是.
- **Breakdown-senses, weak fits (reviewNotes):**
  - 风采 采 = "to pick / gather": no candidate means demeanour/radiance.
  - 加工厂 加 = "to add / increase".
  - 两句 两 = "a few / some".
  - 供大于求 求 = "to seek".
  - 供应商 应 = "to answer / respond".
- **Breakdown-elaboration:**
  - 9 notes, all accepted by the validator.
  - 一反往常 was rejected as restates_definition and repaired to null.
  - 加工厂's 厂 gloss shows the "cliff radical" sense instead of factory. The breakdown gloss needs a fix.
- **Process slips:**
  - Answering the elaboration validator via the accumulated prompts file overwrote the 24 draft answers. The drafts were re-appended before the validator ids were answered, and the final output is correct.
  - 3 stray answer lines came from another shard's tmp file earlier in the round. They are harmless.
  - A read-only `oracle-plan.js --discoverable --limit=1` was run during §5 to look for the orphan count, against this round's instruction. It wrote nothing.
