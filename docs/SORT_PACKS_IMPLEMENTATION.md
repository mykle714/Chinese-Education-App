# Sort Packs — Implementation Plan

> ↑ Part of [DISCOVER_FLOW.md](./DISCOVER_FLOW.md). Behavior spec:
> [SORT_CARDS_REQUIREMENTS.md](./SORT_CARDS_REQUIREMENTS.md). Curation/authoring:
> [DISCOVER_BEGINNER_CURATION.md](./DISCOVER_BEGINNER_CURATION.md).

This is the build plan for reworking the Add Cards (acp) flow from single-card sorting
to **multi-card sort packs**, plus the new **Skipped Cards page**. It is forward-looking
(the work is not yet built). Decisions below are locked unless noted "OPEN".

---

## 1. Concept recap (the target behavior)

- The on-deck unit is a **sort pack**: **up to 4 draggable cards**. No sentence is
  shown in this flow. See requirements §4.5.
- **Two pack sources:** *authored* packs (curated, stored in `sort_packs`) and
  *system fallback* packs-of-1 (built on the fly from a single fresh word).
- **Two destinations** (Learning / Already Learned). **Skip** is a de-emphasized
  header button that defers all remaining unsorted cards in the pack.
- A pack the user finishes or skips is **never shown again** (tracked in
  `users.seenPacks`).
- **Multi-card packs hold short words only** (Chinese, 2026-11-29): a pack of 2+ cards
  may not hold a word of 3+ characters. acp draws a multi-card pack's cards with an
  enlarged cpcd that only has room for two characters (SORT_CARDS_REQUIREMENTS.md § 4.5
  "Enlarged words in multi-card packs"); a longer word is served on its own, where acp
  shows the big preview card. Enforced twice:
    - **Authoring time:** `validate-sort-packs.ts` reports each offending card as a violation.
    - **Serve time:** `StarterPacksService` → `_hydrateAuthoredPacks` drops an offending
      card from a multi-card pack (logged as `[SortPackRule]`), never shows it in the pack.
      The dropped word is not added to `excludeCardIds`, so the fallback supply can still
      serve it as a single. A pack left with one card is served as that single card.
  Spanish is exempt (nearly every Spanish headword has 3+ letters). Not a DB constraint.
  *Code:* `server/utils/sortPackRules.ts` → `MULTI_CARD_PACK_MAX_WORD_CHARS`,
  `isTooLongForMultiCardPack`.
- **Undo** reverses one card action at a time (sort or skip), 4 deep (one full pack).
- **Skipped Cards page** lists skipped words; tap → action popup; header **Recycle all**.

---

## 2. Layer 0 — Data model (migration 93; sentence columns dropped in migration 95)

Migrations live in `database/migrations/` (run by `database/deploy/migrate.sh`; see the
`/migrate` skill). `93-create-sort-packs-and-seen-packs.sql` created the table;
`95-drop-sort-packs-sentence-columns.sql` later dropped the authored-sentence columns
(§below); `96-add-entry-words-to-sort-packs.sql` added the derived `entryWords` column
(§below); `177-derive-sort-pack-level.sql` dropped the authored `level` column (§below).
Current shape:

```sql
-- Authored sort packs (reference data; hand-authored on PPE and pulled to dev by
-- /data-ppe-to-dev — see §2.1. Seed migration 131 is legacy.)
CREATE TABLE sort_packs (
  id                SERIAL PRIMARY KEY,
  language          VARCHAR   NOT NULL,            -- 'zh' | 'es'
  "packOrder"       INTEGER   NOT NULL,            -- language-wide curation key, applied within the DERIVED level
  "entryIds"        INTEGER[] NOT NULL,            -- up to 4 det ids (the cards; no DB constraint — the cap lives in validate-sort-packs.ts)
  "entryWords"      TEXT[]    NOT NULL             -- denormalized word1s, trigger-maintained (mig 96)
);
CREATE INDEX sort_packs_lang_order ON sort_packs(language, "packOrder");  -- mig 177

-- Per-user record of packs already finished/skipped (authored pack ids; globally
-- unique since sort_packs is one table). Un-scoped int[] is unambiguous across langs.
ALTER TABLE users ADD COLUMN "seenPacks" INTEGER[] NOT NULL DEFAULT '{}';
```

