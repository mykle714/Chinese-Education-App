# Card Library (the cards page's grid, filters, search and sort)

The learner's whole card library as a searchable, sortable, filterable grid of mini cards.
Its one host is the Deck Tower's **cards page** under each world's platform
([DECK_TOWER.md](./DECK_TOWER.md) § "The cards page" — the page's layout, the filter keys'
look, and its own scroller as page 1 of td's pager — § "Scrolling: two pages" — live there). This doc covers the data and
the shared components the page is built from.

Parent: [DECK_TOWER.md](./DECK_TOWER.md).

| Layer | File → symbol | Role |
|---|---|---|
| Feature hook | `src/features/flashcards/useCardLibrary.ts` → `useCardLibrary(lens, refreshKey)`, `CardsFilter`, `CardLibraryState` | The library through one mastery lens: filter, search, sort, the filter keys' figures. `refreshKey` (bumped by `features/deckTower/cardView/useTowerCardView` each time td's card view closes) re-reads the library and the key figures quietly |
| Feature data | `src/features/flashcards/cardLibrary.ts` → `loadCardLibrary`, `peekCardLibrary`, `libraryKey` | The `all` collection, loaded once and shared across world remounts |
| Feature module | `src/features/flashcards/builtinCollections.ts` → `lensCollectionEntries`, `builtinCollectionCount`, `BuiltinCollectionEntry` | The lens's two built-in collections and their figures |
| Feature module | `src/features/flashcards/collectionRef.ts` → `CollectionRef`, `collectionTitle`, `builtinCollectionId` | The client-side name of a collection. (The `?world=` lens URL param — `withLens` / `lensFromSearch` / `LENS_PARAM` — was deleted 2026-11-23 with the routed cdp; td's card view takes its world as a prop) |
| Feature component | `src/features/flashcards/CollectionSortControl.tsx` → `CollectionSortControl` | The sort trigger + menu |
| Shared component | `src/components/SearchField.tsx` → `SearchField` | Every search box in the app |
| Shared component | `src/components/MiniVocabCardGrid.tsx`, `MiniVocabCard.tsx`, `MiniCard.tsx`, `miniCardFace.ts` | The grid and the mini card |
| Utility | `src/utils/vocabSort.ts` → `sortVocabEntries`, `sortBundles`, `sortLabel`, `masteryLowestKey`; `src/utils/vocabSearch.ts` → `filterVocabEntries` | Orderings and the search filter |
| Client API | `src/api/collections.ts` → `fetchCollectionCards` | `GET /api/onDeck/collectionCards?collection=<id>` |
| Server | `server/routes/onDeckRoutes.ts`; `OnDeckVocabController.getCollectionCards` / `getMasteredCounts` / `getCategoryCounts`; `OnDeckVocabService.getBuiltinCollectionCards` / `getMasteredCountsByWorld` / `getCategoryCounts`; `server/dal/shared/vetTable.ts` → `BUILTIN_COLLECTION_IDS`, `parseBuiltinCollectionId`, `builtinCollectionClause`, `unmasteredBarClause`, `masteredBarClause`; `server/contracts/wire.ts` → `ALL_COLLECTION_ID`, `MASTERED_COLLECTION_IDS`, `masteredCollectionWorld`, `LEARN_NOW_COLLECTION_IDS`, `learnNowCollectionWorld` | The built-in collection reads and the count endpoints |

---

## Built-in collections

`builtinCollections.ts`, `collectionRef.ts`, `vetTable.ts`, `wire.ts`.

A **built-in collection** is a server-defined set of the learner's sorted cards, named by a
wire id (`CollectionRef` on the client). There are three ideas:

| Collection | Wire id(s) | What it holds |
|---|---|---|
| **All** | `all` (`ALL_COLLECTION_ID`) | every sorted card, mastered or not — the one bar-independent set. The library `cardLibrary.ts` loads |
| **Learning** | `learn-now`, `learn-now-reading`, `learn-now-writing` (`LEARN_NOW_COLLECTION_IDS`) | every sorted card whose named bar is unfinished |
| **Mastered** | `mastered`, `mastered-reading`, `mastered-writing` (`MASTERED_COLLECTION_IDS`) | the cards finished in one bar |

Learning and Mastered are **per bar**, and each Learning set is the exact complement of
its bar's Mastered set (`unmasteredBarClause` vs `masteredBarClause`), so the two always
partition that bar's library. The ids keep the old `learn-now` spelling (a wire value —
see CLAUDE.md § Terminology).

