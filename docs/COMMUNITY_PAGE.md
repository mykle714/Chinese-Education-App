# Community Page — Shareable Advanced Card-Icon Layouts

> **Guest accounts** ([GUEST_MODE.md](./GUEST_MODE.md)): a guest browses, votes and saves designs, but its own designs never appear in a feed (`CommunityLayoutDAL`, the `owner` joins require `"claimedAt" IS NOT NULL`).

> Status: **implemented and switched ON** (again since 2026-12-07; off 2026-10-30 → 12-07), behind a
> feature flag (2026-09-19). Backed by migration 86 (`community_layout_votes`), migration 210
> (`design_library` + the vet `usingDesignOwnerId` link — § Design library & use mode), migration
> 214 (the vet `designedAt` stamp — the New row), the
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

1. **"Top designs this week"** — advanced layouts across all other users, ranked by this-week
   vote count (descending, stable `(ownerUserId, entryKey)` tiebreak). Designs with zero votes
   this week are still included; they sort to the bottom of the feed.
   (`CommunityLayoutDAL` → `getTopFeed`.)
2. **"New designs this week"** (owner 2026-12-10) — layouts **designed** since the viewer's
   week boundary (`WEEK_BOUNDARY`), newest first. "Designed" = the vet row's `designedAt`
   (migration 214, § Data model), which the editor's Save stamps when it writes a changed
   `iconLayout`. A design last saved before 2026-12-10 has no date and never appears here; a
   re-edited old design re-appears as new. (`CommunityLayoutDAL` → `getNewFeed`.)

Both are a page at a time (the client asks for 10 — `CommunityFeedRow` → `PAGE_SIZE`; the
server's default is 10, its cap 30 — `CommunityLayoutController` → `parsePaging`), and share
one query body (`CommunityLayoutDAL` → `getScopedFeed`).

**Word scope** — a toggle beside the search field (`CommunityWordScopeToggle` +
`useCommunityWordScope`, remembered per device under `community.wordScope`) sends
`scope: 'all' | 'mine'` (`CommunityFeedScope`, `server/contracts/wire.ts`) to both feeds. `mine`
keeps only words in the viewer's own deck: SORTED vet rows (`vetSortedClause` — never a lent
provisional card) in **any** utcm band, Mastered included (`CommunityLayoutDAL` →
`scopeClause`). The rows are keyed on the scope, so a flip reloads them from the first page.
The search's per-word rows ignore it — the learner named the word.

Until 2026-12-10 the first row was **"For words you're learning"**: a random page of designs
for the viewer's non-mastered words (core bar ≠ Mastered), with its own
`/api/community/learningFeed`. The owner replaced it with the New row and the scope toggle;
the endpoint was deleted with it.

All three kinds of row (Top, New, and search's per-word rows) share the same tap→zoom→vote/save
flow. (For part of 2026-12-07 the page was laid out like td's cards page — filter keys picking
one feed into a vertical grid, a card-size toggle — and was put back to these rows the same
day; only the mini preview card was kept. The card-size toggle came back on 2026-12-10, for the
rows — § Look.)

### Entry and Back (the dash, since 2026-12-07)

Code: `src/features/deckTower/DeckTowerPage.tsx` → `dashTo`, `towerExit`;
`src/features/community/CommunityPage.tsx` → `leave`; `src/components/NodePage.tsx`
`exitDash`, `backOnFooterTab`; [LEAF_NODE_PAGES.md](./LEAF_NODE_PAGES.md) § "The dash transition".

td's menu-row Community key opens the page with **the same dash as Add Cards → acp**: the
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

## Look (on the sky, since 2026-12-10)

Code: `src/features/community/communityStyles.ts` (`CommunityLook`, `COMMUNITY_PAPER`,
`communitySectionTitleSx`, `communitySkyTextSx`, `communityCreditSx`, `communityCaptionSx`,
`communityPlateSx`, `communityCellHeight`, `VOTED_HUE`, `ADD_DESIGN_HUE`, `USE_DESIGN_HUE`);
`src/features/community/CommunityPlateKey.tsx`; `src/theme/floatingPlate.ts` →
`floatingPlateSx`; `src/features/discover/useSkyGroundLook.tsx`;
`src/features/discover/sortTimeOfDay.ts` → `sortLookAt`; `src/features/discover/skyLabelType.ts`
→ `SKY_LABEL_TYPE_SX`; `src/features/deckTower/towerType.ts` → `TOWER_TYPE_SX`;
`src/components/GridCardSizeToggle.tsx`; `src/hooks/useGridCardSize.ts`;
`src/components/MiniVocabCard.tsx`; `src/hooks/useScrollStretch.ts`, `src/hooks/useDragScroll.ts`.

Community stands on **td's sky**, exactly as the Add Cards page does (owner 2026-12-10;
[SORT_CARDS_REQUIREMENTS.md](./SORT_CARDS_REQUIREMENTS.md) § 4.9): `CommunityPage` calls
`useSkyGroundLook()` once — the main world's weather sky by day, that sky turned to night with
the tower's stars and shooting stars after dark, blended through twilight like the tower (not
snapped like a Tier 2 page). Because the ground IS td's sky, the dash in from td's menu row
cruises through one colour, the same transition acp gets (§ Entry and Back). (2026-12-07 →
12-10 it was a Tier 2 page — `useTier2Look`, the Reader's pale sky tint / slate night; a first
try at the sky on 2026-12-07 was reverted the same day.)