`discover_skips` (migration 80) is reused unchanged.

**Level is derived, never authored (migration 177).** A pack's level is the difficulty
of its hardest card: `MAX(det.difficulty)` over `"entryIds"`, computed at read time by
`server/dal/implementations/SortPacksDAL.ts` → `_packsWithLevelSql` (a correlated
subquery against the per-language det table). Until 177 it was a hand-authored
`level SMALLINT` column; deriving it means authors only pick cards and a `packOrder`,
and a pack follows its cards automatically when a word's `difficulty` is re-assessed
(`backfill-hsk-level.js`; the validator Difficulty chip that could also change it was removed 2026-11-21). Consequences:
- One higher-level card lifts the whole pack — `{春天(1), 夏天(2), 秋天(2), 冬天(2)}` is
  an L2 pack. To keep a pack at a lower level, swap the card, don't override the level.
- `MAX` ignores NULL difficulty; a pack whose cards are **all** unlevelled derives NULL
  and is never served. `validate-sort-packs.ts` flags both cases.
- `packOrder` is language-wide: within a level, packs are served in `packOrder` order,
  so it orders packs across levels as well as within them. Keep it sparse.

**`entryIds` design note:** an `INTEGER[]` of det ids (not a join table) keeps a pack a
single row and preserves card order. `entryIds` stays the real key rather than switching
to `word1` because es det identity is `(word1, pos, gender)` — `word1` alone collides
across Spanish gender/POS homographs (e.g. `cura` n/f "cure" vs n/m "priest"), so it
can't safely stand in for `id`.

**`entryWords` (migration 96).** A denormalized `TEXT[]` of the `entryIds`' `word1`
values, in the same order, maintained by a `BEFORE INSERT OR UPDATE OF "entryIds",
language` trigger (`sort_packs_sync_entry_words`) that reads from `dictionaryentries_zh`
or `dictionaryentries_es` depending on `language`. It exists purely so `sort_packs` rows
are human-readable when browsing/authoring the table directly (e.g. `psql`) — no app
code should treat it as a join key; `entryIds` is authoritative.
`scripts/validate-sort-packs.ts` asserts it hasn't drifted from `entryIds`.

**No authored sentence.** `sentenceForeign`/`sentenceEnglish` were dropped in migration
95. They were never rendered by the client — they existed only to constrain authoring
(`validate-sort-packs.ts`, §6, used to assert every `entryIds` card's `word1` occurred in
the sentence). Authoring a pack is now just picking its up-to-4 `entryIds` directly; no
sentence is authored or validated.

### 2.1 Where packs are authored, and how they reach dev (PPE → dev pull)

**PPE is the source of truth for `sort_packs`.** Packs are hand-authored directly
against PPE's `cow-postgres` and reach a dev box through the ordinary
[`/data-ppe-to-dev`](../.claude/commands/data-ppe-to-dev.md) pull, alongside the det
tables (`database/sort_packs-data.dump`, TRUNCATE + restore). There is no dev → PPE
path: a pack inserted on dev is overwritten by the next pull.

Why this works without any id translation: `"entryIds"` holds det surrogate ids, and
the same pull restores `dictionaryentries_zh`/`_es` with PPE's ids, so the ids line up
by construction. Two rules follow, both built into the skill:

| Rule | Why |
|---|---|
| Never pull `sort_packs` without det | `"entryIds"` has no FK; against a stale det they would silently point at the wrong words. |
| Restore with `pg_restore --disable-triggers` | `trg_sort_packs_sync_entry_words` (migration 96) would fire on the `COPY`, and its function names `dictionaryentries_zh`/`_es` without a schema; `pg_restore` runs with an empty `search_path`, so the COPY aborts and the table is left empty. The dump already carries PPE's `"entryWords"`, which are correct because the ids match. |

