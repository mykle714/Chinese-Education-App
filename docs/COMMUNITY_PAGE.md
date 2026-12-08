# Community Page — Shareable Advanced Card-Icon Layouts

> Status: **implemented and switched ON** (again since 2026-12-07; off 2026-10-30 → 12-07), behind a
> feature flag (2026-09-19). Backed by migration 86 (`community_layout_votes`), migration 210
> (`design_library` + the vet `usingDesignOwnerId` link — § Design library & use mode), the
> `/api/community/*` endpoints, and the `src/features/community/` UI. Reached from the
> **Community** key of the Deck Tower's menu row (`src/features/deckTower/DeckTowerPage.tsx` →
> `menuItems`; it took Arena's slot there 2026-12-07) → `/community`. Until then it was a row of the
> footer's Menu popover.

🚩 **The flag is `FEATURE_FLAGS.community` in `server/contracts/featureFlags.ts`, currently
`true`**. With it off, none of what follows is reachable. See
[FEATURE_FLAGS.md](./FEATURE_FLAGS.md). It gates **sharing**, not **authoring**: the
`/api/community/*` endpoints (both feeds, the search bar's per-entry feed, vote/unvote and
the design library), the card editor's **use** mode, every linked card's borrowed look
(`usingDesignSelect` returns NULL, so the card shows its own — the links are kept), the
`/community` route and its Deck Tower menu key, the tip in `src/data/tips.ts`, and
the fourth surface described below — the profile design grid, together with the endpoint that
feeds it (`GET /api/users/:userId/designs`, which lives in `userRoutes.ts`, **not** in
`communityRoutes.ts`, and so needs its own guard). Everything in
[CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md) stays live — a learner still designs their own
advanced layouts, `VocabEntryService.updateIconLayout` and the `author` column are untouched,
and no vote or design row is modified. Only the sharing of those designs goes away.

## What it is