The look (`CommunityLook`) has two halves, because the page paints on two grounds:
- **`sky`** (`SortLook`) — whatever sits straight on the sky: the ground, the feed titles, the
  designer names, the plain text lines, the card stock's cast shadow, the plates' shadows.
- **`paper`** (`COMMUNITY_PAPER`, the Tier 2 **day** look, pinned) — the surfaces that hold
  text: each search hit's dictionary slab and the zoom's toolbar panel. Paper at every hour
  (owner 2026-12-10), as the cards page's search field is.

- **Ground + header** — acp's ground chrome (`AddCardsPage` → `groundChrome`) minus
  `scrollable: false`: `surfaceColor={sky.ground}`, `backdrop` (the night sky),
  `headerTitleColor={sky.ink}`, the header in the tower's type (`wrapHeader` +
  `TOWER_TYPE_SX`). `useSkyGroundLook` also claims the status-bar strip and the slab footer's
  cast shadow for the sky. Back arrow kept. `FooterSpacer` closes the page.
- **Search row** — the **cards page's** search row ([DECK_TOWER.md](./DECK_TOWER.md) § "The
  cards page"): the small `SearchField` with a paper fill (`COLORS.background`) and 8px corners
  on its input root, and beside it the **word-scope toggle** (`CommunityWordScopeToggle`, the
  outlined button in `sky.ink`: a globe while all words show, `collections_bookmark` while only
  the viewer's deck does — § What it is → Word scope), then the **card-size toggle**
  (`GridCardSizeToggle`, the same skin) at the far right. On the page's 16px gutter (not the cards page's 28px column),
  so the field lines up with the rows.
- **Card size** — the toggle switches every row on the page between `regular` tiles and the
  cards page's `large` ones (`useGridCardSize("community.cardSize")`, remembered per device).
  `CommunityPage` owns it and hands `cardSize` to both feeds and to every search row.
- **Rows** — `CommunityFeedRow`: a section title (`communitySectionTitleSx`, `sky.ink`) over a
  strip that scrolls sideways (`touchAction: pan-x`, mouse drag via `useDragScroll`, the scroll
  stretch via `useScrollStretch`), 10 designs a page, the next page loaded by a trailing sentinel.
- **Cards** — each tile (`CommunityDesignCard`, at the page's card size) is td's mini preview
  card, `MiniVocabCard`, printed on td's **card stock** — the two-sided slab (owner 2026-12-07;
  `components/miniCardStock.ts` → `TOWER_CARD_STOCKS[size]`): cream rim, inset panel (a
  design's own `cardColor` fills the panel on an advanced layout), a wall down and to the
  right (4px; 6px at two per row — `STOCK_DEPTH`), a cast shadow in `sky.groundShadow` (set on each tile as `--tower-cards-ground-shadow`,
  so it follows the time of day), and the pushed-back press. No mastery strip.
  The name sits `cardToCreditPx(size)` under the face: the stock's whole overhang (wall + shadow
  reach + blur, `cardStockOverhangPx` — 10px regular, 15px large) plus a breath of 4px / 6px
  (`SHADOW_TO_CREDIT_PX`, ×1.5 like the stock), so 14px / 21px. (A flat 10px until 2026-12-10,
  which jammed the name against the regular shadow and into the large one.) The row's 20px gap
  (`CommunityFeedRow` → `FEED_TILE_GAP_PX`; 12px until 2026-12-10) spaces the tiles and clears
  the shadows sideways.