The table dump also carries `sort_packs_id_seq`'s value, so dev's sequence tracks
PPE's (which is deliberately left past withdrawn ids — see § 2.2).

**Authoring a new pack** (e.g. filling the level 3 gap), on PPE:

1. `INSERT` the row (`language`, `"packOrder"`, `"entryIds"`), resolving `"entryIds"`
   from `word1` in the same statement. Let the sequence assign `id` (never reuse a
   freed id — § 2.2). Don't write `"entryWords"` (the trigger derives it) and there is
   no level to write (derived — § 2). Every card must be **discoverable** — a word
   that isn't goes through `/mark-discoverable` first.
2. Run the validator and check it reports no violations. On PPE it must run inside the
   backend container, from the compiled build (a host `npx tsx` run cannot reach the
   loopback-only DB, and the container ships only `dist/`):
   `docker exec cow-backend node dist/scripts/validate-sort-packs.js`
   Among its checks: no card may be on `ACP_EXCLUDED_WORDS`
   (`server/utils/sortPackRules.ts`), the grammatical words acp never offers. The serve
   path does **not** filter authored packs, so this check is the only guard
   (docs/DEFINITION_CLUSTERS.md § "Grammatical defaults").
3. Run the next `/data-ppe-to-dev` to bring it down to dev.

No deploy is involved: the app reads `sort_packs` live, so a pack is served the
moment its row exists.

> **Failure mode if the table is empty.** An environment with an empty `sort_packs` is
> not visibly broken — `fetchPacksAtLevel` returns nothing at every level and
> `getNextPacks` silently falls through to system packs-of-1, so the sort flow serves
> 100% single cards and no authored pack is ever offered. This is exactly what shipped
> to PPE between migration 93 and migration 131.

**Legacy: seed migration 131.** Before 2026-09-28 packs were authored on dev and shipped
up as seed migrations; `131-seed-zh-sort-packs.sql` is the only one, and no more will be
written. It stays in the migration chain (applied migrations are immutable), so a
freshly-bootstrapped database still gets its 55 packs, *including* the level-5/6 packs
PPE later withdrew (§ 2.2). A fresh dev box should therefore run `/data-ppe-to-dev`
rather than trust 131's output. 131 seeds by `word1` with explicit ids and
`ON CONFLICT (id) DO NOTHING`, so replaying it can never clobber a PPE-authored pack.

Verification, on either box:

```bash
docker exec cow-postgres psql -U cow_user -d cow_db \
  -c "SELECT p.language, (SELECT MAX(d.difficulty) FROM dictionaryentries_zh d WHERE d.id = ANY(p.\"entryIds\")) AS level, count(*) FROM sort_packs p GROUP BY 1,2 ORDER BY 1,2;"
```

(The query hard-codes the zh det table; there are no es packs yet.)

Expected on PPE (2026-11-29, derived levels): `zh` → **13 packs at level 1, 6 at level 2,
2 at level 3, 1 at level 4, and nothing else** (22 total). Packs 42, 82 and 83 were deleted
on 2026-11-29 for holding a 3+ character word (§ 1, "Multi-card packs hold short words only"). Levels 5 and 6 are empty **by
decision** — see below. After a pull, dev must match exactly.

### 2.2 Levels 5 and 6 have no authored packs

Migration 131 seeded 34 packs at levels 5–6. They were **withdrawn on 2026-08-11 by a
one-off ad-hoc `DELETE` against PPE**, deliberately *not* shipped as a migration: this
is a content decision about the rows one seed happened to insert, not a schema change,
and a migration file would replay the withdrawal on every freshly-bootstrapped database
forever. Every withdrawn pack was the same genre — an **idiom decomposition**, i.e.
`{first half, second half, whole 4-char idiom}` (`{脚踏, 实地, 脚踏实地}`) — 23/23 at L5
and 11/11 at L6, versus the **thematic** grouping used at L1/L2 (`{昨天, 今天, 明天}`).
Two teaching genres shared one schema with no column distinguishing them, and the
literary idiom packs were not the right content for those levels.