`lensCollectionEntries(lens)` gives one lens's two sets, Learning then Mastered — the
cards page's two filter keys. There is no **All** entry: the unfiltered grid already is
the whole library. The per-band collections (Unfamiliar / Target / Comfortable) do not
exist: a utcm band is a property of one card's progress, not a set a learner studies.

The client filters the loaded `all` library locally (`useCardLibrary` → `cardsFilter`,
using `barCategory` against the lens bar); `GET /api/onDeck/collectionCards` is called
only for `all`.

## What the library read returns

`OnDeckVocabDAL.findBuiltinCollectionCards`, `server/dal/shared/dictJoin.ts` →
`DICT_LIST_COLS`, `OnDeckVocabService.getBuiltinCollectionCards`.

`GET /api/onDeck/collectionCards` has no paging, so its rows carry only what a list needs:
the whole vet row, `DICT_LIST_COLS` (pronunciation, definition, `definitionClusters`,
`iconId`, `frequencyScore` and small scalars), `writingMastery`, the design in use and the
category. It leaves out `exampleSentences`, `longDefinition`, `longDefinitionCitations`,
`breakdown`, `breakdownElaboration` and `synonyms`, and does not run the enrichment
pipeline. `TowerCardView` shows the grid's row at once, then fetches the full entry from
`/api/vocabEntries/:id`; its eip stays locked until that arrives.

A list surface that needs a new dictionary field adds it to `DICT_LIST_COLS`, after
checking its size. `typedMarkHistory` is the largest column left in the payload.

## Counts

`builtinCollectionCount(ref, categoryCounts, masteredCounts)` derives each figure from the
two count hooks the page already loads — no third endpoint:

| Figure | Source |
|---|---|
| All | `useCategoryCounts` — the four bands summed |
| Learning | `useCategoryCounts` — Unfamiliar + Target + Comfortable, mirroring the collection's own SQL. `useCardLibrary` fetches the band counts **per lens** (`?world=` on `GET /api/onDeck/categoryCounts`), so the bands are read off the same bar |
| Mastered | `GET /api/onDeck/masteredCounts` (`useMasteredCounts`) — that bar's total |

`masteredCounts` stays separate from `categoryCounts`: one answers "how many cards in each
band of one bar", the other "how many Mastered in each bar". Both are fetched whatever the
goals.

⚠️ These Learning figures count **every non-mastered card, cooling or not** — not the
Deck Tower's Learning tower, which counts off-cooldown cards in all four bands. td shows
both on purpose (CLAUDE.md § Terminology).

## The mini card

`src/components/MiniCard.tsx` (`MiniCard`, `MiniCardFrequencyBadge`), `miniCardFace.ts`
(`miniCardFaceSx`, `MINI_CARD_RING`, `MINI_CARD_WIDTH` / `HEIGHT` / `RADIUS`, and the
contents' geometry: `MINI_CARD_CONTENT_LAYOUT`, `MINI_CARD_BAR_STRIP`, `DEFINITION_*`,
`miniCardDefinitionBottom`, `miniCardWordFit`).

The 92×132 tile is the app's one mini preview card. `MiniVocabCard` (the library grid),
`ChallengeWordCard` (a challenge word set) and
acp's `DraggableCard` (`AddCardsPage.tsx`) all render it. `MiniCard` owns the tile
(size, radius, fill, hairline inset ring, elevation, offscreen containment, staggered
pop-in) and its contents: icon slot, word (`ForeignText`), 2-line definition and the
optional mastery strip. Wrappers pass plain display values plus `children` overlays
(corner badges, action buttons). The **mastery strip is opt-in** (`masteryBar`; only
`MiniVocabCard` passes it); omitting it gives the strip's height back to the definition.

**The headword is bold everywhere — synthesised.** The card is set in `FONTS.cjk` (975 Maru
SC), which ships a single weight, and `src/index.css` sets `font-synthesis: none` on `:root`.
So `miniCardFaceSx` sets `fontSynthesis: "weight"` on the face itself, and `MiniCardSvg` →
`fontProps` does the same on each SVG `<text>`. Without it, `ForeignText bold` renders
regular. Before this rule, the word was bold only on td's cards page, which picked it up from
the tower stage's `TOWER_TYPE_SX` (`src/features/deckTower/towerType.ts`). acp's dock, the bin
decks, the sort offer and challenge cards drew it thin. The face carries the setting so that a
card never depends on its host page.