- **Designer name** — under the card, in acp's **"Used all the time"** tier-label type
  (`communityCreditSx` → `SKY_LABEL_TYPE_SX`: body size, semibold, sentence case, centred) in
  `sky.ink` — acp's "Rate each card 1–4" prompt colour (white by day; `sky.inkSoft` until 2026-12-10), one line with an ellipsis. No person glyph (owner 2026-12-10).
  Then the small vote plate and, under its shadow, the small **Add plate** (§ Interactions). The
  tile height is fixed (`communityCellHeight`, which counts each plate's shadow).
- **Loading / empty** — plain lines on the sky (`communitySkyTextSx`, `sky.inkSoft`):
  "Loading…" for a row's first page, a "…" at the row's end while the next loads, the row's
  empty hint, "Searching…" and "No results" — no spinners. Search-group dividers are a faint
  line of `sky.inkSoft`.
- **Keys = td's menu plates** — every key is a `CommunityPlateKey`: the floating plate of td's
  menu row (`theme/floatingPlate.ts`, shared with `TowerMenuRow` — thin face, 1px diagonal
  wall, a cast shadow detached below; the shadow's ink darkens with `sky.nightShare` on the night sky, and stays day-ink on the zoom's
  paper). Laid out inline (glyph, then label in the tower's type). Each key is a toggle, and the
  plate carries the state (owner 2026-12-10): **off = cream card stock** (`COLORS.cardFace`),
  floating; **on = the key's hue `mid` face**. No key latches: only the face carries the state
  (owner 2026-12-10; for a day an on key rested sunk).
  **The tap is a SQUISH, not a press** (owner 2026-12-10: "a single squish towards the middle
  and release", no change of depth): nothing moves while the finger is down; the tap squeezes
  the WHOLE key — face and cast shadow together, so it never moves toward its shadow — from its
  ends: **narrower and taller** at once (width ×0.6, height ×1.4 — `SQUISH_SCALE_X` /
  `SQUISH_SCALE_Y`, the first 35% of 300 ms; an even shrink was tried first) and releases it on
  the tower's pop curve, with a hint of overshoot (`floatingPlate.ts` →
  `playFloatingPlateSquish`; Web Animations on the button's `transform`; skipped under reduced
  motion). The key is drawn in two parts — a face span and a cast-shadow span behind it
  (`floatingPlateSquishParts`) — and does not use the snap press (`keycapPressSx`) or its
  delegate. td's menu row keeps the snap press. (Earlier on 2026-12-10: a "boing" that dipped
  toward the shadow — still read as a press — then a multi-swing jelly jiggle.)
  Small (26px, a lower float) under a card, large (36px, td's float) in the zoom. Under a
  **regular** tile the vote and Add keys are stacked; under a **large** tile (146px) they sit
  **side by side** on one line, vote left, Add right, 6px apart (`VOTE_BESIDE_ADD_PX`), in the
  `smallSnug` cut (8px sides instead of 10px) so "Added" beside a 3-digit vote count still fits
  (~139px with shadows) — `communityStyles` → `keysSideBySide`, which `communityCellHeight` also
  reads, so a large tile is one key row shorter (owner 2026-12-10). A key keeps its
  face while its request is in flight: it is LOCKED, not `disabled` — an enabled button marked
  `aria-disabled` that swallows its clicks and does not squish (`CommunityPlateKey` → `locked`).
  Disabling it on the tap left the browser's `:active` on it, which returned when the request
  ended, so the plate sprang up and then sank again (fixed 2026-12-10).
  - **Vote** — off = not voted; on = voted, `VOTED_HUE` (`blu`), the thumb filled.
  - **Add** (`DesignLibraryCycleKey`) — **Add** off (`bookmark_add`), **Added** on in
    `ADD_DESIGN_HUE` green (`check`), **Using** on in `USE_DESIGN_HUE` purple (`style`). One
    width in every state: all three labels share one grid cell, the idle two hidden, so the key
    is always as wide as its widest label (`CYCLE_LABELS`, owner 2026-12-10).
- **Zoom** — the dark scrim is unchanged; the enlarged card is the flp answer face (§ Interactions → Zoom); the toolbar is a flat **paper
  panel** (`communityPlateSx(paper)`: surface, `line` hairline, 18px radius) holding the
  designer's name (with its person glyph, in `paper.muted`) above three plates, in this order and
  wrapping when the phone is narrow: **Add to Designs** (green when on, "In Designs"),
  **Add to Design and use** (purple when on, "Using"; faded and inert until the viewer
  has the card, with a muted line under the keys saying so), then the vote plate. (Until
  migration 210: one green apply key plus an "Overwrite" confirm dialog — both gone, since
  linking never overwrites anything.)

Every colour comes from the sky look, the paper look, RAMP or COLORS. The sky's night values
are outside the colour framework by design (`sortTimeOfDay.ts` header).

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
  (`CommunityCardView.tsx`) is **the flp answer face, drawn exactly as td's card-view hero draws
  it** (owner 2026-12-10; `deckTower/cardView/TowerCardView` → `tower-card-view__hero-card`):
  `CardFaceSide` with `ChineseBlock` / `EnglishBlock` (`features/flashcards/card/CardFace`) on the
  Deck Tower card stock (`cardStockVars`), `CARD_SURFACE`'s radius and shadow, at the flp card's
  aspect (`CARD_BASE_WIDTH` × `CARD_BASE_HEIGHT`), 280px wide. It shows the design's whole look:
  icon arrangement, **text placement** (`textLayout`), text colours, and the card fill on an
  advanced layout. Pinyin is always shown, tone-coloured per the learner's flp setting
  (`useFlashcardLearnSettings` → `showPinyinColor`), as on the hero. No speaker or sense picker.
  (Until 2026-12-10 it copied the back face's geometry onto a plain box and ignored
  `textLayout`.)
  A toolbar PLATE below (§ Look) holds the designer's name over the two library keys + the vote key.
- **Thumbnail attribution + inline vote** — each feed thumbnail (`CommunityDesignCard.tsx`) shows
  the **author's name** (`authorName`, falling back to `ownerName` when the author's account is
  gone) and an inline **upvote button** below the preview, so a design can be voted without opening
  the zoom. The zoom credits the same name.
- **Upvote toggle** — the shared `VoteButton.tsx` (used by both the thumbnail and the zoom
  toolbar) is a **toggle**: tap to vote (`POST /vote`), tap again to unvote (`POST /unvote`), once
  per design per week. **The plate encodes state — cream = not voted, a blue pastel face =
  voted**; it springs back up after either tap (§ Look). Design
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
- **Tile Add key** (`DesignLibraryCycleKey.tsx`, owner 2026-12-07) — under each tile's vote key (beside it on a large tile),
  one key that **cycles** on each tap: **Add → Added** (`designs/add`, `use: false`), **Added →
  Using** (`designs/add`, `use: true`), **Using → Add** (`designs/remove`, which also unlinks the
  card). With no card for the word (`design.inLibrary` false) there is nothing to use, so
  **Added → Add**. Each step waits for the server (a library change can be refused, so no
  optimistic turn-on); a failure raises the `community-design-library` error banner. The state is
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
  removed), so a reopened zoom is current and using one design for a word turns the
  others' Using key off.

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