Consequences to know:
- The det entries are untouched and still reachable — a level-5/6 sorter now gets
  100% system fallback packs-of-1 at those levels (the documented degradation path in
  §2.1, here intentional rather than accidental).
- No user data was invalidated: sorted cards (vet) and skips (`discover_skips`) key
  off det ids, not pack ids. The withdrawal also stripped the deleted ids out of
  `users."seenPacks"`, which has no FK — orphaned ids are inert today but would
  wrongly suppress a future pack that reused the id.
- **Freed pack ids (27, 45–78) must never be reused.** `sort_packs_id_seq` was deliberately
  left at 78 rather than rewound (27 — the single-card `{可以}` pack — was withdrawn
  2026-10-22 for the same reason: a pack of 1 is no different from a system fallback); a pack id is user-visible state via `seenPacks`.
- Before re-authoring anything at these levels, settle the genre question — a
  `packType` column (`'thematic' | 'compositional'`) is the proposed fix, not yet built.

## 3. Layer 1 — Server (`server/services/StarterPacksService.ts`)

### 3.1 New supply method `getNextPacks(language, userId, excludeIds, limit=2)`
Replaces `getNextCards` as the client-facing supply (the old method can remain as an
internal helper for fallback-card selection). Algorithm:

1. `estimateLevel` (unchanged).
2. **LEVEL is honored before the packs-first rule.** Walk levels nearest-first
   (`_levelDriftOrder`: estimate, then outward, tie-break UPWARD — e.g. L2 → `[2,3,1,4,5,6]`).
   WITHIN each level, serve authored packs THEN fallback singles before drifting to the
   next level. So a level-2 user exhausts ALL level-2 supply (packs **and** singles)
   before seeing any level-1/level-3 card.
   - **Authored packs at a level** (derived level — § 2) via
     `SortPacksDAL.fetchPacksAtLevel(language, lvl, excludePackIds, …)` — **served in `packOrder`, the DAL's order, never re-sorted by
     the service** (curation order is authoritative; see requirements §6.4) — excluding `seenPacks` + client-held
     packs and dropping any pack whose `entryIds` are **all** already sorted. Each
     returned pack's cards are hydrated + tagged `sorted` (vet row → locked "sorted!") /
     `skipped` (discover_skips → draggable again).
   - **Fallback packs-of-1 at the SAME level** from remaining fresh (un-sorted,
     **un-skipped**) words (`StarterPacksDAL.findSupplyRows` pinned via `exactLevel`), wrapped as a
     single-card pack.
3. Skips are **not** auto-recycled here (requirements §5.2).

`SortPack` shape returned to the client:
```ts
{ packKey: string;           // authored: "pack:<id>"; fallback: "single:<cardId>"
  packId: number | null;     // sort_packs.id for authored; null for fallback
  level: number;
  cards: DiscoverCard[];       // each with added `sorted` / `skipped` flags
}
```

### 3.2 Pack lifecycle methods
- `markPackSeen(userId, packId)` — append to `users.seenPacks` (array_append, dedup).
  Called when a pack is **completed** (all cards sorted) or **skipped**. Fallback
  packs (no packId) skip this.
- `skipPack(userId, cardIds[], language, packId|null)` — insert `discover_skips` for
  each card id; `markPackSeen` if `packId`. Returns the next pack.