### The big preview face (`large`, 146×210)

`miniCardFace.ts` → `MINI_CARD_DIMENSIONS.large`, `MINI_CARD_LARGE_WIDTH`,
`MINI_CARD_CONTENT_LAYOUT.large`, `LARGE_WORD_SIZE`. A third geometry of the same card
(added 2026-11-29), a genuine re-layout like `compact`, never a CSS scale. Its width is
exactly what lets two cards share a row of the 364px card grid (`MiniVocabCardGrid`:
2 × 146 + 16 gap + 2 × 28 padding = 364). Used by:

- **td's cards page in its 2-per-row setting** (DECK_TOWER.md § "The cards page" → the
  card-size toggle): `MiniVocabCardGrid cardSize="large"` lays out 2 per row
  (`CARDS_PER_ROW`) at the large row height (reservation and windowing follow), and
  `MiniVocabCard size` forwards it. The tower stock is built per size
  (`src/components/miniCardStock.ts` → `TOWER_CARD_STOCKS`, the panel's thickness following the
  face size); the card view's zoom ghost picks its size from the
  tapped tile's measured width (`TowerCardView` → `ghostSize`).
- **acp's single-card pack** (SORT_CARDS_REQUIREMENTS.md § 4.5 "Single-card pack").

| | regular | large |
|---|---|---|
| Body width | 76px (8px sides) | 120px (13px sides) |
| Icon | 26px at y 14 | 44px at y 26 |
| Word | cpcd `xs`, from y 46 | cpcd **`sm`** for every word, from y 86 |
| Definition | `SIZE.body` → caption → micro | `SIZE.subtitle` → bodyLg → body |

- **One word size.** `sm` is the largest cpcd size that fits **four** characters in the
  120px body (6 + 4 × 26 = 110px; `smd` would need 145px) — user decision 2026-11-29. So a
  multi-card pack's enlarged `smd` word (SORT_CARDS_REQUIREMENTS.md § 4.5) is set LARGER
  than the big preview's. 5+ characters wrap on balanced lines with the icon dropped, the
  same rule as the compact face (`balancedWordFit`).
- **Chrome scales with the face.** The corner radius (`MINI_CARD_RADIUS_PX`) and the
  mastery strip (`MINI_CARD_BAR_STRIP`: height, side inset, bottom offset, gap above the
  definition) are per-size records; `large` is the regular value × `LARGE_FACE_SCALE`
  (146 / 92 ≈ 1.59): radius ≈ 12.7px, strip ≈ 5.6px tall and ≈ 85.7px long (centred),
  ≈ 15.9px from the bottom (the regular strip is 54px long — ~70% of the card's old
  76px full-width strip — centred, 10px up). `miniCardDefinitionBottom(hasStrip, size)` follows, so the gloss keeps its
  proportional clearance; a card without a strip anchors its gloss at `DEFINITION_FLOOR`
  (8px, scaled on `large`) instead. The compact face keeps the regular chrome.

### The micro face (`micro`, 74×106)

`miniCardFace.ts` → `MINI_CARD_DIMENSIONS.micro`, `MICRO_CARD_MAX_CHARS`, `MICRO_WORD_SIZE`.
A word and its gloss with no icon slot, sized to hold a **two-character** `sm` cpcd (58px in
a 62px body) and a two-line `SIZE.caption` gloss (→ micro), at the family's ~0.70 ratio. The
gloss is centred vertically in the band between the word (`definitionTop`) and the face's
bottom anchor (`DEFINITION_FLOOR`, or above the strip), so a one-line gloss sits mid-band and a
two-line one fills it (`MiniCard` → `wrapDefinitionBand`, 2026-12-21); the other faces keep the
bottom anchor. Two characters is the cap: the
caller puts longer words on another size (one that slips through is set at `xxs` and wrapped).
Regular chrome: 8px corner, 4px stock wall. **No caller since 2026-12-22**: its one caller,
the writing flp's "Used in" popover (also the only user of `MiniCard maskChar`), was removed
(WRITING_PRACTICE_REWORK.md § 3b). acp excludes it from its pack sizes (`AddCardsPage` → `PackCardSize`).