A discovery surface where learners browse, upvote, and save **advanced card-icon layouts**
(the per-word icon arrangements from [CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md)) that *other*
users have saved. The page (`CommunityPage.tsx`, a `NodePage` reached from td's menu row
with acp's dash transition — § Entry and Back) has a search bar on top and, under it, the two
feeds as titled rows that slide sideways and load more as they scroll (§ Look):

A **fourth surface** renders the same tiles outside this page — ⚠️ **currently unreachable**,
since its only host, the profile page, was deleted 2026-11-13: the profile card-design
grid ([USER_PROFILE_PAGE.md](./USER_PROFILE_PAGE.md)) lists one account's advanced layouts via
`ICommunityLayoutDAL.getDesignsByOwner`, reusing `CommunityDesignCard`/`CommunityDesignZoom`
and the vote/apply flow verbatim. It differs from the three feeds below in three ways — it
does not exclude the viewer's own rows, does not collapse duplicates, and pages by keyset
cursor rather than the exclude-arrays — all for reasons documented there.

1. **"For words you're learning"** — other users' advanced layouts for words in the viewer's
   **non-mastered library** (`starterPackBucket = 'library'` and the **core** mastery bar
   ≠ `Mastered` — `coreCategoryExpr('lib')` in `CommunityLayoutDAL.ts`).
   Returned in random order, a page at a time (the client asks for 10 —
   `CommunityFeedRow` → `PAGE_SIZE`; the server's default is 10, its cap 30 —
   `CommunityLayoutController` → `parsePaging`).

   **Core only, deliberately.** Since migration 143 a card carries up to three bars
   ([MASTERY_REWORK.md § Three bars](./MASTERY_REWORK.md)), and this feed drops a word
   when the **core** bar is mastered — i.e. when the learner knows the word, regardless
   of whether they have also finished reading or writing it. The feed is about which
   words are still worth decorating, which is a whole-card question, and gating on all
   active bars would keep known words in the feed for months purely because a writing
   goal was switched on. The query takes **no users join**: core is goal-independent.
2. **"Top designs this week"** — advanced layouts across all other users, ranked by this-week
   vote count (descending, stable `(ownerUserId, entryKey)` tiebreak). Designs with zero votes
   this week are still included; they sort to the bottom of the feed.

All three (the two feed rows and search's per-word rows) share the same tap→zoom→vote/save
flow. (For part of 2026-12-07 the page was laid out like td's cards page — filter keys picking
one feed into a vertical grid, a card-size toggle — and was put back to these rows the same
day; only the mini preview card was kept.)

### Entry and Back (the dash, since 2026-12-07)

Code: `src/features/deckTower/DeckTowerPage.tsx` → `dashTo`, `towerExit`;
`src/features/community/CommunityPage.tsx` → `leave`; `src/components/NodePage.tsx`
`exitDash`, `backOnFooterTab`; [LEAF_NODE_PAGES.md](./LEAF_NODE_PAGES.md) § "The dash transition".

td's menu-row Community key opens the page with **the same dash as Sort Cards → acp**: the
camera travels right in the world's washed speed lines. The launch carries `state.exitTo`
(`towerExit(world)`: `/` with `towerWorld`) and `state.dash` (the streak colour), so Back —
and a tap on the footer's Flashcards tab (`backOnFooterTab: "deck"`) — dashes back left onto
the world the page was opened from. A deep link or reload loses the state: Back is then
`navigateBackOr(navigate, "/")` with the plain slide.

### Search (feed 3 — per-word designs)

Code: `CommunitySearchBar.tsx` → `CommunitySearchBar` (`useDictionarySearch(SEARCH_LIMIT)`),
`EntryDesignsSection`.

The search bar at the top of the page runs the Dictionary page's search through the `useDictionarySearch`
hook (`src/hooks/useDictionarySearch.ts`; first page of 20 entries only): a 400ms-debounced
input, CJK-segment mode (`GET /api/dictionary/segment`) for multi-character Chinese input, and
plain `GET /api/dictionary/search` otherwise — including numbered-pinyin queries like "jian4 shen1"
(`buildNumberedPinyinPattern` in `server/dal/implementations/DictionaryDAL.ts`; see
[DICTIONARY_NUMBERED_PINYIN_SEARCH.md](./DICTIONARY_NUMBERED_PINYIN_SEARCH.md)).
While the term is non-empty the results **replace the two feed rows** (`onActiveChange` →
`CommunityPage` `searchActive`). Each matched `DictionaryEntry` heads a **section**. The header
is the entry exactly as the Dictionary page lists it (owner 2026-12-07): one
`DictionaryEntryRow variant="slab"` (`tones={look}`) on its own white `DictionaryResultSlab`,
with the headword and tone-coloured pinyin (the sense the term hit, `resolveSearchRowView`),
every sense's dd on one line and the chevron. Tapping the row opens the word's eip as a tall
`EipSheet` (`CommunitySearchBar` → `openEntry`, the Dictionary page's `handleEntryClick`: full
det lookup, opened on `matchedSense`); tapping the headword copies it. The gloss is ellipsized,
not swiped (swiping needs `pan-x` on the page scroller, which NodePage leaves off). Under the
header comes a sliding `CommunityFeedRow` of that word's designs (`entryKey = word1`,
`POST /api/community/entryFeed` — "highest rated designs for this entry," ranked by this-week
votes the same way as the Top feed), paged on sideways scroll like the feeds. An entry with no
shared designs still renders, with the row's empty hint.

## Look (Tier 2, since 2026-12-07)

Code: `src/features/community/communityStyles.ts` (`communityKeySx`, `communityMutedTextSx`,
`communityMessageSx` — re-exports of `src/reading/readerStyles.ts`; `communitySectionTitleSx`,
`communityCaptionSx`, `communityPlateSx`, `communityCellHeight`, `VOTED_HUE`, `ADD_DESIGN_HUE`,
`USE_DESIGN_HUE`);
`src/timeOfDay/useTier2Look.ts`; `src/components/dictionarySearch/dictionarySearchField.ts` →
`dictionarySearchFieldSx`; `src/components/MiniVocabCard.tsx`; `src/hooks/useScrollStretch.ts`,
`src/hooks/useDragScroll.ts`; `src/theme/halfKeycap.ts`.

Community wears the Reader's **Tier 2** ground ([SHELF_REDESIGN.md](./SHELF_REDESIGN.md) § 7b,
[USER_DOCUMENT_FEATURE_SUMMARY.md](./USER_DOCUMENT_FEATURE_SUMMARY.md) § Look) with **td's
mini preview cards** ([DECK_TOWER.md](./DECK_TOWER.md) § "The cards page"; owner's calls
2026-12-07). `CommunityPage` calls `useTier2Look()` once and passes `look`
to every component that paints a surface or text. (Standing Community on td's sky — weather,
stars and all — was tried and reverted the same day: the owner kept the Tier 2 ground.)

