# Oracle run 2026-12-15T13:57Z — shard 0/2, zh, refresh (--discoverable)

- **Ended by:** convergence. `oracle-plan.js --words=<batch> --limit=200` printed `0 prompt(s) total across 0 script(s)`.
- **Budget:** five_hour null (no window open), weekly_all 20.4% → 20.5% (precise). This is a small icon-judge round, so the flat reading is benign. The answers came from `oracle-answers.shard-0-2.jsonl`.
- **Backup:** `server/backups/det-20261215T135710Z-shard0-2.sql.gz`. Restore: `gunzip -c <file> | docker exec -i cow-postgres psql -U cow_user -d cow_db`
- **Scope:** 100 discoverable zh rows (地藏 … 基业, the 地/坐/坦/型/埃/城/基 run). The only step pending was `backfill-icons` v5. Cross-row drift: none, and no clusterer ran.

## backfill-icons
- 6 apply passes, prompt counts 84 → 55 → 20 → 8 → 1 → 1, for 169 judge answers authored. 0 errors.
- About 79 rows were judge-linked. Around 15 rows had no prompt because they were already cached or icons8 returned nothing for them.
- 6 rows were stamped with iconId NULL:
  - 坐骨: 1 judged, skull, wrong bone.
  - 坦承: 4 judged.
  - 埃及豆: 1 judged, pharaoh.
  - 埃尔福特: no search match.
  - 埃米尔: 1 judged, Eiffel Tower.
  - 基本原理: 4 judged.
- The 1-judged NULLs were rejected with a follow-up term, but that term returned no candidate.
- 埃利斯岛 was re-captured once with a new promptId after its accept. It closed on Statue of Liberty at 3/5.
- The search was not deterministic: 地震带, 坐实 and 基数词 restarted from their first search term on pass 3. They were rejected again and settled the next pass.

### Judge calibration
- Homographs rejected:
  - Swiss Franc for 坦率
  - YouTube Live for 坐吃山空
  - women's belt and car seat belt for 地震带
  - face powder for "foundation" (基床/基本原理)
  - spoiled food and rotten orange for 型 "mold"
  - battery and game level for 坦
  - Rock Music for 地质学
  - Microsoft Word for 基本词汇
  - Lotus for 基因座 "locus"
- Proper names went to their country flag (Canada for 埃德蒙顿, Israel, Norway, Germany, UK, China) or to a name tag (埃德蒙/埃文), all scored 3.
- Metaphor accepts at score 3 include couch potato for 坐视不理, shrug for 基操 (4), hourglass for 坐失 and fidget spinner for 坐立不安.

## §5
- discoverable_without_level = 0.
- Reviewed-field writes since the round start = 0.
- No validator-protected rows were in the batch. No content-policy drops.