### Long words on the mini card

`miniCardFace.ts` → `miniCardWordFit` (`MINI_CARD_SMALL_WORD_MIN_CHARS`), read by both
`MiniCard` and `miniCardSvgLayout.ts` → `layoutMiniCardSvg`; the `xxs` row of the size tables
in `cpcdLayout.ts`. Applies to the **compact (78×112) face only** — in practice the acp dock's
4-card packs on a phone. The regular 92×132 face is unchanged (`xs`, 4 characters fit its
76px body exactly; 5+ wrap greedily with the icon kept). Chinese only (a Latin-script
headword keeps ForeignText's plain-text path).

| Word (compact face) | cpcd size | Lines | Icon | Top |
|---|---|---|---|---|
| 1–3 characters | `xs` (22px columns, 18px pitch) | 1 | shown | `keyTop` |
| 4 characters | `xxs` (18px columns, −3 overlap → 15px pitch, 63px wide) | 1 | shown | `keyTop` |
| 5+ characters | `xxs` | balanced wrap | **dropped** | the icon slot's `iconTop` |

- **Why.** At `xs` a 4-character word is 76px, 10px over the compact face's 66px body, so
  idioms wrapped 3 + 1. `xxs` fits four (`capacity` = 4).
- **Balanced lines** are arithmetic, not CSS `text-wrap: balance` (which the SVG twin could not
  mirror): `lines = ceil(n / capacity)`, `perLine = ceil(n / lines)`, and the row is capped at
  `perLine` cells (`MiniCardWordFit.maxWidth`, on `MiniCard`'s `.mini-card__entry-key-measure`
  box) so the greedy wrap lands on 5 → 3+2, 6 → 3+3, 7 → 4+3, 9 → 3+3+3.
- **Room.** A wrapped compact `xxs` line is ~31px; two lines from `iconTop` (11) end at ~72px,
  clear of the two-line definition. A 9+ character word needs three lines and can reach the
  definition — rare, accepted.
- Long pinyin at `xxs` (8px on a 15px pitch) relies on the shared collision solver
  (CPCD_PINYIN_SHIFT.md) and may spread slightly past the glyphs.

### Long words in the definition

`miniCardFace.ts` → `miniCardDefinitionFontSize` (and the `definitionStepDownSizes` field of
`MINI_CARD_CONTENT_LAYOUT`), read by `MiniCard` (measured with `canvasText.ts` →
`measureAdvance`, re-measured on `useFontLoadEpoch`) and by `miniCardSvgLayout.ts` →
`layoutMiniCardSvg` (through its injected `TextMeasurer`), so both faces pick the same size.

The dd wraps only at spaces and after hyphens, so one word wider than the body (76px
regular, 66px compact) has no break point and is clipped by the line clamp's
`overflow: hidden`. When **any** word of the gloss overflows at the face's normal size, the
**whole** gloss steps down the type scale to the first size at which every word fits:

| Face | Normal | Step-down sizes, in order | Body |
|---|---|---|---|
| regular 92×132 | `SIZE.body` (14px) | `SIZE.caption` (12px) → `SIZE.micro` (11px) | 76px |
| compact 78×112 | `SIZE.caption` (12px) | `SIZE.micro` (11px) | 66px |

- **Type-scale tokens only** (user decisions 2026-11-20: one step at first, then a second step
  for the regular face). `SIZE.micro` is the smallest token, so the compact face has one step.
  A word still too wide at the last step stays clipped rather than going to an off-scale size.
  Shortening such glosses at write time (the short-gloss steps in DEFINITION_MAPPING.md § 3)
  is the intended follow-up.
- **Scale, 2026-11-20, 975 Maru SC, discoverable zh default dds (a moving subset):** the
  regular face steps down on ~5.4% of cards (narrowest trigger: *commission*, 76px; *independent*
  is 81px); ~1.3% need the second step to 11px, and ~0.5% (132) still clip there
  (*telecommunications*, *professionalization*, *methamphetamine*). The compact face steps
  down on ~4.8% and ~2.2% still clip at 11px.
- The break rule (space, or a hyphen followed by a non-space) is `miniCardSvgLayout.ts` →
  `tokenize`'s. Chrome also breaks after `/`, which neither twin models, so a slashed gloss
  (`and/or`) may step down when the HTML face would not have clipped it.

**Its SVG twin.** `MiniCardSvg` (`src/components/MiniCardSvg.tsx`) draws the same face —
tile, ring, icon, cpcd word, two-line gloss — as native SVG, for the acp's iso deck tops
(`SortBins.tsx` → `DeckFace`), where WebKit mis-paints HTML inside a transformed
`<foreignObject>`. It places the contents by hand (`miniCardSvgLayout.ts` →
`layoutMiniCardSvg`) from `miniCardFace.ts`'s geometry and `cpcdLayout.ts`'s cpcd tables and
pinyin solver — the numbers `MiniCard` and `CPCDRow` render with — so changing those reaches
both. Changing anything else about the card's contents (a new element, a new style) must be
mirrored in `miniCardSvgLayout.ts`. It does not draw the mastery strip, icon layers or overlays.

The library grid prints the card on the Deck Tower's card stock (`MiniVocabCardGrid`
`cardStock` → `MiniVocabCard` `stock`); see DECK_TOWER.md § "The cards page".