- **Ground + header** — `NodePage` `surfaceColor={look.ground}`, `headerTitleColor={look.ink}`:
  the pale sky tint by day, slate at night. Back arrow kept. `FooterSpacer` closes the page.
- **Search bar** — `SearchField` (medium) in the Dictionary's field style
  (`dictionarySearchFieldSx(look)`: 50px well, ink focus ring, the look's surface), on 16px sides.
- **Rows** — `CommunityFeedRow`: a section title (`communitySectionTitleSx`) over a strip that
  scrolls sideways (`touchAction: pan-x`, mouse drag via `useDragScroll`, the scroll stretch
  via `useScrollStretch`), 10 designs a page, the next page loaded by a trailing sentinel.
- **Cards** — each tile (`CommunityDesignCard`, `size="regular"`) is td's mini preview card,
  `MiniVocabCard`, printed on td's **card stock** — the two-sided slab (owner 2026-12-07;
  `components/miniCardStock.ts` → `TOWER_CARD_STOCKS[size]`): cream rim, inset panel (a
  design's own `cardColor` fills the panel on an advanced layout), a 4px wall down and to the
  right, a cast shadow in `shadowTone(look.ground)` (set on each tile as
  `--tower-cards-ground-shadow`, so it follows the time of day), and the pushed-back press.
  No mastery strip. `CARD_TO_CREDIT_PX` (10px) leaves room for the wall and shadow, and the
  row's 12px gap clears them sideways. Under the card: the designer's name in `look.muted`, the small vote key and,
  6px under it, the small **Add key** (§ Interactions). The tile height is fixed
  (`communityCellHeight`).
- **Loading / empty** — the Reader's plain muted lines: "Loading…" for a row's first page, a
  muted "…" at the row's end while the next loads, the row's empty hint, "Searching…" and
  "No results" — no spinners.
- **Vote key** — a Reader half keycap. Not voted: neutral (the look's surface on its
  `surfaceEdge` lip). Voted: **latched** on a `blu` mid face with ink text (owner's choice
  2026-12-07, like the Reader's Pinyin / Phrase keys). Small (26px) under a card, 36px in
  the zoom. It stays at full strength while its request is in flight.
- **Add key** (`DesignLibraryCycleKey`) — the vote key's small half keycap (26px), in the zoom's
  library-key colours: **Add** neutral and raised (`bookmark_add`), **Added** latched on the
  `ADD_DESIGN_HUE` green face (`check`), **Using** latched on the `USE_DESIGN_HUE` purple face
  (`style`).
- **Zoom** — the dark scrim and enlarged card are unchanged; the toolbar is a flat **plate** in
  the look (`communityPlateSx`: surface, `line` hairline, 18px radius) holding the designer's
  name above three keys, in this order and wrapping when the phone is narrow: **Add to Designs**
  (`ADD_DESIGN_HUE` green, latched "In Designs"), **Add to Design and use** (`USE_DESIGN_HUE`
  purple, latched "Using"; faded and inert until the viewer has the card, with a muted line
  under the keys saying so), then the vote key. (Until migration 210: one green apply key plus
  an "Overwrite" confirm dialog — both gone, since linking never overwrites anything.)

Every colour comes from the look or RAMP. The look's night values are outside the colour
framework by design (`tier2Look.ts` header).

## Key concepts

- **A "design"** is identified by its owner's vet row: **`(ownerUserId, entryKey, language)`** —
  one user's saved layout on one word. Votes, the design library and the use link reference this logical identity (not the vet
  row's numeric id) so a tally survives the row being edited/re-saved/recreated.
- **Authorship + duplicate suppression** (migration 119, `author` uuid on both vet tables).
  Until migration 210, applying a design *copied* the jsonb onto the viewer's row, so one piece of
  artwork ended up on many users' cards and, without help, appeared as many identical feed tiles.
  New saves LINK instead of copying (§ Design library & use mode), but the copies made before
  stay on learners' cards as their own advanced designs, so the dedupe below still matters. `author` records who
  DESIGNED the layout currently sitting in `iconLayout`, and travels with the artwork:
  - the icon editor self-attributes on save, **but only when the layout actually changed**
    (`author = CASE WHEN "iconLayout" IS DISTINCT FROM <new> THEN <saver> ELSE author END` in
    `VocabEntryDAL.updateIconLayout`) — an untouched re-save of a copied design keeps crediting
    the original designer; editing it makes the editor the new author;
  - the retired apply path passed the source row's author explicitly, so a copy-of-a-copy still
    credits the original, never the intermediate sharer (the DAL keeps the force-author branch;
    nothing calls it any more);
  - a save whose layout is **not advanced** clears `author` to NULL (it is no longer a design);
  - NULL = unattributed (all pre-119 rows). Every read uses `COALESCE(author, "userId")`
    (`AUTHOR_OF_VE` in `CommunityLayoutDAL`), i.e. "assume self-authored", so no backfill is needed.

  A **DESIGN's** identity for display purposes is therefore
  **`(authorUserId, entryKey, iconLayout)`** — plain jsonb equality on the layout, which is
  key-order-independent. The feeds keep only one row per such group (`dupRank`, a
  `ROW_NUMBER()` window preferring the row whose owner *is* the author), credit
  `authorName`, and additionally drop any design the **viewer** authored
  (`COALESCE(ve.author, ve."userId") <> viewer`) so your own work is not sold back to you
  through someone else's copy.
- **"Advanced"** = `isAdvancedLayout(iconLayout)` — 2+ icons, OR a single icon that's been
  moved/resized/rotated/mirrored. Because the editor persists exactly the active draft and basic
  mode always writes a single **default-placed** icon, this geometric test equals "saved while in
  advanced mode": designs the owner sees in *basic* mode are correctly excluded. The check exists
  in two mirrored forms — SQL (`IS_ADVANCED_LAYOUT`) and JS (`isAdvancedLayout`), both in
  `server/dal/shared/advancedLayout.ts`, mirroring the client
  `src/cardIcons/cardIconLayout.ts` (`isAdvancedLayout`/`isDefaultPlacement`,
  constants `x=0.5, y ∈ {≈0.34624 grid-aligned, 0.3333 legacy}, scale∈{1.25,1.2,1}, rotation=0, !flipX`).
- **Sharing is automatic** — every advanced layout is eligible; there is no opt-in flag/column.
- **"This week"** = most-recent **Sunday 04:00 in the viewer's local timezone**, the same
  boundary the wins/weeklies system uses. The expression is shared at
  `server/dal/shared/weekBoundary.ts` (`WEEK_BOUNDARY`), imported by both `WinsDAL` and
  `CommunityLayoutDAL`. Queries that reference it must `JOIN users u` so the timezone is in scope.

## Interactions

- **Row tile** (`CommunityDesignCard.tsx`) — the preview is the **same `MiniVocabCard`** the
  Deck Tower's cards page renders, at its regular size on the same card stock, fed a
  `VocabEntry` adapted from the design. Below it: the designer's name and the inline vote toggle.
- **Zoom** (`CommunityDesignZoom.tsx`) — tapping a thumbnail opens a floating enlarged card over
  a dark backdrop scrim (transparent MUI `Dialog`, mirroring the writing-practice popup chrome),
  with no explicit close control — a tap on the greyed background dismisses. The enlarged card
  (`CommunityCardView.tsx`) lays out its information **exactly like the flp flashcard's back
  (second) face** — reusing `ChineseBlock`/`EnglishBlock` from `FlashCardSection.tsx` in the same
  lower-third geometry, with the icon arrangement behind. It paints the design's **card fill**
  (`cardColor`, by the mini card's rule: an advanced layout's `resolveCardColor`, else the
  theme's face) and its **text colours** (through the entry, into the blocks), but ⚠️ not its
  **text placement** (`textLayout`) — the blocks always sit at the default spot, unlike the
  rows' mini cards and a linked card.
  A toolbar PLATE below (§ Look) holds the designer's name over the two library keys + the vote key.
- **Thumbnail attribution + inline vote** — each feed thumbnail (`CommunityDesignCard.tsx`) shows
  the **author's name** (`authorName`, falling back to `ownerName` when the author's account is
  gone) and an inline **upvote button** below the preview, so a design can be voted without opening
  the zoom. The zoom credits the same name.
- **Upvote toggle** — the shared `VoteButton.tsx` (used by both the thumbnail and the zoom
  toolbar) is a **toggle**: tap to vote (`POST /vote`), tap again to unvote (`POST /unvote`), once
  per design per week. **The key's position encodes state — raised neutral = not voted, latched
  (pressed flush) on a blue pastel face = voted** (§ Look). Design
  previews always render in full color (the vote state lives on the button, not by dimming the
  card). The client learns its voted set from `GET /api/community/myVotes` on load; `votedKeys`
  is lifted to `CommunityPage` so a toggle in any row reflects on the button everywhere.
  **Both the voted state and the count are parent-owned shared stores** (a design can appear in
  more than one row — e.g. a feed and a search section, or two search sections): alongside `votedKeys`,
  `CommunityPage` holds `voteDeltas` (a `designKey → net ±1` map) threaded through the same
  channels. `VoteButton` is fully controlled — `voted` from `votedKeys`, count from
  `design.voteCountThisWeek + voteDeltas[key]` — and `toggle` updates both stores optimistically
  via `onVoteChange(design, next)` (`designVote.ts` → `setDesignVote`, reverting with the inverse
  call on failure), so voting on one
  instance updates every duplicate at once. Only a transient `pending` double-tap guard stays local.
  (Before `voteDeltas`, the count lived in each `VoteButton`'s local state, so a vote left duplicate
  cards in other grids coloured-but-stale.)
- **Tile Add key** (`DesignLibraryCycleKey.tsx`, owner 2026-12-07) — under each tile's vote key,
  one key that **cycles** on each tap: **Add → Added** (`designs/add`, `use: false`), **Added →
  Using** (`designs/add`, `use: true`), **Using → Add** (`designs/remove`, which also unlinks the
  card). With no card for the word (`design.inLibrary` false) there is nothing to use, so
  **Added → Add**. Each step waits for the server (a library change can be refused, so no
  optimistic latch); a failure raises the `community-design-library` error banner. The state is
  the page's session store (`designLibraryState.ts`), so the tile, its duplicates and the zoom
  agree.
- **Adding upvotes** (owner 2026-12-07) — the Add step (the tile's key, or the zoom's first
  library key used) also **upvotes** the design when the viewer has not voted yet. The vote is
  the ordinary one, so the vote key can take it back independently. Cycling the tile back to
  **Add takes that upvote back too — only while it is still the add's own vote**: every vote
  change carries an origin (`designVote.ts` → `VoteOrigin`, `"manual"` | `"add"`) and
  `CommunityPage` → `setVote` records it (`designLibraryState.ts` → `noteVote`,
  `autoVotedKeys`); any manual change to the vote drops the mark, so a vote the viewer cast, or
  un-cast and re-cast, by hand stays. The marks are session-only: after a reload, removing a
  design leaves its vote alone.
- **Library keys** (`DesignLibraryKeys.tsx`, migration 210) — see § Design library & use mode.
  Results go through the app's notification system (`useNotify`,
  [NOTIFICATIONS.md](./NOTIFICATIONS.md); one id, `community-design-library`, so a retry
  replaces the banner in place): "Saved to your Designs" / "Saved and now on your card!" /
  "Couldn't save — please try again".

## Design library & use mode (migration 210)

Code: `server/dal/shared/usingDesign.ts` → `usingDesignSelect`;
`server/dal/implementations/CommunityLayoutDAL.ts` → `addToDesignLibrary`,
`removeFromDesignLibrary`, `setUsingDesign`, `getDesignLibraryForEntry`;
`server/services/CommunityLayoutService.ts` → `addDesign`, `removeDesign`,
`getDesignLibraryForEntry`; `src/cardIcons/designLibraryApi.ts`;
`src/features/community/DesignLibraryKeys.tsx`, `DesignLibraryCycleKey.tsx`,
`designLibraryState.ts`, `designVote.ts`; the editor side in
[CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md) § "Use mode".

Replaced copy-on-apply (owner's call, 2026-12-07). A learner **saves** designs to a per-account
**design library**, and a card can be **linked** to one of them. A linked card is in the
editor's third mode, **use**, alongside basic and adv, and renders the design **live**: when
the author edits it, every card using it changes too.

- **"Add to Designs"** — `POST /api/community/designs/add`. Writes a `design_library` bookmark.
  Allowed whether or not the viewer has the card (the library is per account, not per card).
- **"Add to Design and use"** — the same call with `use: true`. It also sets the viewer's
  card's `usingDesignOwnerId`. **Neither key adds a card** (owner's call): with no card the
  server refuses (`404`) and saves nothing, and the client disables the key (`design.inLibrary`
  false) with a muted line explaining why.
- **Picking in the editor** — the card editor's use tray lists the viewer's library for that
  card's word; Save links the card with the same `designs/add` + `use` call, which is
  idempotent on the library row. See CARD_ICON_LAYOUT.md § "Use mode".
- **Removing** — from the editor's tray, or by cycling a Community tile's Add key from Using
  back to Add (`POST /api/community/designs/remove`). One
  statement deletes the bookmark **and** unlinks the card if it was using it (`wasUsing`, so the
  editor drops its session link override). The tray's remove is the × on the picked tile; it
  has no undo. It is not existence-checked, like `unvote`.
- **The card's own look is never touched** by a link. `setUsingDesign` writes only the link
  column. Every own-look write (`VocabEntryDAL.updateIconLayout`: an editor Save in basic/adv,
  or Reset) clears the link, since the modes are mutually exclusive.
- **Rendering** — every card read splices `usingDesignSelect(language)` next to `ve.*` (like
  `WRITING_MASTERY_SELECT`): a correlated subquery returning the linked design's
  `{ ownerUserId, authorName, iconLayout, textLayout, textColors, cardColor }` as
  `usingDesign`. That is the owner's **whole look** (owner's call), not only the icons. The
  client swaps it in at paint time (`src/cardIcons/cardLook.ts` → `resolveCardLook`). It is
  NULL when the card is unlinked, when the design is gone (the owner deleted the card or reset
  it to basic), or with the flag off. Then the card shows its own look and the **link is kept**
  (owner's call: fall back silently), so the design comes back if it reappears.
- **No migration of old copies** (owner's call): cards that carry a copy from the old apply path
  keep it as their own advanced design, credited through `author`.
- **Feed flags** — every `CommunityDesign` now carries `inDesigns` (saved to the viewer's
  library) and `usingThis` (the viewer's card for the word is linked to it), read through the
  viewer row `u` in `feedSelect`, plus the look fields `textLayout` / `textColors` /
  `cardColor`. The page keeps this session's changes in `designLibraryState.ts`, lifted like
  `votedKeys` (`savedByKey`: saved or removed; `usingByEntry`: the owner in use, or null once
  removed), so a reopened zoom is current and using one design for a word un-latches the
  others.

## Data model

New table **`community_layout_votes`** — migration
`database/migrations/86-create-community-layout-votes-table.sql`. Append-only upvote log (one row
per cast vote), NOT a per-design counter:

| Column | Type | Notes |
|---|---|---|
| `id` | serial PK | |
| `voterUserId` | uuid → users (CASCADE) | who voted |
| `ownerUserId` | uuid → users (CASCADE) | the owner of the voted row (votes stay row-keyed, not author-keyed) |
| `entryKey` | varchar | the voted word (vet identity) |
| `language` | varchar(8) | `zh` \| `es` |
| `votedAt` | timestamptz default now() | week filter / tiebreak |

Indexes: `(ownerUserId, entryKey, language, votedAt)` for the per-design tally;
`(voterUserId, votedAt)` for "my votes this week" + the once-a-week guard. **No unique
constraint** — the once-per-week rule is time-windowed (a UNIQUE would block legitimate
next-week votes), so it is enforced in the DAL's `recordVote` (insert-iff-not-exists-since-the
-boundary).

### `author` column (migration 119)

`database/migrations/119-add-author-to-vocabentries.sql` adds to **both** `vocabentries_zh` and
`vocabentries_es`:

| Column | Type | Notes |
|---|---|---|
| `author` | uuid → users(id) **ON DELETE SET NULL** | who designed the layout in `iconLayout`; NULL = unattributed/legacy. SET NULL (not CASCADE) so deleting the author never deletes a learner's card. |

Indexed per table (`idx_vocabentries_{zh,es}_author`) for the feed dedupe grouping.

### `design_library` + `usingDesignOwnerId` (migration 210)

`database/migrations/210-create-design-library-and-using-design.sql`. Additive, safe for
`migrate.sh` to auto-run ahead of the code.

**`design_library`** — one bookmark per saved design. It holds no layout.

| Column | Type | Notes |
|---|---|---|
| `id` | serial PK | |
| `userId` | uuid → users (CASCADE) | whose library |
| `ownerUserId` | uuid → users (CASCADE) | the design's vet-row owner (the same key votes use) |
| `entryKey` | varchar(64) | the design's word |
| `language` | varchar(8) | `zh` \| `es` |
| `addedAt` | timestamptz default now() | the tray lists newest first |

`UNIQUE (userId, ownerUserId, entryKey, language)` (`uq_design_library_entry`), so a repeat
"Add" is a no-op (`added: false`). The index `(userId, entryKey, language)` serves the tray.

**`usingDesignOwnerId`** on **both** vet tables — uuid → users(id) **ON DELETE SET NULL**. When
set, the card renders the design on (that user, the same `entryKey`, the same `language`).
NULL = basic/adv as before. The es column exists for schema parity only (Spanish is paused).

## Layers

| Layer | File | Responsibility |
|---|---|---|
| Migration | `database/migrations/86-*.sql` | the votes table |
| Migration | `database/migrations/119-*.sql` | `author` on both vet tables (design attribution + dedupe key) |
| Migration | `database/migrations/210-*.sql` | `design_library` + `usingDesignOwnerId` on both vet tables |
| Shared SQL | `server/dal/shared/weekBoundary.ts`, `advancedLayout.ts`, `usingDesign.ts` | `WEEK_BOUNDARY`, `IS_ADVANCED_LAYOUT` / `isAdvancedLayoutExpr(alias)` + JS `isAdvancedLayout`, `usingDesignSelect` (the live link in every card read) |
| DAL | `server/dal/implementations/CommunityLayoutDAL.ts` (`ICommunityLayoutDAL`) | feed reads (via `vetReadFrom` + `DICT_JOIN`), duplicate suppression (`AUTHOR_OF_VE`, `AUTHOR_JOIN`, `dupRank`, `excludeClause`), vote log, `getDesignLayout` (returns layout **+ author**), `getDesignsForEntry`, the design library (`addToDesignLibrary`, `removeFromDesignLibrary`, `setUsingDesign`, `getDesignLibraryForEntry`) |
| DAL (write) | `server/dal/implementations/VocabEntryDAL.ts` `updateIconLayout` | the `author` tri-state: id = force (no caller since 210), `null` = clear, omitted = self-attribute iff the layout changed; always clears `usingDesignOwnerId` |
| Service | `server/services/CommunityLayoutService.ts` | once-a-week vote guard delegation; `addDesign` / `removeDesign` / `getDesignLibraryForEntry` |
| Controller | `server/controllers/CommunityLayoutController.ts` | request parsing (exclude arrays, page clamp, language resolution) |
| Routes | `server/routes/communityRoutes.ts` (`/api/community/*`); wired in `server/dal/setup.ts` | |
| Types | `server/contracts/wire.ts` (`CommunityDesign`, `VotedDesignKey`, `VoteResult`, `UsingDesignLook`, `AddDesignResult`, `RemoveDesignResult`), re-exported by `server/types/community.ts` (it used to hold a drifted second copy) and client `src/types.ts` (+ `designKey`) | |
| Client | `src/features/community/` — `CommunityPage`, `CommunitySearchBar`, `CommunityFeedRow`, `CommunityDesignCard`, `CommunityDesignZoom`, `DesignLibraryKeys`, `DesignLibraryCycleKey`, `designLibraryState.ts`, `designVote.ts`, `VoteButton`, `CommunityCardView`, `communityApi.ts`, `communityStyles.ts` (§ Look) | |
| Client (shared) | `src/cardIcons/designLibraryApi.ts` (the `/designs/*` calls, also used by the editor), `src/cardIcons/cardLook.ts` (`resolveCardLook`, `designPreviewEntry`, `designLook`) | |
| Shared UI | `src/components/` — `MiniVocabCard`, `miniCardStock.ts`, `SearchField`, `DictionaryEntryRow`, `dictionarySearch/dictionarySearchField.ts`, `dictionarySearch/DictionaryResultParts.tsx` (`DictionaryResultSlab`); `features/flashcards/FlashcardsLearnPage/EipSheet` + `useEipTabs` (the header's eip); `src/hooks/useDictionarySearch.ts`, `useScrollStretch.ts`, `useDragScroll.ts` | the mini preview card, the search and the sliding rows (§ Look) |
| Entry/route | `src/features/deckTower/DeckTowerPage.tsx` → `menuItems`, `dashTo`, `towerExit` (the `community` key of td's menu row, opened with the dash), `src/routes/registry.ts` + `src/routes/routeMeta.ts` (`/community`, `footerTab: "deck"`) | |

The read-only design render (`CommunityCardView.tsx`) reuses the same `CardIconLayer` + cpcd
(`ForeignText`) plumbing as `MiniVocabCard`, sized small for the thumbnail and large for the zoom.

## API (server)

All `authenticateToken`. Feeds are **POST** so the growing exclude lists aren't bound by URL
length. `excludeAuthors`/`excludeKeys` are parallel arrays of already-shown `(authorUserId,
entryKey)` pairs (the no-duplicates contract) — keyed on the **author**, not the row owner, so once
a design has been shown every other user's copy of it is excluded from later pages too (`dupRank`
alone only dedupes *within* a page). The trade-off: a same-author/same-word row carrying a
genuinely different layout is also skipped on later pages. `language` defaults to the user's study
language.

| Method & path | Body | Returns |
|---|---|---|
| `POST /api/community/learningFeed` | `{ language?, excludeAuthors[], excludeKeys[], limit? }` | `{ designs: CommunityDesign[] }` |
| `POST /api/community/topFeed` | `{ language?, excludeAuthors[], excludeKeys[], limit? }` | `{ designs: CommunityDesign[] }` |
| `POST /api/community/entryFeed` | `{ entryKey, language?, excludeAuthors[], excludeKeys[], limit? }` | `{ designs: CommunityDesign[] }` |
| `GET  /api/community/myVotes` | — | `{ votes: VotedDesignKey[] }` |
| `POST /api/community/vote` | `{ ownerUserId, entryKey, language? }` | `{ result: 'recorded' \| 'already-voted' }` |
| `POST /api/community/unvote` | `{ ownerUserId, entryKey, language? }` | `{ removed: boolean }` (deletes this week's vote) |
| `POST /api/community/designs/add` | `{ ownerUserId, entryKey, language?, use? }` | `{ added: boolean, using: boolean }`. 400 for your own design, 404 when the design is gone or (`use`) you have no card for the word |
| `POST /api/community/designs/remove` | `{ ownerUserId, entryKey, language? }` | `{ removed: boolean, wasUsing: boolean }` (also unlinks your card) |
| `POST /api/community/designs/forEntry` | `{ entryKey, language? }` | `{ designs: CommunityDesign[] }`: your saved designs for the word, newest first, each with `available` (false = gone, look null) |

**Vote validation** (`CommunityLayoutService.vote`): self-votes are refused, `entryKey`
is capped at 64 characters, and **the design must still exist** — the service re-reads
`getDesignLayout(ownerUserId, entryKey, language)` and requires an advanced layout
before recording. `community_layout_votes` has FKs on both user columns but **none on
`entryKey`**, so nothing otherwise tied a vote to a real design and a hand-rolled POST
could inflate a tally for words the owner never laid out. `unvote` is length-checked
but deliberately *not* existence-checked: it is subtractive, and requiring the design
to survive would make a vote un-removable once its owner deleted the layout. See
[API_ABUSE_HARDENING.md](./API_ABUSE_HARDENING.md).

`limit` is clamped to `[1, 30]` (default 10). Feeds exclude the viewer's own rows
(`ve."userId" <> viewer`) **and** anything the viewer authored
(`COALESCE(ve.author, ve."userId") <> viewer`). Each `CommunityDesign` carries `authorUserId` +
`authorName` alongside `ownerUserId`/`ownerName`; the internal `dupRank` window value is stripped
in `normalize` and is never part of the API shape.

## Dependencies / cross-references

- Advanced layouts + the `iconLayout` jsonb: [CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md)
  (migration 82). Apply reuses its `PATCH …/icon-layout` service path
  (`VocabEntryService.updateIconLayout`).
- Add-to-library flow: `VocabEntryService.addToLibrary` (`server/services/VocabEntryService.ts`).
- Week boundary origin (wins/weeklies): `server/dal/implementations/WinsDAL.ts`,
  [STREAK_EXPIRATION_CRON.md](./STREAK_EXPIRATION_CRON.md).
- vet→det read plumbing: `server/dal/shared/vetTable.ts`, `server/dal/shared/dictJoin.ts`.
- Menu-hub drill-in archetype (NodePage) + floating-popup chrome:
  [UX_AND_NAVIGATION.md](./UX_AND_NAVIGATION.md), the writing-practice popup
  (`src/components/handwriting/PracticeWritingPopup.tsx`).
- Multi-language vet scoping: [MULTI_LANGUAGE_IMPLEMENTATION.md](./MULTI_LANGUAGE_IMPLEMENTATION.md).