- `sortCard(...)` — reuse existing; **add**: delete any `discover_skips` row for the
  card (sorting clears a prior skip). Completion (all of a pack's cards now sorted) is
  detected by the client, which then calls `markPackSeen` (or `sort` carries a
  `packId` + `lastInPack` flag — see API).
- `undoSort(...)` — reuse + **add**: when undoing, also (a) re-insert nothing but
  remove the vet/skip record (already does for vet; add skip-delete), and (b) if a
  `packId` is supplied, `array_remove` it from `seenPacks` (un-see the pack).

### 3.3 Skipped page methods
- `listSkipped(userId, language)` — `discover_skips ⨝ det` → card list for the grid.
- `recycleAllSkips(userId, language)` — `DELETE FROM discover_skips WHERE userId,language`.

## 4. Layer 2 — API (`StarterPacksController` + `routes/starterPacksRoutes.ts`)

| Method | Route | Body / params | Returns |
|---|---|---|---|
| GET  | `/api/starterPacks/:language` | — | `{ packs: SortPack[], exhausted, level }` |
| POST | `/api/starterPacks/sort` | `{ cardId, bucket, language, packId?, lastInPack? }` | `{ success, level }` (+ marks pack seen when `lastInPack`) |
| POST | `/api/starterPacks/skipPack` | `{ cardIds[], language, packId? }` | `{ nextPack, exhausted, level }` |
| POST | `/api/starterPacks/nextPack` | `{ language, excludeIds[] }` | `{ nextPack, exhausted, level }` |
| POST | `/api/starterPacks/amendSort` | `{ cardId, bucket, language }` (a card bucket, not `skip`) | `{ success, bucket }`; 404 unless the card is a sorted Learning row. Re-seeds its history to the new band (acp's bin-to-bin move, SORT_CARDS_REQUIREMENTS.md § 5.3) |
| POST | `/api/starterPacks/undo` | `{ cardId, bucket, language, packId? }` | `{ success }` |
| GET  | `/api/starterPacks/:language/skipped` | — | `DiscoverCard[]` |
| POST | `/api/starterPacks/:language/recycleSkips` | — | `{ recycled: number }` |

`bucket` stays `already-learned` | `library` (skip no longer flows through `/sort`).
`VALID_LANGUAGES` validation pattern reused.

## 5. Layer 3 — Client

### 5.1 Types (`src/types.ts`)
Add `SortPack`; extend `DiscoverCard` with `sorted?: boolean` / `skipped?: boolean`.
Replace `DiscoverFetchResponse.cards` with `packs`.

### 5.2 `src/features/discover/AddCardsPage.tsx`
- FIFO is now a **queue of packs** (target 2: on-deck + buffer).
- Render: up to **4 draggable MiniCards** (every pack on compact 78×112 faces when a full 4-card row won't fit — SORT_CARDS_REQUIREMENTS.md §4.5 *Compact dock*) (no sentence band — removed). Autoplay
  is pack-level, not per-pickup: an effect keyed on `currentPack.packKey` narrates
  every card's own word audio via `tts.autoSpeakSentence(card.entryKey, card.pronunciation)`
  left to right, once per pack landing on-deck, whenever `tts.autoplay` is true. (The
  page-local `discoverSettings.autoplay` and the master `tts.enabled` flag are both
  gone — narration autoplay is one app-wide setting now, and `autoSpeakSentence`
  enforces it internally. See [AUDIO_PLAYBACK.md](./AUDIO_PLAYBACK.md).) Drag start only unlocks audio (mobile gesture
  requirement) via `unlockAudio`, on **every** pickup — the page deliberately keeps
  no "already unlocked" ref, because `unlock()` is the app's only recovery from an
  OS-suspended AudioContext (see [AUDIO_PLAYBACK.md](./AUDIO_PLAYBACK.md) § 5); it
  no longer triggers narration itself. Locked (`sorted`) cards:
  undraggable + "sorted!" watermark, but still narrated in the sequence.
- Per-card drag → `POST /sort` (`lastInPack` true on the final unsorted card). Card
  animates out; pack stays on deck (immutability §4.2).
- Pack complete → pop head, append buffer, `POST /next-pack` to refill tail.
- **Skip button** → header `rightContent`; `POST /skip-pack` with remaining unsorted
  card ids → advance.
- **Undo:** client keeps a stack of the last 4 card actions (`UNDO_DEPTH`) (`{cardId, bucket|'skip',
  packId}`); undo pops one, calls `POST /undo`, and re-shows the card (bringing its
  pack back on deck if it had advanced).

### 5.3 `SkippedCardsPage.tsx` (new — mirrored the then-current `MasteredCardsPage`)
> **Superseded 2026-10-12:** the page, its route and its Discover entry (§5.4) were
> removed. Skipped cards are now reached only through acp's hidden skipped-cards sheet
> (`SkippedCardsSheet.tsx`, docs/SORT_CARDS_REQUIREMENTS.md §5.1a). Kept as the build record.

- `NodePage` + `MiniVocabCardGrid`; fetch `GET /:language/skipped`.
- Header `rightContent`: **Recycle all** → `POST /recycle-skips`, then refetch.
- Tap a card → **action popup** (Cancel / Mark as Already Learned / Mark as Learning)
  → `POST /sort`; on success remove from the local list. No detail-page navigation.

### 5.4 Navigation wiring
> **Superseded:** removed with §5.3 (2026-10-12), and `DiscoverPage` itself was deleted
> 2026-10-17 — acp is now a Deck Tower drill-in (docs/DISCOVER_FLOW.md). Kept as the build record.

- `src/hooks/useDiscoverNavigation.ts`: add `skippedPath` = `/discover/skipped/{language}`
  + `goToSkipped()`.
- `src/features/discover/DiscoverPage.tsx`: add a "Skipped Cards" `HubMenuRow` → `skippedPath`.
- `src/App.tsx`: register `/discover/skipped/:language` → `SkippedCardsPage`. Both
  Add Cards and Skipped Cards are **node pages** (keep the footer): registered in
  `pageTransition.ts` `NODE_PREFIXES` and covered by `Layout.tsx`'s phone-frame check.

## 6. Layer 4 — Curation & validation

- Authoring: build `sort_packs` rows from the beginner CSV (sparse `packOrder`) — just
  group up to 4 `entryIds` per pack, no sentence to write (§2). See
  [DISCOVER_BEGINNER_CURATION.md](./DISCOVER_BEGINNER_CURATION.md) §4–5.
- **Build/deploy test (required):** `server/scripts/validate-sort-packs.ts`. For every
  `sort_packs` row it asserts structural validity (1–4 `entryIds`, `MAX_CARDS_PER_PACK`, every
  `entryId` exists in the per-language det table, `entryWords` in sync, every card has a
  `difficulty` so the derived level is real, no 3+ character word in a multi-card zh pack). Enforced at build time, not runtime.
- Author `sort_packs` directly on PPE and pull it to dev with `/data-ppe-to-dev`
  (§2.1). Seed migration 131 is legacy; no more seed migrations are written.

## 7. Suggested sequencing

1. Migration 93 (`sort_packs` + `users.seenPacks`) + a `SortPacksDAL` + hand-author a
   few zh packs to test against.
2. Server `getNextPacks` + skip/next-pack/undo/skipped/recycle methods + endpoints.
3. Client `AddCardsPage` pack rework (largest piece).
4. `SkippedCardsPage` + Discover row + nav wiring.
5. Curation tooling + validation test + es support.

## 8. Edge cases / notes

- **All-sorted authored pack:** never served (filtered in `getNextPacks`).
- **seenPacks vs undo:** undoing the completing/skipping action must `array_remove` the
  pack from `seenPacks`, else the pack is wrongly suppressed.
- **Immutability:** sorting/ skipping affects the current pack only; the buffer pack is
  never reordered by a re-estimation.

## 9. Code touch-points (current)

- `server/services/StarterPacksService.ts` — supply, leveling, sort/undo (rework).
- `server/controllers/StarterPacksController.ts` + `server/routes/starterPacksRoutes.ts` — routes.
- `src/features/discover/AddCardsPage.tsx` — pack UI rework.
- `src/features/discover/DiscoverPage.tsx`, `src/hooks/useDiscoverNavigation.ts`, `src/App.tsx` — nav.
- `src/types.ts` (`DiscoverCard`, `DiscoverFetchResponse`, new `SortPack`).
- `database/migrations/131-seed-zh-sort-packs.sql` — the zh pack seed (§2.1); the only
  delivery path for authored packs into a non-authoring environment.
  (No companion migration withdraws the L5/L6 idiom-decomposition packs 131 seeded —
  that was a one-off ad-hoc DELETE on PPE, §2.2. A database bootstrapped from the
  migrations alone therefore still has them.)