⚠️ The ring is an INSET box-shadow, never a `border`: every element on the face is
absolutely positioned against the card box, and a real border would shift all of it by 1px.

## Why the card grid is windowed

`src/components/MiniVocabCardGrid.tsx` (`WINDOW_MIN_ITEMS`, `WINDOW_OVERSCAN_PX`,
`CASCADE_LIMIT`, the two spacers), `src/hooks/useWindowedRows.ts` (`useWindowedRows`,
`computeRowWindow`, `seedWindow`, `scrollParentOf`), `src/hooks/useIncrementalList.ts`,
`MiniVocabCard.tsx` (`memo`, `contentVisibility`), `src/__tests__/windowedRows.test.ts`.

The grid holds the learner's **entire** library, mastered cards included (470 on the large
test account). Four mechanisms, each doing a different job:

| Mechanism | What it removes | What it does NOT do |
|---|---|---|
| `memo` on `MiniVocabCard` + stable `onCardClick` (`(entry, element)` — the tapped tile rides along so td's card view can zoom from it) | Re-rendering every card when unrelated page state changes | Nothing about the first mount |
| `content-visibility: auto` + `contain-intrinsic-size` | Layout and paint for offscreen cards | React still creates every element |
| `useIncrementalList` (the paced reveal) | The mount landing in ONE commit | Bound the total; past `CASCADE_LIMIT` (15) it stops pacing |
| `useWindowedRows` (windowing) | The rows themselves — only ~20 cards exist at a time | Apply to `renderCard` callers |

`CASCADE_LIMIT` returns everything past card 15 to a single commit; windowing is what makes
that safe (the commit is large in entries but small in rows). **Neither can be removed on
the assumption that the other covers it.**

- **Measured against the nearest scrollable ancestor**, not the viewport; rAF-coalesced,
  scroll listener on `window` with `capture: true`, a `ResizeObserver` for the scroller's
  height.
- **Spacers.** Rows outside the window are two full-width spacers, each
  `rows × (cardHeight + gap) − gap` tall (the container's own gap supplies the inner
  separation). The invariant is unit-tested in `windowedRows.test.ts`; get it wrong and
  the scroll jumps as rows enter the window.
- **The gap must stay constant** (`ROW_GAP_PX`): nothing may animate the container's
  `gap`, which is why the grid's scroll stretch moves rows with `translate3d`
  ([UX_AND_NAVIGATION.md](./UX_AND_NAVIGATION.md) § "Scroll stretch").
- **Off below `WINDOW_MIN_ITEMS` (45)**, and **off for `renderCard` callers** (the challenge
  pages): spacer arithmetic is valid only on a fixed lattice. A new `renderCard` caller with
  an unbounded list must page or window itself.
- **Search** runs the term through `useDeferredValue` (`useCardLibrary`) before
  `filterVocabEntries`, so the caret never stalls. A new result is a new array, which
  restarts the reveal cascade — accepted as "results arriving".
- **A filter change remounts the grid** (`TowerCardsPage` keys `MiniVocabCardGrid` on
  `cardsFilter`), so every card replays its entrance; search does not remount (narrowing a
  set is not switching sets).

## Search field

`src/components/SearchField.tsx` → `SearchField`.

Every search box in the app is this one component: magnifier, conditional clear button,
`fullWidth`, density→icon-size pairing, focus-after-clear. Call sites: `TowerCardsPage`,
`DictionaryPage`, `DictionaryWordSearch`, `CommunitySearchBar`, `IconPickerDialog`.

- **`endAction`** renders a filter/sort control **inside** the trailing adornment, right of
  the clear button. The adornment renders whenever there is a term **or** an `endAction`,
  so the control does not vanish when the field empties. The cards page passes
  `CollectionSortControl`.
- `onChange` receives the **string**. `onClear` defaults to `onChange("")`; pass it only
  where clearing means more (the dictionary search's `clearSearch` also drops results).
- No data access: debouncing and querying stay with the host.

## Sort by

`src/utils/vocabSort.ts` (+ `src/__tests__/vocabSort.test.ts`),
`src/features/flashcards/CollectionSortControl.tsx`, `server/contracts/cooldown.ts`
(`barCooldownRemainingMs`), `src/utils/definitionUtils.ts` (`resolveDisplayDefinition`,
`resolveDisplayPronunciation`), `server/contracts/mastery.ts` (`barProgressBarHeight`,
`activeWorlds`).

`CollectionSortControl` is a bare `SwapVertIcon` trigger in the search field's
`endAction`; the active ordering is in its `aria-label` / tooltip (`Sort: <label>`,
`sortLabel`), not printed on screen. It owns the picker only — the host
(`useCardLibrary`) holds the key and applies it with `sortVocabEntries`.

**The menu is a list of bundles** (`SortBundle` / `sortBundles(language, goals, lens)`):
each row names a dimension and carries both directions as toggles (a `Box` with a MUI
`ToggleButtonGroup`, deliberately not a `MenuItem`).

| Row | Directions → keys | Orders on |
|---|---|---|
| Date added | Newest `recent` · Oldest `oldest` | `vet.createdAt` |
| Pinyin / Word | A–Z `alphaPronunciation` · Z–A `alphaPronunciationDesc` | tone-insensitive display pinyin (`entryKey` when none); "Word (A–Z)" for Spanish |
| Definition | A–Z `alphaDefinition` · Z–A `alphaDefinitionDesc` | the dd |
| Cooldown *(per bar)* | Shortest `cooldownReady*` · Longest `cooldownLongest*` | that bar's cooldown remaining (`barCooldownRemainingMs`) |
| Mastery *(per bar)* | Highest `mastery*Desc` · Lowest `mastery*Asc` | that bar's pbh (`barProgressBarHeight`) |

- **Opens on the lens bar's Mastery · Lowest** (`masteryLowestKey(lens)`) in every world:
  the page is the whole library and the errand is "what should I work on". Per visit, not
  persisted.
- **Per-bar rows are goal-gated** (`activeWorlds(goals)`; `MASTERY_KEY_WORLD`,
  `COOLDOWN_KEY_WORLD`). Under a skill lens only that bar's rows are offered and labels lose
  their qualifier. The core bar is never named "(Know)".
- **`allowPerSkillBars`** (the one visibility gate) hides reading/writing rows under the
  **core** lens; the main world's page passes `false`. Inert under a skill lens. It filters
  on the bundle's `world` tag, not its id.
- **`sortVocabEntries` takes no goals and no lens** — every key names its bar.
- **Client-side**: the whole library is one response, and every key is computable from the
  row; the alphabetical keys are sense-aware (a card files under what its face shows).
- **Cooldown 0 means "ready"**, not "no date" — a never-studied card leads Shortest.
  `sortVocabEntries` takes `now` once per sort; the list does not tick.
- **Missing timestamps sink to the bottom in both directions** (`DATE_KEYS`).
- ⚠️ No *Date mastered* row: `masteredAt` was not backfillable before migration 142, so
  most of a library would sink. The stamp is still stored (`masteredAtForBar` in
  `src/utils/masteryCompute.ts`), but since 2026-11-23 no client surface reads it: the routed
  cdp's mastery window that did was replaced by td's card view's `TowerMasteryPanel`, which
  does not.

See [MASTERY_REWORK.md](./MASTERY_REWORK.md) § Three bars for the bars themselves.