### `designedAt` column (migration 214)
`designedAt timestamptz` on **both** vet tables, NULL by default, no backfill. Written only by
`VocabEntryDAL.updateIconLayout`: `now()` when the saved `iconLayout` differs from the stored one
(`IS DISTINCT FROM`, the same change test as `author`'s self-attribution), unchanged on a re-save,
NULL when the layout is cleared. Read only by the New feed (`getNewFeed`), and stripped in
`normalize` — not part of `CommunityDesign`. The es column exists for schema parity only.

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
| Migration | `database/migrations/214-*.sql` | `designedAt` on both vet tables (the New feed) |
| Shared SQL | `server/dal/shared/weekBoundary.ts`, `advancedLayout.ts`, `usingDesign.ts` | `WEEK_BOUNDARY`, `IS_ADVANCED_LAYOUT` / `isAdvancedLayoutExpr(alias)` + JS `isAdvancedLayout`, `usingDesignSelect` (the live link in every card read) |
| DAL | `server/dal/implementations/CommunityLayoutDAL.ts` (`ICommunityLayoutDAL`) | feed reads (`getTopFeed` / `getNewFeed` over `getScopedFeed` + `scopeClause`, via `vetReadFrom` + `DICT_JOIN`), duplicate suppression (`AUTHOR_OF_VE`, `AUTHOR_JOIN`, `dupRank`, `excludeClause`), vote log, `getDesignLayout` (returns layout **+ author**), `getDesignsForEntry`, the design library (`addToDesignLibrary`, `removeFromDesignLibrary`, `setUsingDesign`, `getDesignLibraryForEntry`) |
| DAL (write) | `server/dal/implementations/VocabEntryDAL.ts` `updateIconLayout` | the `author` tri-state: id = force (no caller since 210), `null` = clear, omitted = self-attribute iff the layout changed; stamps `designedAt` iff the layout changed (NULL with it); always clears `usingDesignOwnerId` |
| Service | `server/services/CommunityLayoutService.ts` | once-a-week vote guard delegation; `addDesign` / `removeDesign` / `getDesignLibraryForEntry` |
| Controller | `server/controllers/CommunityLayoutController.ts` | request parsing (exclude arrays, page clamp, language resolution, `parseScope`) |
| Routes | `server/routes/communityRoutes.ts` (`/api/community/*`); wired in `server/dal/setup.ts` | |
| Types | `server/contracts/wire.ts` (`CommunityDesign`, `CommunityFeedScope`, `VotedDesignKey`, `VoteResult`, `UsingDesignLook`, `AddDesignResult`, `RemoveDesignResult`), re-exported by `server/types/community.ts` (it used to hold a drifted second copy) and client `src/types.ts` (+ `designKey`) | |
| Client | `src/features/community/` — `CommunityPage`, `CommunitySearchBar`, `CommunityWordScopeToggle` + `useCommunityWordScope`, `CommunityFeedRow`, `CommunityDesignCard`, `CommunityDesignZoom`, `CommunityPlateKey`, `DesignLibraryKeys`, `DesignLibraryCycleKey`, `designLibraryState.ts`, `designVote.ts`, `VoteButton`, `CommunityCardView`, `communityApi.ts`, `communityStyles.ts` (§ Look) | |
| Client (shared) | `src/cardIcons/designLibraryApi.ts` (the `/designs/*` calls, also used by the editor), `src/cardIcons/cardLook.ts` (`resolveCardLook`, `designPreviewEntry`, `designLook`) | |
| Shared UI | `src/components/` — `MiniVocabCard`, `miniCardStock.ts`, `SearchField`, `GridCardSizeToggle`, `DictionaryEntryRow`, `dictionarySearch/DictionaryResultParts.tsx` (`DictionaryResultSlab`); `features/flashcards/FlashcardsLearnPage/EipSheet` + `useEipTabs` (the header's eip); `src/hooks/useDictionarySearch.ts`, `useScrollStretch.ts`, `useDragScroll.ts` | the mini preview card, the search and the sliding rows (§ Look) |
| Entry/route | `src/features/deckTower/DeckTowerPage.tsx` → `menuItems`, `dashTo`, `towerExit` (the `community` key of td's menu row, opened with the dash), `src/routes/registry.ts` + `src/routes/routeMeta.ts` (`/community`, `footerTab: "deck"`) | |

The zoom's design render (`CommunityCardView.tsx`) is the flp answer face (`CardFaceSide`, as td's
card-view hero); the thumbnails are `MiniVocabCard` (§ Look).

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
| `POST /api/community/topFeed` | `{ language?, scope?, excludeAuthors[], excludeKeys[], limit? }` | `{ designs: CommunityDesign[] }` — `scope` `'mine'` = only the viewer's deck, anything else = all |
| `POST /api/community/newFeed` | `{ language?, scope?, excludeAuthors[], excludeKeys[], limit? }` | `{ designs: CommunityDesign[] }` — designed this week, newest first |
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
`authorName` alongside `ownerUserId`/`ownerName`; the internal `dupRank` window value (and the New feed's `designedAt`) is stripped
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
