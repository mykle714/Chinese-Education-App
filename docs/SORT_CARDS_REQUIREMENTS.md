# Add Cards (Discover) — Feature Requirements

This document defines **what** the Add Cards flow must do and **why**. It is a
requirements document, not a design — it intentionally avoids prescribing *how* the
behavior is achieved (data structures, leveling mechanics, etc. are solution choices
made elsewhere). For where the flow lives in navigation, see
[DISCOVER_FLOW.md](./DISCOVER_FLOW.md).

---

## 1. Purpose

Add Cards lets a user **build their library by triaging dictionary cards one at a
time**. The user is shown a single word card and decides what to do with it. Over a
session they pull the cards they want to learn into their library and set aside the
rest.

The flow is **primarily for a new user** — someone whose skill level the system does
**not yet know**. Its job is two-fold:

1. **Serve well-matched cards** so the user stays engaged.
2. **Learn the user's level** from how they sort, and continuously refine the cards
   it serves.

---

## 2. Why difficulty matching matters

A user's tolerance for mismatch is **asymmetric**:

| Cards shown | Novice user | Advanced user |
| --- | --- | --- |
| Too **easy** | Fine / reassuring | Mildly bored, but tolerant of a few |
| Too **hard** | **Demoralized — will quit** | Fine |

This asymmetry drives the core requirement:

- **Start at the lowest level.** Every user begins at the easiest level for that
  language. A novice will abandon the flow if hit with hard cards; an advanced user
  will patiently sort through a few easy ones. Easy-first is the safe default for an
  unknown user.
- **Never overshoot above the user's actual level.** Elevating the estimate past what
  the user actually knows is the failure mode to avoid above all others — once that
  happens, the user stops seeing cards at their real level and the flow can't recover
  on its own (§6.1 downgrade is the recovery path, but overshoot should be avoided in
  the first place, not relied on to be corrected after the fact).
- **Don't leave an advanced user stranded at a low level.** The estimate must climb
  fast enough that a genuinely advanced user reaches their real level in a reasonable
  number of sorts, not linger at the bottom for an extended session.

---

## 3. Per-language levels

- A user's skill level is **tracked independently per language**. A master of Chinese
  may be a complete novice in Spanish.
- Everything in this document (starting level, adaptation, matching) applies **within
  a single language** and must not leak across languages.

---

## 4. Core interaction requirements

### 4.1 One pack at a time
- The on-deck unit is a **sort pack**: **up to 4 cards** to sort (see §4.5), not a
  single bare card. No sentence is shown in this flow.
- The user sorts each card in the pack independently into one of the destinations
  (see §5). When **every** card in the pack has been sorted (or the pack is skipped),
  the next pack appears.
- **Pack entrance.** A pack landing on deck (first load, a level switch, or the next
  pack replacing a finished/skipped one) runs in on a **sideways conveyor** (since
  2026-10-29; it used to slide up from the bottom of the screen): each card's well
  **slides in from past the right edge** (`translateX(100vw)` → 0, `DOCK_SLIDE_MS`
  520 ms, ease-out), and the slot's **info labels** — the tier tag row above and the
  action row below — **fade in** (`LABEL_FADE_MS`) as the card arrives (from 70% of its
  slide). Every card travels the same 100vw, so they move at one speed. The slots are
  staggered 60 ms apart **in slot order, leftmost first**. A card
  put back by **Undo** (§4.6) inside the on-deck pack instead does a small 24 px rise +
  fade, so Undo reads as "put back" rather than as new content; a pack brought back by
  Undo plays the conveyor backwards (see "Undo across packs" below). The slot's transform is cleared to `none` at
  rest (fill mode `backwards`) so it doesn't form a stacking context that would trap a dragged card's
  z-index under its neighbours.
  *Code:* `src/features/discover/AddCardsPage.tsx` → `EnteringCardSlot`,
  `SlotEntrance`, `dockInKeyframes`, `labelFadeInKeyframes`, `SLOT_LABELS`,
  `DOCK_STAGGER_STEP_MS`, `dockDelays`, `undoRestore`.
- **Chrome entrance.** When the sort view mounts, the page's static chrome slides in
  with the cards' motion — the same 100vw screen distance, `DOCK_SLIDE_MS` and easing
  (one `dockSlideIn(delayMs, frames)` value shared with the card wells):
  - **Each platform separately, from the left** (`binInFromLeftKeyframes`): the right
    platform leads at 0 ms (it has the farthest to go, the mirror of the cards'
    leftmost-first), the left one 60 ms behind. The platforms live inside the bins' SVG,
    where a CSS px is a scaled user unit, so SortBins publishes
    `--sort-bins-units-per-px` (`useUnitsPerScreenPx`, from `getScreenCTM`, kept current
    by a ResizeObserver) and the keyframes multiply 100vw by it — each platform travels
    exactly one screen width on screen. The animated element is a dedicated
    `.sort-bins__bin-slot--<index>` group: a CSS transform on the outer group would
    replace its `transform` attribute, and the bin's own group owns the active-scale
    transform.
  - **The toolbar** (undo · skip) from the right (`dockInKeyframes`), 60 ms
    behind the first card.

  It plays once per mount; packs that land later don't replay it. Off under
  `prefers-reduced-motion`. Same `backwards` fill as the cards, so no transform lingers
  at rest. Bin drop rects are snapshotted at drag start (`snapshotBucketRects`), so a
  drag can't pick up a mid-slide rect unless it starts within the first ~0.6 s.
  *Code:* `src/features/discover/AddCardsPage.tsx` → `dockSlideIn`,
  `binInFromLeftKeyframes`, `CHROME_ENTRANCE_SX`, `BinsArea` / `SortToolbar` sx;
  `src/features/discover/SortBins.tsx` → `useUnitsPerScreenPx`, `.sort-bins__bin-slot`.
- **Pack exit.** When a pack advances, its cards (empty wells, any locked "sorted!"
  cards) **slide off to the left** (`translateX(-100vw)`, ease-in — the belt runs right
  → left) while its info labels (tier tags, action rows) **fade out in place**. The
  overlay is dropped after `PACK_EXIT_MS` by a timer keyed on `exitId`.
  The new pack's entrance **waits for the exit to finish** (`dockDelays` adds
  `PACK_EXIT_MS`). The two motions are sequential, not overlapped. A pack completed by a
  **drop** starts its exit on release, alongside the bin's place animation (§5.3
  "A drop despawns the card"); only the replenish request waits for the sort POST
  (`advancePack`'s `afterSorted`), which keeps `/next-pack` from re-serving the pack. The
  leaving slots are an inert copy rendered in `PackExitClip`. That clip is absolutely
  positioned over `OnDeckSection` with `overflow: hidden`, and clips only the overlay:
  the section itself stays overflow-visible so dragged cards still reach the
  bins. The exit plays only when a replacement pack is already buffered. With an
  empty buffer the page shows its spinner instead, and a deferred exit would play
  late. Undo clears a pack that is still leaving. Under `prefers-reduced-motion` there
  is no exit and no entrance.
  *Code:* `AddCardsPage.tsx` → `leavingPack`, `advancePack`, `PackExitClip`,
  `packExitKeyframes`, `labelFadeOutKeyframes`, `PACK_EXIT_MS`, `cardsRowRef`.
- **Undo across packs.** When Undo reaches back into the PREVIOUS pack, the conveyor runs
  **backwards** (since 2026-10-29). First the on-deck pack **un-docks**, which is its
  entrance reversed: its labels fade out, and each card slides back off to the **right**
  (`translateX(100vw)`, the dock's ease-out mirrored into an ease-in), **rightmost first**,
  60 ms apart. This is the same `leavingPack` overlay with `direction: "right"`, held for
  `undoExitMs(cardCount)`. Then the previous pack **returns**, which is its exit
  reversed: its cards slide in from the **left** over `PACK_EXIT_MS` and its labels fade
  in as they arrive (`EnteringCardSlot` entrance `"return"`, delayed by the un-dock's
  length). The undone card is back in its slot as the pack returns, while its bin plays
  the stack animation backwards (§5.3). The un-docked pack stays buffered right behind
  the returned one. Under reduced motion, the packs simply swap.
  *Code:* `AddCardsPage.tsx` → `handleUndo`, `restoreActionLocally`, `undoRestore`, `undoExitMs`,
  `packUnDockKeyframes`, `packReturnKeyframes`, `EnteringCardSlot`.

### 4.2 The on-deck card is immutable
- **Once a card is shown, it must not change** while the user is considering it.
- A shown card disappears **only** when the **user sorts it** — never because of a
  background refetch, a level re-estimation, or any other asynchronous event.
- This is a hard requirement: any adaptive logic that recomputes the user's level
  must affect **future** cards only, never the card currently on deck.

### 4.3 No waiting for the next card
- After the user sorts a card, the next card must appear **immediately** — the user
  must never wait on the network.
- This requires the client to keep a small **queue** of cards ready ahead of the user
  (a minimum of **2** is acceptable: the on-deck card + at least one ready behind it),
  replenished **before** it empties so replenishment never blocks the user.

### 4.4 Always a card to sort
- The user must **always have a card to sort**, until they have sorted the **entire**
  dictionary for the language.
- Sorting an entire dictionary is functionally impossible in practice (the Chinese
  dictionary is far too large), so for design purposes **assume the user never runs
  out**. A literal "all cards sorted" terminal state is an edge case, not a normal
  outcome.

### 4.5 Sort packs (the on-deck unit)
A **sort pack** is a small group of vocabulary cards shown together:

- **Up to 4 cards, shown at once.** Up to four word cards are shown simultaneously,
  all draggable. The user may sort them in **any order** into any destination (§5). No
  sentence is displayed — earlier versions of this flow showed a sentence band above
  the cards; it was removed. `sort_packs` no longer carries an authored sentence either
  (migration 95 dropped `sentenceForeign`/`sentenceEnglish` — authoring a pack is just
  picking its up-to-4 `entryIds`, see docs/SORT_PACKS_IMPLEMENTATION.md §2/§6).
- **Two pack sources, one shape:**
  - **Authored packs** — hand-curated for a level, their up-to-4 cards chosen directly
    (no sentence). These are served first (§6.3).
  - **System fallback packs** — when no authored pack is available, the system serves
    a single word as a pack of **one**.
- **Already-sorted cards are locked.** A card already in the user's library (Add to
  Learning *or* Already Learned) appears **undraggable** with a **"SORTED" head band**
  across the top of its panel, styled like the head band on a Deck Tower card (the
  "LEARNING" / "MASTERED" strip, IsoCard `iso-card__band`): IsoCard's inset, depth,
  corner, and bold, tracked caps label are all scaled from the tower card's width, and
  it is filled with the sorted stock's wall grey (until 2026-10-29 it was a diagonal
  "sorted!" stamp across the centre), so the user still sees the context but cannot re-sort it. A locked card is
  **greyed**: the card stock in greys (`SORTED_STOCK` — `COLORS.header` rim,
  `COLORS.card` panel, and a wall one iso step darker than the panel, `shadeHex(COLORS.card, 0.07)`,
  derived the way `COLORS.cardWall` is from `cardBeige`), with its print (icon, word,
  definition) grayscaled to `SORTED_PRINT_OPACITY` (0.4). It keeps the hairline ring and
  raised wall, so it is never drawn recessed, but it is **grounded**: it does not
  levitate and casts no shadow. The live cards float above the ground; this one stands
  on it. **Tapping it or trying to drag it** plays the app's invalid-operation shake
  (`src/theme/invalidShake.ts`, the app-wide invalid-operation wobble).
  A drag shakes once it passes the drag threshold, and a tap shakes on release. Each
  attempt replays the shake in place: `shakeNonce` drives an inline animation restart
  instead of a remount, because a remount mid-gesture would strand the drag state and the
  shake would play only once. Its audio/info buttons are outside the card and never shake.
  Being sorted (`sorted`) is a separate prop from being undraggable (`locked`),
  so live cards sliding out in the leaving overlay keep their normal look.
  *Code:* `AddCardsPage.tsx` → `DraggableCard`, `sortedBandSx`; `sortCardStock.ts` →
  `SORTED_STOCK`, `SORTED_PRINT_OPACITY`, `cardStockShadow`. A pack in which
  **every** card is already sorted is **never served** — the system skips over it.
- **Previously-skipped cards reappear draggable inside authored packs.** If a card the
  user skipped is part of an authored pack, it is shown **draggable again** (not
  locked) — the pack's context is a fresh chance to sort it. Re-sorting it there clears
  its skip (§5.2).
- **Each card levitates over the ground with a tier tag above and two actions below**
  (Tower Tier 2 design, 2026-10-29 — see §4.9 for the page's colours). There is no
  platform under the pack any more: the on-deck zone (`OnDeckSection`) is transparent, so
  the cards sit straight on the page ground, a row along the bottom above the exit
  plate's band (acp is footerless since 2026-12-14 — see the Footer row of the layout table). Each card lives in a `CardSlot` column: a **tier tag** on top, the draggable
  card in the middle, and an **action row** (`CardActionRow`) underneath.
    - **The card is the app's mini preview card.** `DraggableCard` renders the shared
      `MiniCard` (`src/components/MiniCard.tsx`) through react-spring's `animated()` —
      the same 92×132 tile (or its 78×112 **compact** face — see *Compact dock* below),
      icon slot, word, definition and hairline ring as td's
      cards page, Quick Mark and challenge cards — with **no mastery strip** (these are words being
      triaged, not the learner's cards) and no corner frequency badge (the tier tag
      above already shows it).
    - **Card stock.** The card is cut from the **Deck Tower's card stock**
      (docs/TOWER_STYLE_SHIFT.md § "Card stock"): a cream rim (`COLORS.cardFace`) around
      an inset beige printed panel (`COLORS.cardBeige`, `FLP_CARD_STOCK_INSET_RATIO` in
      from each edge, corners `FLP_CARD_PANEL_RADIUS_RATIO` — a `::before` under the
      icon and text). In place of MiniCard's soft raised shadow it is drawn as **one
      thick panel** (user request 2026-11-05 — the same stock as td's cards page): a
      solid **wall** in `COLORS.cardWall` showing **below and to the right** of the face,
      4px deep — 6px on the single-card pack's `large` face (`STOCK_DEPTH`; one stepped box-shadow per px along the (1, 1) vector),
      with a hairline **rounded edge** where rim meets wall (`panelWall` →
      `src/theme/roundedEdge.ts`, 2026-11-08 — the td filter keys' edge: a 0.5px fillet
      half-way between rim and wall colour, a 1px rim light on the face's top-left edge;
      also on the sorted grey stock and the pressed stock);
      **no outline** — the wall and shadow are the card's edge, the tower style's rule
      (removed 2026-11-06; it was a 1px `textFaint` line round face + wall, so the stock is
      an exception to CLAUDE.md "Buttons & cards"); and a near-solid **cast shadow**
      down-right on the ground past the wall, in the look's `groundShadow` (the iso shadow
      rule's tone, only 10% darker than the ground — a wide blur made it vanish, so it
      keeps a 2px edge blur), whose reach and blur grow `HELD_SHADOW_GROWTH`× at full drag lift. It replaced a
      thin stock (2px unoutlined wall, inset ring on the face, flat hard-edged cast
      shadow) that read as a stack of cards. A sorted (locked) card wears the same panel
      in greys (`SORTED_STOCK`, § 4.5 "Already-sorted cards are locked"), with no shadow.
      *Code:* `src/components/miniCardStock.ts` (re-exported by `src/features/discover/sortCardStock.ts`) → `sortCardStockSx`,
      `cardStockShadow` (shared with the skipped-cards sheet, §5.1a,
      and td's cards page).
    - **Levitation.** Resting cards rise and fall 3px over 4.2s (`sortCardStock.ts` →
      `cardLevitateKeyframes`),
      each slot at a different phase (`LEVITATE_PHASES_MS`) so the pack never moves in
      lockstep. It animates the CSS `translate` property, which composes with the drag
      spring's `transform` instead of fighting it. Off under reduced motion.
    - **Desktop hover raise** (since 2026-10-29). When a mouse rests on a live card, its
      levitation stops and it eases up `HOVER_RAISE_PX` (10px) over `HOVER_RAISE_MS`
      (180 ms), like the selected card in a hand of cards. Its cast shadow springs out to
      `HOVER_LIFT` (0.5) of a held card's reach, so the shadow falls further away as the
      card rises, the same rule as a pickup. When the mouse leaves, the card eases back down
      and the bob restarts from rest. A missed drop settles back to the hover lift if the
      mouse is still over the card. The raise is mouse only (`pointerType === "mouse"`), so
      touch never hovers, and sorted or locked cards never raise. *Code:* `DraggableCard`
      → `handlePointerEnter` / `handlePointerLeave`, `.add-cards__flash-card--hovered`.
    - **Tier tag** (`CardDeckHeader`). Each card carries its **own tier label**
      (`CommonalityTierLabel`, text from `COMMONALITY_TIER_LABELS`, `SIZE.body`) over the
      **five-circle commonality meter** (`CommonalityMeter`, ~8px circles — the word's
      `frequencyScore`), both in the look's ink (`ink`, the "Rate each card 1–4" prompt's colour; `inkSoft` until
      2026-12-10) straight on the ground —
      no keycap. The "x/5" readout was dropped with the redesign. Rendered only when the
      entry has a score. Tier labels: 5 *Used all the time*, 4 *Common*, 3 *Used
      sometimes*, 2 *Uncommon*, 1 *Rarely used* — display copy only, deliberately separate
      from the backfill's `FREQUENCY_SCORE_LABELS`
      (`server/scripts/backfill/shared/lib/frequencyLabels.js`), which feed the Spanish
      scoring prompt and are too long for a card slot. **Sentence case** (tracked caps
      would overflow). Every multi-word label is split onto **two lines** by an embedded
      `\n` (`white-space: pre`); the box always reserves two lines and bottom-aligns the
      text, so every card's meter, and so every card face, stay on one baseline. This is
      the per-card face of the register ordering the supply uses (§6.4). The tag sits on
      the ground (a sibling above the card, not inside it), so it stays put while the card
      is dragged. *(The eip meter is captioned "Usefulness" (was "Commonality" until 2026-11-22); its x/5 readout was dropped 2026-11-07.)*
      Code: `src/features/discover/AddCardsPage.tsx` → `CardDeckHeader`,
      `COMMONALITY_TIER_LABELS`, `CommonalityTierLabel`; `src/components/ScoreMeters.tsx`.
    - **Play-audio action.** A bare 28px `volume_up` glyph **below the card**
      (`.add-cards__card-audio-button`, a 36px round hit target, no keycap) that narrates
      just that card's word on tap (`handlePlayCardAudio` → `tts.speakSentence`); it
      becomes a spinner while its own tap's narration runs (`tts.speakingKey === entryKey`;
      the pack autoplay never lights it — AUDIO_PLAYBACK.md § 4). A tap
      **ends** any pack autoplay still in progress (`stopPackAutoplay`) so the next
      autoplay word can't cut the replay off; the eip's speaker buttons do the same
      (`handleEipSpeak`, `handleEipSpeakSentence`). Every queued card's audio is
      prefetched as soon as its pack lands, and refilled packs are pre-warmed on the server,
      so neither the autoplay nor a tap waits on the network. See AUDIO_PLAYBACK.md § 4
      ("acp pack audio is fetched ahead, never on its turn").
    - **Info action.** An `info` glyph beside it (`.add-cards__card-info-button`, same
      size) that opens the **eip** for that card — see §4.7.
    - **Empty well.** The card sits in a fixed well the size of its face (`CardWell`,
      92×132 or 78×112 compact). While the card is dragged, and after it is sorted or
      skipped this session, the well is simply **empty** (the artboard draws no crater;
      the old recessed `CardCrater` was removed 2026-10-29). A resolved card's slot keeps
      its tag and action row (the actions stay live), so neighbours don't reposition. The
      pack exit (§4.1) then carries the whole slot off. Undo re-showing a card in a slot
      that is still on deck pops it back into its well (`DraggableCard` → `settleIn`).
      *Code:* `AddCardsPage.tsx` → `CardWell`, `renderSlotBody`.
- **Single-card pack: the big preview, centred** (user request 2026-11-29). A pack of
  ONE card (a system fallback single, or an authored pack left with one card) is drawn on
  the `large` 146×210 face (`packCardSize` → `"large"`; the face is CARD_LIBRARY.md
  § "The big preview face"). Its labels stand in an **info panel** on the card's **left**
  (`SingleCardLabels`): exactly the card's 210px height,
  with the tier tag (usefulness label over the meter) and the audio + info glyphs spaced
  **evenly** down it (`space-evenly`: equal space above, between and below). The card
  stands where centring [panel][`SINGLE_CARD_SIDE_GAP_PX` (24)][card] as one group would
  put it, and the panel then **spans all the free width to the card's left, its content
  centred horizontally in that space** (user request 2026-12-07 — hugging the card left a
  lopsided margin on the dock side). Done in CSS: the slot spans the row as
  [panel][card][`::after` spacer], panel (basis = content + 24px padding) and spacer
  (basis 0) both `flex-grow: 1`, so the spare width splits evenly. The card sits `SINGLE_CARD_BOTTOM_GAP_PX` (12) above the exit plate's band so its
  wall and cast shadow clear it. (Earlier revisions: first the card hugged the
  bottom-right corner with a narrow bottom-aligned label column; then a panel filling the
  free width with its ends pinned to the card's edges; then a content-width panel hugging
  the card, the pair centred.) The panel's tier tag is one step
  up the type scale (`SIZE.bodyLg` instead of `SIZE.body`, `SINGLE_TIER_LABEL_FONT_SIZE`)
  with 12px meter circles (`SINGLE_TIER_METER_UNIT_SIZE`, against the default 10), and
  drops the fixed two-line label box a multi-card row needs for alignment. These are the
  same three pieces as a multi-card slot, with the same class names, so the entrance and
  exit label fades (`SLOT_LABELS`) work unchanged. The row is pinned to a regular row's
  height (`REGULAR_ROW_HEIGHT_PX` = 48 + 12 + 132 + 12 + 36 = 240px), so the dock and the
  bins above it still never change height between a single and a multi-card pack.
  *Code:* `src/features/discover/AddCardsPage.tsx` → `packCardSize`, `CardsRow` (its
  `large` branch), `SingleCardLabels`, `SINGLE_TIER_LABEL_FONT_SIZE`,
  `SINGLE_TIER_METER_UNIT_SIZE`, `renderSlotBody`.
- **Multi-card pack cards are plain mini preview cards.** `DraggableCard` renders the
  default `MiniCard` face at `regular` / `compact` — the same word size (cpcd `xs`), icon
  and layout as every other mini preview card (MiniVocabCard etc.), minus the mastery
  strip. (An enlarged-word variant, `MINI_CARD_ENLARGED_WORD`, set 1–2 character words at
  `smd`/`sm` from 2026-11-29; removed by user request 2026-12-13.)
  *Code:* `src/features/discover/AddCardsPage.tsx` → `DraggableCard`;
  `src/components/miniCardFace.ts` → `miniCardWordFit`.
- **Compact dock (narrow screens).** Each multi-card pack is laid out at the size **its own row**
  needs (`packCardSize(cardCount, dockWidth)`): regular 92×132 MiniCards when the pack's
  cards fit across the on-deck row at that size, else the **compact 78×112 face**. Packs
  hold at most 4 cards, so in practice a 4-card pack on a phone narrower than ~456px
  (4 × 92 + 3 × 24 + 16 padding) is compact and every 2–3-card pack is regular (a 1-card
  pack is the big preview, above). The width
  comes from `onDeckSectionRef` (a ResizeObserver). History: decided per pack until
  2026-11-09, then one size for every pack (so the dock height stopped changing), then per
  pack again 2026-11-14 (user: "larger card size for <=3 pack sizes") — with the height
  held constant a different way:
    - **The dock is the same height at both sizes.** A compact `CardsRow` is padded top
      and bottom by half the face-height difference (`COMPACT_ROW_BLOCK_PAD_PX`, (132 −
      112) / 2 = 10px). The tier tag and action row are the same height at both sizes, so
      the card well is the only difference, and the padding makes it up — the bins above
      never re-centre between a 3-card and a 4-card pack. The leaving-pack overlay sizes
      its row by the leaving pack's own count, so its slots match the row they replace.
    - The compact face is a **real second geometry** of `MiniCard` (`size="compact"`),
      not a CSS scale of the regular one: the icon slot, word and definition re-lay for
      the smaller box and the type steps down one notch on the existing scales (cpcd
      `compact` 16px/9px, es plain text 12px, definition `SIZE.caption`), so no new font
      sizes are introduced (the one exception is a 4+ character word, which the compact
      face sets at cpcd `xxs` — CARD_LIBRARY.md § "Long words on the mini card"; and a gloss holding a word too wide for the body steps down to `SIZE.micro` (the regular face steps through `SIZE.caption` first) —
      CARD_LIBRARY.md § "Long words in the definition"). Both faces set every glyph (word, pinyin, dd) in 975 Maru SC
      (`FONTS.cjk`), which `MiniCard` owns. No other surface uses the compact face (the
      other exception to "every mini card is 92×132" is the `large` big preview).
    - A **held card** is always the regular 92×132 face, whatever its pack's size: it eases
      there as it is picked up, then turns iso (§ 5.3, the carried card).
    - The **tier tag and action row do not shrink** — the tier label, dot meter and
      action glyphs keep their sizes; the gap between slots tightens (24 → 14px,
      `CARDS_ROW_GAP`) and so does the gap between the two action glyphs (12 → 6px,
      `CARD_ACTIONS_GAP`, so the 36+6+36 row matches the 78px face).
    - **Every slot is pinned to its face width** (`CardsRow` → `& .add-cards__card-slot`);
      a wider tier label or action row overflows the slot centred rather than widening it,
      so `packCardSize`'s `n × face + (n−1) × gap` is the row's real width. (Unpinned, the
      compact slot was the 84px action row, so a 4-card pack "fit" at 393px but needed 394
      and wrapped.)
    - **The row never wraps.** On a screen too narrow even for the compact row (under
      ~370px), `CardsRow` is `nowrap` + `overflow-x: clip`: the outer slots are cut off at
      the screen edges. `clip`, not `hidden`, so the y axis stays visible for dragging.
  *Code:* `src/components/miniCardFace.ts` → `MINI_CARD_DIMENSIONS`, `MiniCardSize`;
  `src/components/miniCardFace.ts` → `MINI_CARD_CONTENT_LAYOUT` (read by `MiniCard` and its SVG twin `MiniCardSvg`); `src/features/discover/AddCardsPage.tsx`
  → `packCardSize`, `CARDS_ROW_GAP`, `COMPACT_ROW_BLOCK_PAD_PX`, `CARD_ACTIONS_GAP`, `CardsRow`, `CardWell`, `onDeckSectionRef`.
- **A pack is shown at most once.** Once the user has **finished** a pack (every card
  sorted) **or skipped** it, that pack never appears again — regardless of whether its
  cards were sorted or skipped. (This is the per-user "seen packs" record; it applies
  to authored packs. System fallback packs-of-1 are already de-duplicated by the
  individual card's sorted/skipped state.)

### 4.6 Undo
- The user can **undo** recent actions one at a time. An undoable **action** is a
  single card outcome: a card sorted into a destination, **or** a card skipped. A Skip
  press skips every remaining unsorted card in the pack, so it enqueues **one undoable
  action per card skipped** (both sorts and skips are undoable by the same mechanism).
- The **4** most recent card actions are undoable — exactly one full pack (a pack holds at most 4 cards; `UNDO_DEPTH = MAX_CARDS_PER_PACK` in `AddCardsPage.tsx`).
- A **sort amend** (a sorted card moved from one bin to another, §5.3 "Moving a sorted
  card") is also an undoable action. Undoing it moves the card back to the bin it came
  from and re-seeds it to that band. It never touches the dock or the pack conveyor.
- Undo reverses exactly one action: it removes that card's library/skip record and
  **re-shows the card draggable**. If reversing it requires a pack that has already
  advanced off-deck (e.g. undoing a Skip), that pack is brought back on deck; if the
  action had marked the pack as **seen** (§4.5), undo clears that mark too.
- **Undo never destroys earned progress** (migration 140,
  [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md)). "Removes the library record" used to
  mean an unconditional `DELETE`. A card can now arrive at the sort flow *already
  carrying marks* — a provisional card the learner played in a game — so `undoSort`
  branches atomically in one CTE:
  - the row **has marks** → demote it back to `starterPackBucket = 'provisional'`. It
    leaves the deck, keeps its history, and stays in the discover supply so it can be
    re-sorted later with the progress intact. The response carries `demoted: true`.
  - the row **has no marks** → `DELETE`, exactly as before.
- **A failed action rolls back** (2026-11-23). Sort, skip and Undo all act on screen first
  and call the server after. When the call fails the screen is put back to match the
  server with no message of its own: the three calls are first retried quietly
  (`starterPacksApi.ts`, `retry: true`), and a lost connection is said once by the shared
  "No connection" notice (NOTIFICATIONS.md § 3a).
  - **Sort** fails → the card goes back in its slot and off its bin's deck, the way Undo
    would show it. If it was the pack's last card, the pack comes back from its exit. Its
    undo entry and its recorded bucket are dropped. The pack's leveling signal (§6) is
    withdrawn **inside the sort's own promise** (the `.catch` on `sortCard` in
    `handleSortCard`). The replenish request in `advancePack` awaits that same promise
    before it reads the level, so it always asks with the withdrawn level, never the
    signal's. The signal is only withdrawn if no newer pack's signal has moved the level
    since.
  - **Skip** fails → the pack's cards rise back into their slots, and the skip's undo
    entries come off the stack (older entries the 4-deep cap pushed out come back too, if
    nothing else touched the stack meanwhile). Before this, a failed skip left a row of
    empty wells with no replacement pack coming.
  - **Undo** fails → the action is re-applied: the card leaves its slot again, rejoins its
    bin's deck, its bucket is recorded again (§6), and the entry returns to the stack. A previous pack Undo had brought back
    leaves again with the forward exit, showing the pack it had displaced. Skipped if the
    learner has already acted on the card again meanwhile.

  *Code:* `AddCardsPage.tsx` → `restoreActionLocally` (the local put-back that Undo and the
  failed-sort rollback share), `recordPackBucket` / `forgetPackBucket`, `handleSortCard`,
  `handleSkipPack`, `handleUndo`, `queueRef`.

### 4.7 Extra info panel (eip) on an on-deck card

A learner should not have to guess from a two-line gloss which bucket a word belongs
in. The **info button** in each card's action row (§4.5) opens the **same eip bottom
sheet the flp uses** — not a reduced copy of it.

*Code: `src/features/discover/AddCardsPage.tsx` (`handleOpenCardInfo`, `handleCloseEip`,
the `<EipSheet>` mount); `src/api/dictionary.ts` (`lookupVocabEntry`);
`src/features/flashcards/FlashcardsLearnPage/{EipSheet,InfoCardSection,EipTabStrip,useEipTabs}`
— `EipSheet` is the shared host block acp and the dictionary page both mount.
Gesture/height behavior of the sheet itself: [EIP_SHEET_GESTURES.md](./EIP_SHEET_GESTURES.md).*

- **Same components, no fork.** acp mounts `InfoCardSection` + `EipTabStrip` and drives
  them with `useEipTabs`, exactly as `FlashcardsLearnPage` does. Definition / example
  sentences / breakdown (or "used in") sub-tabs, drag-to-resize, drill-in tabs and
  Compare therefore all behave identically to the flp. This is the **first non-flp
  mount** of the eip; before this the sheet was flp-private and the read-only cdp was
  the only other "everything about this word" surface.
- **The card must be looked up first.** A `DiscoverCard` is *not* a `VocabEntry` — it
  carries no `definitionClusters`, `longDefinitionParts`, approval flags or `usedIn`.
  Tapping info therefore issues `GET /api/dictionary/lookup/:term?language=` via
  `lookupVocabEntry`, adapts the result (`dictionaryEntryToVocabEntry`) and seeds it as
  the panel's **root tab** (`openForRoot`), so the tab strip stays hidden until the user
  actually drills in. The tapped button shows a plain (non-delayed) `CircularProgress`
  while that request is in flight, and every info button is disabled meanwhile — one
  lookup at a time. A failed lookup logs and does nothing else: this is an optional
  detour, not a step the sort flow depends on.
- **`?language` is required here, unlike the flp.** acp's language comes from the route
  (`/discover/sort/:language`), which can differ from the account's `selectedLanguage`.
  `DictionaryController.lookupTerm` used to read *only* `selectedLanguage`, so a
  Chinese-selected account sorting Spanish would have resolved every lookup against
  `dictionaryentries_zh`. The endpoint now takes an **optional** `?language=zh|es`
  (`resolveWriteLanguage(req.query.language) ?? user.selectedLanguage`) — omitting it is
  the old behavior, which is what every other caller still relies on.
- **Opening the panel suspends sorting.** `SheetPanel`'s scrim covers the bins and
  the on-deck cards, so no card can be dragged while the sheet is up. Reading about a
  word and sorting it are separate modes on purpose.
- **Closing KEEPS every tab** (2026-09-06). The trail belongs to the CARD, not to the
  panel, so reopening the panel on the same card resumes the drill-in chain on the word
  the learner was reading. What starts a clean trail is opening the panel on a
  **different** card — `openForRoot` reseeds whenever the root word changes — and leaving
  the page, which unmounts `useEipTabs` and drops everything.
- **No "+ Add to Learning" button in the panel.** On acp, adding to Learning *is* the
  drag gesture the whole page is built around. (Since 2026-10-29 no eip outside the
  Dictionary flow offers one at all — the flp's add-only "+" and its `onAddToLibrary`
  prop were removed.)
- **Sheet geometry — `EipHost` no longer caps the sheet (2026-08-30).** `SheetPanel`
  now portals BOTH its scrim and its sheet to the frame-level host, so the sheet sizes
  itself from the frame and pins to the real bottom edge no matter what `EipHost` does
  (see [EIP_SHEET_GESTURES.md](./EIP_SHEET_GESTURES.md) § "Mount sites"). That is what
  lets the sheet reach full height and merge into the page header — hosted inside
  `ContentArea` it was clipped below that header and could never have covered it.
  `EipHost` was **deleted on 2026-10-03** when acp moved onto the shared `EipSheet`;
  both of its load-bearing tricks had already become vestigial **for the sheet**:
  - the `bottom: -FOOTER_CLEARANCE` stretch, which stopped the sheet floating 90px above
    the screen edge (`MobileTabScreen`'s ScrollArea reserves that band for the footer
    bar; acp has been footerless since 2026-12-14, so no band is reserved at all);
  - the explicit `zIndex: 1100`, which kept the on-deck cards' inline `zIndex: 1000`
    (`CardShell`'s drag lift) from painting straight through the open sheet. The sheet
    now carries `SHEET_BASE_Z_INDEX` (1201) at frame level and clears the cards itself.

  The portaled scrim covers the whole frame, so nothing on the page needed the wrapper's
  stacking context either.
- **No footer to hide.** acp is footerless since 2026-12-14 (Footer row of the layout
  table). `SheetPanel` still takes its `useHideFooter` hold for every modal sheet
  (2026-08-30), a no-op here. See
  [LEAF_NODE_PAGES.md § Transient suppression](./LEAF_NODE_PAGES.md).
- **Pinyin display follows the flp's saved preference** (`useFlashcardLearnSettings`'s
  `showPinyin` / `showPinyinColor`) — and that stays true: this key is the **flp's**,
  read by the reference surfaces (acp, td's card view — `showPinyinColor` only, it always shows pinyin — and the Dictionary page's eip). Games are moving OFF it
  onto their own per-game settings, which is what stops a game from editing this panel
  ([GAMES_FEATURE.md § "Pinyin is a per-game setting"](./GAMES_FEATURE.md)).
  acp exposes no toggle of its own — the panel is a
  read-only detour, not a second settings surface.

### 4.8 Expanding the platform into the Quick Mark grid — ENTRY REMOVED 2026-10-29

> **Status: unreachable.** The Tower Tier 2 re-skin (§4.9) removed the ⊞ expand button
> and all of acp's hosting code for the panel (the `quickMark` state, the preload, the
> pinned-card sort/undo bridges, `getPlatformRect` / `getSlotRect`). Quick Mark had no
> other entry point, so **the grid could not be opened anywhere in the app**, and its client
> code (`QuickMarkPanel.tsx`, `useQuickMarkGrid.ts`, `useQuickMarkPreload.ts`,
> `QuickMarkCard.tsx`, `quickMarkSwipe.ts`) was **deleted 2026-11-14** by owner decision
> ([QUICK_MARK.md](./QUICK_MARK.md)). The rest of this section describes the hosting as it
> worked before the removal (recover it from git history at `09f607e`, the panel at
> `7ba6c11`); it no longer matches any code.

The on-deck platform could be **maximized** into Quick Mark, the bulk-triage grid
([QUICK_MARK.md](./QUICK_MARK.md) owns the grid; this section owns how acp hosted it).
Quick Mark has no page or hub tile of its own any more (deleted 2026-10-17): this was the
only way in.

- **Open — the ⊞ button** (`add-cards__expand-button`, Material Symbol `apps`) sits
  beside "skip" in `OnDeckToolbar`, the same 24px height and quiet ink. Only a press
  opens it. A drag-up handle was considered and dropped. Hidden in set mode (§5.2.1):
  a fixed set is not an open-ended supply to bulk-triage.
- **Close — the ✕** in the panel header's right slot (the shared `SheetCloseX`). The
  page header (back arrow, audio chip, Undo) is covered while the panel is open, so the
  ✕ is the only way out of it.
- **Coverage — maximized.** Fully open, the panel covers the whole frame: the NodePage
  header, level bar, tallies, buckets and platform. It paints the page ground
  (`COLORS.background`, MobileTabScreen's default `surfaceColor`) with square corners,
  so it reads as a page, not a sheet. Like a maximized `SheetPanel` it ends **headed**: a
  real `PageHeader` titled "Quick Mark" (no back chevron) with the close cluster — the
  minute-points flame (acp's own is covered) and the ✕ — in its right slot, and
  `SAFE_TOP` padding on the panel surface.
  It runs down to the screen's bottom edge.
- **Contents.** The full Quick Mark supply at one level, with the on-deck pack's
  **still-unsorted cards pinned first**. Pre-sorted (locked) cards and cards already
  resolved this session stay on the platform. The grid opens at the dropdown's pinned
  level, or the on-deck pack's own `level` when the dropdown is on Auto.
- **The morph** (`QuickMarkPanel.tsx`). Opening is deliberately slower than closing
  (`EXPAND_MS` 620 vs `COLLAPSE_MS` 340): it is a change of mode, the close a way back.
  The panel grows up out of the platform: a clip-path inset starts at the platform's top
  edge and opens to the top of the frame, its 20px top corners squaring off and its fill
  shifting from the platform's white to the page ground (`slabFrame` → `PAGE_FRAME`).
  Each pinned card flies from its slot (`CardWell[data-sort-card-id]`) into its cell on
  a `MorphGhost` (on a compact dock, the compact face grows into the regular one), the
  4th card of a 4-card pack straight into its row-2 cell (`startExpandFlights`). The rest of the panel's
  cards **pop in** with the grid's stagger as it grows: the preloaded supply (next
  bullet) — the cards in the grid at mount (`mountCardIdsRef`) — starts with the content
  fade (`SUPPLY_POP_START_MS`) and steps `SUPPLY_POP_STAGGER_MS` per card. Without a
  preload the supply pops in with the grid's own stagger when its fetch lands. Closing
  plays the clip backwards (back to a white, rounded slab): every pinned card still
  unsorted flies from its cell back to its slot. The panel and
  its ghosts unmount on the same frame, uncovering the real cards beneath. Reduced
  motion skips all of it.
- **Preload** (`src/features/discover/useQuickMarkPreload.ts` → `useQuickMarkPreload`).
  While the panel is closed and a pack is on deck, acp keeps the grid's FIRST supply
  page fetched in the background for the level the panel would open at (the dropdown's
  pin, else the on-deck pack's level), 800ms after the last trigger so it never competes
  with a pack's own fetch and entrance. One page per level, not one per pack: words the
  platform resolved since the fetch (`doneRef`, via `isResolvedAnywhere`) and every card
  of the opening pack are filtered out when `handleOpenQuickMark` takes it. It is
  refetched when the level changes, when that filter would leave fewer than 15 cards
  (and more pages exist), and after a close on which the grid sorted supply words
  (`invalidate`). With no usable page for that level the grid fetches at open as
  before. The taken page rides `quickMark.seed` → `QuickMarkPanel.supplySeed` →
  `useQuickMarkGrid`'s `seed`, which mounts the grid full and resumes paging from the
  seed's cursor.
- **A pinned card is still a pack card.** Its swipe goes through `handleSortCard` (via
  `handleSortPinned`), so it leaves a crater, feeds the pack's §6.2 signal, credits the
  tally, joins the §4.6 Undo stack and, when it is the pack's last card, completes the
  pack. Its grid toast-undo is the acp Undo (`handleUndoPinned`, which only acts when
  that card is the stack's top). Swiping a supply card writes `sortCard({ packId: null })`
  inside the grid and only moves the tally (`handleSupplySorted` /
  `handleSupplyUnsorted`). Supply swipes are **not** on the acp Undo stack: after
  closing, only pinned-card sorts can be undone from the header.
- **What runs while it is open.** A pack that completes in the grid advances
  normally underneath, with no pack-exit overlay (`advancePack` checks
  `quickMarkOpenRef`). Autoplay narration stops on open (`handleOpenQuickMark`); a pack
  that lands while the panel is open is narrated when it closes
  (`deferredNarrationKeyRef` → `narrationEpoch`).
- **Level change in the panel** also pins acp's dropdown (`onPickLevel` = `setSelectedLevel`):
  a normal §6.6 level switch, so the on-deck pack is replaced. The grid reloads at that
  level **unpinned**. The panel stays mounted through the refetch's spinner branch
  because every branch passes it as the same NodePage `overlay`.
- **On close** (`handleCollapseQuickMark`):
  - Supply words sorted in the grid are stripped from any queued pack still holding
    them. A buffered pack left empty is dropped; the on-deck pack itself is never
    emptied.
  - If the pack on deck is not the one the panel opened from, `dockEpoch` re-keys its
    slots so it plays its §4.1 "dock" entrance now, in view.
- **Stacking.** The panel lives in NodePage's `overlay` slot (a sibling of the
  scroll area, whose `touch-action: none` would forbid the grid's vertical pan), at
  z 1100: above the page header and the on-deck cards' 1000, and below the eip (1200+), which a card tap opens
  over it. It stays inside the Surface's stacking context; the exit plate (NodePage
  `backPlate`, z 2 in the same Surface) sits under it.
- Client implementation: `src/features/discover/AddCardsPage.tsx` → `quickMark`
  state, `useQuickMarkPreload` (`takeQuickMarkPreload` / `invalidateQuickMarkPreload`), `isResolvedAnywhere`, `handleOpenQuickMark`, `handleSortPinned`, `handleUndoPinned`,
  `handleSupplySorted`, `handleSupplyUnsorted`, `handleCollapseQuickMark`,
  `getPlatformRect`, `getSlotRect`; `src/features/discover/QuickMarkPanel.tsx` →
  `QuickMarkPanel`, `MorphGhost`; `src/features/discover/useQuickMarkGrid.ts` →
  `useQuickMarkGrid`; `src/features/discover/useQuickMarkPreload.ts` →
  `useQuickMarkPreload`.

### 4.9 Tower Tier 2 layout and time of day

Since 2026-10-29 acp is drawn as a **tier-2 page under the Deck Tower** (Claude Design
project "Tower Tier 2 - Time of Day", the three "Sort ·" artboards, built on the earlier
"Tower Style Design" sort frames). Top to bottom:

| Zone | What | Code |
|---|---|---|
| Header | NodePage header: "Add Cards" (no back arrow since 2026-12-14 — the exit plate is Back) in the look's `ink` (white by day, like the tower's sky ink) and the tower's header type (`TOWER_TYPE_SX`, `src/features/deckTower/towerType.ts`, via `wrapHeader`); `AudioModeChip` (the app-wide outlined skin: pill outline + label) in the same ink, the flame | `AddCardsPage` → `groundChrome` (incl. `wrapHeader`), `headerExtraActions` |
| Rating prompt | "Rate each card 1–4 on how well you know it", painted straight on the sky in the look's `ink` (white by day) and the tower's header type at `SIZE.subtitle`, centred horizontally and vertically in the gap between the toolbar's bottom and the tops of the empty platforms: its box is exactly the space above the platforms (`--sort-above`, see Bins). The numbers it names are printed on the platforms (§5.3). Not interactive. A **soft introduction** (`sortRatePrompt`, [SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md)): the only text here until 12 acp visits over 12+ days; once graduated the slot shows the **due-today line** (§5.4) when there is one and this prompt otherwise | `SortPrompt`, `TOOLBAR_TOP_PX`, `SOFT_INTROS.sortRatePrompt`, `useDueTodayPrompt` |
| Bins | The four utcm drop targets as iso decks on floating platforms in a tetromino on the iso grid (§5.3). **Placement:** the bins area runs from the content's top to the dock; the height the EMPTY platform cluster (highest platform top → nearest underside, `SORT_BINS_CLUSTER_WIDTH_FRACTION`) leaves over splits **5 : 1** between the space ABOVE the platforms (prompt, toolbar, deck growth) and BELOW them (to the dock's tier tags), the space below never under **8px** (`SORT_SPACE_ABOVE_SHARE`, `SORT_SPACE_BELOW_SHARE`, `SORT_MIN_SPACE_BELOW_PX`; user 2026-11-14 — it was all spare height above and a fixed ~24px below). Pure CSS: `BinsArea` is a size container and declares `--sort-scene-w` / `--sort-cluster-h` / `--sort-below` / `--sort-above` in `cqw`/`cqh`. The scene box (`BinsScene`, the scene's aspect) is absolutely placed by its platforms: top = `--sort-above` − the deck headroom it reserves above them (`SORT_BINS_HEADROOM_WIDTH_FRACTION`, ~42 viewBox px for a full deck + margin), so a full deck may rise into the prompt's space and the box's 16-viewBox-px bottom margin (`SCENE_BOTTOM_MARGIN`) hangs into the gap below (`overflow: visible`). On a screen too short for the cluster + 8px, the box narrows so they fit | `BinsArea`, `BinsScene`, `SortBins.tsx` → `LAYOUT`, `SORT_BINS_ASPECT_RATIO`, `SORT_BINS_HEADROOM_WIDTH_FRACTION`, `SORT_BINS_CLUSTER_WIDTH_FRACTION` |
| Toolbar | Undo · skip, keycaps in a row at the top-right, above the Mastered bin (Undo moved here from the header). Lettered in 975 Maru SC (`FONTS.cjk`), like the platforms' numbers | `SortToolbar`, `keycapSx` |
| On deck | The pack's levitating cards (§4.5), their action glyphs sitting where the slab footer's top used to be (`ON_DECK_FOOTER_GAP_PX` 0 — the glyphs are inset 4px in their 36px targets). The padding is still the old footer's footprint, `SLAB_FOOTER_TOTAL_HEIGHT`, measured from the frame's bottom edge (the footerless ScrollArea reserves nothing). It's kept on purpose (owner 2026-12-14): the row and the bins stay where they were, and the exit plate gets that band, bottom-right, with room to breathe. Shrinking it to the plate's own band dropped the row 14–40px and cramped the plate., `SLOT_ACTIONS_GAP_PX` (12px) below the card | `OnDeckSection` |
| Footer → exit plate | **No nav footer** (owner 2026-12-14; the route has no `footerTab`). The way out is the flp's exit button: the gold `FloatingCornerPlate` with the `logout` door, bottom-right, standing in the band under the pack row — with **diagonal** walls (the flp's are one-sided `down`). It replaces the header's back arrow too, and plays the same Back (`leave`: the dash onto the tower when launched from it; `exitToOrigin` on the set-complete branch) | `NodePage` → `backPlate`, `AddCardsPage` → `ACP_BACK_PLATE`, `groundChrome`, `src/routes/routeMeta.ts` |

- **Keycaps.** Undo and skip are keycaps — both fully rounded pills,
  `TOOLBAR_KEY_HEIGHT_PX` (30) tall (skip's hold ring follows `SKIP_BUTTON_RADIUS_PX`, half
  that height): the look's `keyFace` on a solid
  `0 3px 0` lip (`keyWall`), casting `4px 7px 0` onto the ground (`groundShadow`), with
  the app's hairline outline and the straight-lip rounded edge (a 1px top rim light, a 0.5px
  fillet over the lip, gone with the lip when flush — docs/designGuidelines.md § "The rounded
  edge"). **They press like the app's other raised buttons**
  (the shared `src/theme/keycapPress.ts` → `keycapPressSx`): on press the face snaps down the lip's 3px
  and the cast shadow tightens by the same amount, snapping back on release (no
  transition — the app's keys snap); skip stays sunk for the whole hold (`add-cards__keycap--pressed`
  while `useLongPress` reports `pressing`). A disabled undo does not press.
  *Code:* `keycapSx`, `keycapShadow`, `KEYCAP_LIP_PX`.
- **Time of day.** The page reads the app's shared day clock
  (`src/timeOfDay/useDayClock.ts` → `useDayClock`, the same clock and feature-tester pin as
  the Deck Tower — docs/DECK_TOWER.md § "Time of day") and turns it into a
  `SortLook` (`src/features/discover/sortTimeOfDay.ts` → `sortLookAt`), blending the two
  bracketing phases (day and night) like the tower's sky. Only the **ground**, the
  **shadows cast on it** and the **ink drawn on it** change between them; night also turns
  the keycaps slate — **switched at the sun event (`snappedPhase`), not blended**: blending
  the light face toward slate and the dark ink toward light crossed them at mid-twilight
  (both ≈ grey), so the keys read as disabled (fixed 2026-12-13; `sortTimeOfDay.ts` →
  `KEY_KEYS`) — and lights the band-coloured platforms with the tower's night wash
  (`SortLook.wash`, §5.3 — the same light the Deck Tower's own iso solids take). The **cards never change** — cream stock in
  every phase.
- **Weather: hue, no effects.** acp reads the same observation and tester pin as the tower
  (`useTowerWeather`) and passes main's weather day sky (`weatherDaySky`,
  `src/features/deckTower/weatherSky.ts`) to `sortLookAt`. The day ground IS that sky (the
  pale tint `#E4F2FC` until 2026-11-04), and the night ground is that sky turned to night
  (`lookFor`). No rain, snow, fog or lightning is drawn. (Dawn's and sunset's fixed pale
  tints were cut 2026-11-04 with those phases — docs/TOWER_WEATHER_SKY.md § 1.) *Code:* `sortTimeOfDay.ts` → `sortLookAt`, `lookFor`;
  `src/features/discover/useSkyGroundLook.tsx` → `useSkyGroundLook` (the clock, weather,
  look, night-sky backdrop and the status-bar + footer-shadow claims — acp's inline setup
  until 2026-12-10, now shared with the Community page, which stands on the same sky).
- **Night sky.** At night the ground is the Deck Tower's own night sky, not a tint of it:
  `lookFor("night", …)` is `phaseSky` of main's weather day sky, so the colour follows
  the tower's recipe rather than copying a hex. acp has no world, so it is always the main
  world's sky. The stars and meteors are the tower's components (`StarField`,
  `ShootingStars`) in the same `ISO.star` white, at the tower's own from-the-ground opacity
  and on the same rule (`SortLook.stars` and `.shootingStars`, both read from `towerLight`).
  They are mounted through `NodePage`'s `backdrop`, so they sit behind the header and
  content on every branch of the page. There is no parallax: the page does not scroll.

  | Phase | Ground | Platforms | Ink on ground | Keycaps |
  |---|---|---|---|---|
  | Day | main world's weather day sky (`skyClear` `#7EC6FF` when clear) | band colours, unwashed | white / white (`SKY_INK`) | cream (`cardFace` / `cardWall`) |
  | Night | main world's night sky under the weather | band colours through `phaseWash` (7% toward `bluMk`, dimmed 4%) | `#EEF0F6` / `#C3C8D6` | `#2A3446` on `#121822` |

  `groundShadow` is the iso shadow rule on the ground (`shadowTone`, one `shadeHex` step).
  The ground also becomes the status-bar `theme-color` (`useThemeColor`), and every branch
  (spinner, set-mode done, no cards) paints it, so the page never flashes paper.
  ⚠️ **Outside the colour framework:** night's slate keycap/ink tones are design-picked hexes that live only in `sortTimeOfDay.ts`.
- **Exit plate at night.** The plate stays action gold (`COLORS.gld`) at night, as on the flp.
- **The iso kit is now imported by a second feature** (`features/discover` →
  `features/deckTower/iso`). docs/FRONTEND_LAYERING.md § 1 says it then moves to
  `src/components/iso/`; that move is tracked in DEFERRED_WORK.md.

---

## 5. Sort destinations and Skip

Each card is dragged into one of **four** destinations — one per utcm band, the learner's
own verdict on how well they know the word (four bins since 2026-11-09; there used to be
two, To Learn and Already Learned):

| Destination (bucket) | Bin sentence | Seeded core history | Lands in | Level signal (§6.2) |
| --- | --- | --- | --- | --- |
| `library` | "I’ve never seen this word in my life" | none | **Unfamiliar** | −1 |
| `target` | "This word feels familiar" | 3/3 (pbh 4.0) | **Target** | 0 |
| `comfortable` | "I could pick this word out in a sentence" | 5/5 (pbh 6.67) | **Comfortable** | +1 |
| `already-learned` | "Oh yeah I know this" | 8/8 (pbh 8) | **Mastered** | +1 |

Each seed puts the same number of correct marks on **both** core tracks (recognition and
production), so the card sits mid-band rather than on a cut line and has no lopsided
"weak track" on day one. *Code:* `server/contracts/mastery.ts` →
`SORT_BUCKET_CORE_POSITIVES`, `coreSeededTypedMarkHistory`; `server/contracts/wire.ts` →
`DiscoverSortBucket`, `DISCOVER_SORT_BUCKETS`.

**When the seeded card's clock starts** (2026-11-14). **Target** and **Comfortable** seeds
are stamped `now − their band's cooldown window` (12 h / 14 d), so the card is off cooldown
the moment it is sorted. It joins the Deck Tower's Learning deck at once, and the tower grows
by it when the learner comes back (DECK_TOWER.md § "Back from Add Cards"). A **Mastered**
seed is stamped `now` and rests its full 180-day window. Unfamiliar seeds nothing, so it has
no clock. *Code:* `server/contracts/cooldown.ts` → `sortSeedTypedMarkHistory`,
`SORT_BUCKETS_SEEDED_RESTED` (tested in `server/__tests__/sortSeedCooldown.test.ts`).

**Skip is no longer a destination** — it is a de-emphasized action (§5.1), deliberately
removed from the drag targets so the user reaches for a real destination first.

Note that **all four** destinations persist identically as `starterPackBucket = 'library'`
(`StarterPacksService.sortCard`, `server/services/StarterPacksService.ts`).
What separates them is the typed mark history the three above Unfamiliar *additionally*
seed (`coreSeededTypedMarkHistory`). No bucket name is stored anywhere — the
destinations are distinguishable only by the resulting utcm category. The seed
**replaces** the row's history, so a promoted provisional card (below) sorted into
Target/Comfortable/Mastered loses the marks it earned while lent (only `library` keeps
them).

**It seeds the CORE bar only** — recognition and production, reading and
writing left at **0**. Sorting a card as known is a claim about knowing the word, not
about reading or writing it, and those are separate bars since migration 143. So a
learner with the writing goal sees such a card in *Mastered* with an empty Write
bar, and it does **not** appear in *Mastered Writing*. See
[MASTERY_REWORK.md § "Declaring a card already known"](./MASTERY_REWORK.md).

**A third bucket value exists but is never a sort destination:** `'provisional'`
(migration 140) marks a card the *server* lent the learner so a game or flp could reach
its baseline. Sorting such a card **promotes it in place** — `sortCard` flips the bucket
to `'library'` and touches nothing else, so marks earned while it was temporary survive.
The discover supply query treats a provisional row as **unsorted** (it filters on
`vetSortedClause()`, not on row existence), which is exactly how these cards keep being
offered until the learner decides. See [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md).

### 5.2.1 Set mode — sorting a fixed set
`/discover/sort/:language?set=provisional&words=a,b,c` hands the page a **fixed** set
instead of the open-ended level-based supply: the temporary cards a game just lent,
reached from the round's "Keep these cards" button. Each card becomes its own pack-of-1,
so all the pack machinery above applies unchanged, except that the queue is **never
replenished** and the page **closes itself** as soon as the queue empties — by any route
(sorted, skipped, or already empty on arrival), via a `queue.length` effect rather than
from the sort handler. See [PROVISIONAL_CARDS.md](./PROVISIONAL_CARDS.md) § Set mode.

### 5.3 Bins and session counts
The four destinations are **bins**: iso decks of cards standing on floating platforms in
the upper part of the page (`src/features/discover/SortBins.tsx` → `SortBins`, drawn with
the Deck Tower's iso kit, docs/ISO_ART_FRAMEWORK.md), laid out as an S tetromino on the **iso grid** (user layout 2026-11-09, given in iso
coordinates — the project's iso convention (inherited from the archived Night Market):
+isoX is "right", up-right on screen; +isoY is "top", up-left on screen, so −isoY is
down-right): Target down-right of Unfamiliar, Comfortable up-right of Target, Mastered
down-right of Comfortable. On screen the bins zigzag left to right high, low, high, low.

```
isoY  0   [ U ]
isoY −1   [ T ][ C ]
isoY −2        [ M ]
     isoX  0    1
```

In the iso kit's world (+x down-right, +y down-left) a +isoX cell is a step of world −y
and a +isoY cell a step of world −x, each one platform plus `SORT_BIN_GAP` (1.9 units) of
floor. The group is centred horizontally in the 390 box and the viewBox is derived from
the cells (`LAYOUT`): from a full deck on the farthest bin down to 16px past the nearest
bin's front corner. The bins are `BIN_SCALE` (0.7) the size of the artboard's two —
applied to the projector's `UNIT`, so slab, deck and type all shrink together. At 0.7 /
1.9 the group spans ~372 of the 390 box (~9px each side), about as large as it can go. Bins are
painted farthest first (`DRAW_ORDER`, by world x + y) so a nearer bin paints over the
shadow of the one behind it. The toolbar stays top-right, above the Mastered bin.
*Code:* `SortBins.tsx` → `CELL_WORLD`, `DRAW_ORDER`, `LAYOUT`, `BIN_SCALE`;
`src/features/deckTower/iso/sortPlatformMetrics.ts` → `SORT_BIN_CELLS`, `SORT_BIN_PLATFORM`,
`SORT_BIN_GAP`, `sortBinCellOffset`, `SORT_BIN_THICKNESS`; `SortBinPrint.tsx` → `SortBinPrint`
(the number + dotted outline). The platform geometry lives in `sortPlatformMetrics.ts` and the
print in `SortBinPrint.tsx`; both are read only by acp since the Deck Tower's in-scene sort
platform (a miniature of the Comfortable bin) was replaced by the menu tray on 2026-11-27.

| Bin | Platform colour | Deck |
| --- | --- | --- |
| Unfamiliar (`library`) | `BAND_MID.Unfamiliar` (`redM`) | cards sorted into it **this visit** |
| Target (`target`) | `BAND_MID.Target` (`yelM`) | 〃 |
| Comfortable (`comfortable`) | `BAND_MID.Comfortable` (`grnM`) | 〃 |
| Mastered (`already-learned`) | `BAND_MID.Mastered` (`bluM`) | 〃 |

- **One hue per band.** Each bin is its utcm band's MID tier
  (`src/utils/categoryColors.ts` → `BAND_MID`; the SURFACE tier until 2026-11-11 — too pale on the platforms, the same reason the tower deck plates use mid), on the **platform** — the
  platforms are no longer white, and the decks on them are cream card stock (below). The
  platforms — and the number and outline printed on them — go through the **tower's own
  ambient wash** (`SortLook.wash` = `towerLight(time).wash` = `phaseWash`): the identity by
  day, night's cool dim light after dark, the same light the tower's own solids take
  (SortBinPrint ink = `wash(SORT_BIN_PRINT_INK)`; user request 2026-11-09, made so the bins
  matched the Deck Tower's former in-scene sort platform; until then the page darkened its
  platforms 10% at night with `platformShade`). The deck cards are not washed — they stay the dock's cream stock.
  *Code:* `AddCardsPage.tsx` → `SORT_BINS`; `SortBins.tsx` → `SortBin` (`tone`,
  `printInk`); `sortTimeOfDay.ts` → `SortLook.wash`.
- **The sentence is a caption on hover.** A bin's sentence (§5) is **not printed on
  the platform** (it was until 2026-11-09). While a held card is over a bin (the same
  highlight that grows it), the bin shows its sentence in a **caption**: a flat white
  (`COLORS.white`) **capsule with no tail**, `BUBBLE_TIP_GAP` (12px) above the bin's top
  — the back corner of the bare platform, or of the deck's top card once it has one, or
  of the hover ghost while there is one (`bubbleTipFor`), so it climbs with the deck.
  It was a speech bubble on a 28px tail ~44px up (2026-11-09) until the 2026-12-14
  redesign ("don't look like speech bubbles"); the held card is iso now (the carried
  card), so the caption no longer needs to clear a flat card. The same day "Pretty sure"
  was dropped from Comfortable and Mastered became "Oh yeah I know this" (the table above). The sentence is lowercase grey (`PRINT_INK`) at 14px,
  centred, one line up to 200px (`BUBBLE_ONE_LINE_MAX_W`); a wider sentence splits into **two
  evenly balanced lines** (`balanceTwoLines` — the break whose longer line is shortest,
  not a greedy fill), so Unfamiliar's and Comfortable's captions are two even lines and
  Target's and Mastered's one. A one-line caption is a capsule; a two-line one takes 10px
  corners. Each caption also carries an **emoticon** on a line of its own under the
  sentence (`SortBinSpec.emoticon`, set in `AddCardsPage.tsx` → `SORT_BINS`), added after
  the sentence is split so it never shifts the balanced break, and kept out of the bin's
  accessible name: Unfamiliar `¯\_(ツ)_/¯`, Target 👀, Comfortable 🧐🧐, Mastered 💪💪💪
  (default yellow). So Unfamiliar's and Comfortable's captions are three lines, Target's
  and Mastered's two. Each line sits on its **measured alphabetic
  baseline** (`fontLineMetrics` + `baselineInLineBox`, the font's ascent/descent centred
  in the 17px line box as CSS does), not `dominant-baseline: central`: on iPhones
  `central` set the text high, leaving a gap above the caption's bottom edge (user report
  2026-12-14). The caption is centred over the tip but slid inward to stay 8px inside the
  scene's width (the edge bins; `layoutBubble`).
  It is drawn in its own page-covering SVG **portalled into the page's stacking root**
  (`stackingRootOf` — the NodePage slide wrapper, transformed by usePageSlide), at
  `BUBBLE_LAYER_Z` (999), mapped onto the scene by composing the scene's and the layer's
  screen CTMs (read in a layout effect as it appears; the host is looked up then too, not
  on mount, because the bins area is itself transformed during its entrance). So it
  paints over the page header and the toolbar keycaps, and under the carried card
  (`CARRIED_LAYER_Z`). It pops up from its bottom centre (160 ms overshoot, none under
  reduced motion), is re-keyed per bin so moving to another bin pops a fresh one, ignores
  the pointer, and goes the moment the card is let go or leaves the bins. Measured on a
  canvas in the page font, re-laid once web fonts load. Touch has no hover, so the
  caption only shows **during a drag**.
  There is **no "0"** on an empty bin (user request 2026-11-09); its footprint is drawn
  **dotted** round the number (below). *Code:* `SortBins.tsx` → `SpeechBubble` (the caption — still named for the bubble it was), `layoutBubble`,
  `bubbleTipFor`, `BUBBLE_*`, `BUBBLE_FONT`; `src/utils/canvasText.ts` → `fontLineMetrics`,
  `baselineInLineBox`; `src/hooks/useFontLoadEpoch.ts` → `useFontLoadEpoch`.
- **The deck is the cards themselves; no count (2026-11-09).** Each bin gains one card
  layer per card sorted into it this visit, in **cream card stock** (`ISO.card`; the
  layers under the top take `ISO.cardSeam` on their tops so the seams read as lines).
  The deck's footprint is the mini card's own 92 × 132 proportion and 8px corner
  (`DECK`), and each card is thick — `LAYER_PITCH` 0.42 / `LAYER_SOLID` 0.34 (was 0.2 /
  0.15, user request "increase the thickness"). The **top card's face is the mini
  preview card** of the last word sorted there — the dock's own card (same word, pinyin,
  icon, gloss), drawn as **native SVG** by `MiniCardSvg` and mapped flat onto the top
  layer (`DeckFace`: `faceTransform` composed with the px → world scale
  `FACE_UNITS_PER_PX`); no tile shadow, hairline ring kept. `MiniCardSvg` lays the card
  out by hand (`miniCardSvgLayout.ts`) from the numbers `MiniCard` renders with
  (`miniCardFace.ts` → `MINI_CARD_CONTENT_LAYOUT`, `DEFINITION_*`; `cpcdLayout.ts` → the
  cpcd tables and the pinyin solver), measuring text with canvas — so it matches the
  dock card for ordinary words; a rare gloss may break one word differently (it breaks
  only after spaces/hyphens). **Why not the HTML card:** it was the real `MiniCard` in a
  `<foreignObject>` until 2026-11-10, and WebKit painted that positioned HTML without the
  SVG transforms — on iPhone the face sat flat and unrotated at the scene's top-left
  corner over bin 1 while the deck tops showed blank. **No count is printed** (user request
  2026-11-09; it used to sit on a band-coloured top card). The deck stops growing at
  `MAX_LAYERS` (10, halved with the thicker cards, so a full deck is about as tall as
  before) — on the iso grid a full deck stays clear of the platform behind it, and the
  viewBox (`LAYOUT`) makes room for it. The page keeps each bin's **cards** (not a
  number), oldest first, so Undo can show the face of the card underneath; at zero the
  number shows again. A skip touches neither bin. *Code:* `AddCardsPage.tsx` →
  `sessionDecks`, `adjustTally`; `SortBins.tsx` → `SortBin`, `TopCard`, `DeckFace`; `src/components/MiniCardSvg.tsx`, `miniCardSvgLayout.ts` → `layoutMiniCardSvg`;
  `DECK`, `LAYER_PITCH`, `MAX_LAYERS`.
- **Each platform carries its rating number.** 1 Unfamiliar, 2 Target, 3 Comfortable,
  4 Mastered (`bins` order + 1) — the numbers the page's rating prompt names (§4.9). The
  digit is printed **big** (`BIN_NUMBER_SIZE`, 4 units) in **975 Maru SC** (`FONTS.cjk`, the
  app's rounded face), made heavier than its one weight allows: synthesised bold plus a
  same-ink stroke round each glyph (`NUMBER_EMBOLDEN`, 0.18 units) in the **middle of the empty
  platform's top**, inside a **dotted outline of the deck's footprint** in the same grey
  (`NUMBER_BOX` = `insetRect(DECK, NUMBER_BOX_STROKE / 2 + NUMBER_BOX_CLEARANCE)`: the mini
  card's own shape and corner, inset by half the 0.16 stroke plus 0.15 so the line lies
  wholly under the first card (flush, its edge peeked out), its corners rounder than the
  card's (`NUMBER_BOX_RADIUS` 0.7, which only pulls the line further in); round-capped
  dashes, `NUMBER_BOX_DASH` 0.46 + caps on a `NUMBER_BOX_DASH_GAP` 0.46 gap (~0.62 inked, ~0.3 clear; lengthened and thickened 2026-11-29), fitted so a whole number of periods runs round the loop
  (`NUMBER_BOX_DASHES` — otherwise the last dash ran into the first at the top-left, where
  the rect's stroke starts) (were
  round dots; "longer dots") — user request 2026-11-09). The first sort covers
  both completely. The group's `aria-label` reads "1. <sentence>: 3". The digit is centred
  on its **ink**, not its em box, by drawing it with the iso kit's `IsoText`
  (`dominant-baseline="central"` put it off-centre on iPhone, the same WebKit CJK em-box issue
  as the Learning plate; docs/ISO_ART_FRAMEWORK.md § "Text in the iso kit").
  *Code:* `SortBins.tsx` → `NumberPrint`, `BIN_NUMBER_SIZE`, `NUMBER_BOX`, `NUMBER_BOX_DASH`, `NUMBER_BOX_DASHES`, `NUMBER_BOX_RADIUS`.
- **All bin text is grey.** The number and the bubble's sentence share
  one ink, the framework's secondary-text grey `COLORS.textSecondary` (--muted) — user
  request 2026-11-09; they were `onSurface`. (`greyA` is too light on the pastels.)
  *Code:* `SortBins.tsx` → `PRINT_INK`.
- **Session counts, not library totals (changed 2026-10-29).** The bins used to sit under
  a level-bar tally of the account's whole library (Learning = U+T+C, Mastered), fetched
  from `GET /api/onDeck/categoryCounts`. That tally, its "gulp" animation and its
  `useCategoryCounts` fetch were removed with the redesign; the page no longer shows the
  library totals anywhere.
- **Floating.** All four platforms bob (IsoPlatform `floating`) **in sync**, their
  shadows on the page ground.
- **Drop-target cue.** While a card is held over a bin that bin **grows** to
  `ACTIVE_SCALE` (1.1, about its own box centre, on the tower plate's overshoot —
  `KEYCAP_POP_TRANSITION`), and settles back the moment the card is let go. The growth never moves the hit test (the rects are snapshotted at drag
  start, below). **Nothing changes colour** (user request 2026-10-29): the other bins no
  longer desaturate, and the held card no longer takes a `COLORS.scrim` wash.
  The flat held card itself shows nothing of the drag: it hides from the first move,
  because the scene draws the card instead (the carried card, below). It still
  tracks the pointer, hidden, on its spring (never React state, because the card must not
  re-render mid-drag) as the fallback if the scene cannot draw it. **The active bin is SortBins' own state**, not the page's: the drag handler
  calls `onHighlight` → the page's `highlightBucket` → `SortBinsHitTester.highlight`, so
  crossing platforms re-renders only the scene, and only the two memoized `SortBin`s
  whose `active` flipped. (As page state it re-rendered all of AddCardsPage on every
  crossing, and a quick sweep over several platforms lagged.)
  *Code:* `AddCardsPage.tsx` → `DraggableCard`, `highlightBucket`; `SortBins.tsx` →
  `SortBinsHitTester.highlight`, `SortBin` (memo), `ACTIVE_SCALE`, `.sort-bins__bin--active`.
- **The held card snaps to the bin in iso (hover ghost).** While a held card is over a
  bin (the same highlight that grows it), the bin draws **that card in iso**: a card-stock
  top card with the card's mini face (`TopCard`, the same one a sort places), one layer
  above the deck and lifted `PLACE_DROP_PX` (28px), hovering where a drop would set it down
  from (user request 2026-11-22). The carried card under the finger fades out
  (`.sort-bins__carried--over-bin`) and the ghost fades in, both over
  `HOVER_GHOST_FADE_MS` (120 ms); leaving the bin reverses both (the ghost fades back out, `leaving`). The bin still grows and says
  its sentence, and its caption moves up to the **ghost's** back corner
  (`bubbleTipFor(count, ghost)`) so it never covers the hovering card. `highlight(binId, card)`
  carries the held card; only the active `SortBin` gets a non-null `hoverCard`, so the
  memo still re-renders just the two bins whose state flipped. A drop falls from the ghost
  (next bullet).
  *Code:* `SortBins.tsx` → `HOVER_GHOST_FADE_MS`, `.sort-bins__ghost`, `.sort-bins__ghost-lift`,
  `SortBin` (`ghost`, `prevHoverCard`), `bubbleTipFor`; `AddCardsPage.tsx` → `DraggableCard`,
  `highlightBucket`.
- **A held card turns from flat to iso on its way up (the carried card).** From a drag's
  first move the bins' scene draws the held card, and the flat HTML card hides at once. Its
  **tilt** is a function of the pointer's height alone (user request 2026-12-18; from
  2026-12-14 it was iso from the first move): 0 where it was pressed on the dock, 1 at
  `FULL_ISO_Y`, where a pointer coming up first counts as over a bottom-row platform
  (Target / Mastered). It **reverses**: dragging back down flattens it. Sideways movement
  does nothing. The turn takes at least `MIN_TILT_TRAVEL` (40 scene px), so a card grabbed
  by its top edge does not snap.
  - **The turn is a camera move**, not a matrix blend (`carriedProjector`, on
    `iso/camera.ts`): yaw 0 → 45° and pitch 0 → `VIEW_PITCH`, while the scale goes from the
    regular face's size to the decks'. Tilt 1 is exactly the bins' fixed view.
  - **In the hand it is the regular face** (92×132, the 2–3 card pack's; user request
    2026-12-18): a compact card grows to it and a large one shrinks to it over
    `PICKUP_RESIZE_MS` (140 ms, instant under reduced motion), about the grabbed point.
  - **It is held above the pointer** (user request 2026-12-18), so the finger does not cover
    it: its bottom edge stays `HELD_CLEARANCE_PX` (24 client px) above the press, flat or
    iso (`carriedRaise`). It rises there from where it lay within the same 140 ms, off the
    dock or off a bin. Only the drawing is raised: the tilt, the highlight and the drop
    all still follow the pointer itself.
  - **It starts as the dock card.** At pickup it sits exactly over the flat card, wearing the
    dock's card stock (beige panel, diagonal wall, cast shadow). The wall and shadow fade out
    by tilt 0.5 and the panel by tilt 1, leaving a deck's plain top card. Sideways it hangs
    from the grabbed point and eases to being centred on the pointer.
  - **A card picked up off a bin** (`useBinCardMove`) has no dock slot (`snapshot()` with no
    `DockPickup`), so it stays iso everywhere.
  - Over a bin the carried card fades out and the bin's hover ghost (above) fades in. A drop
    on a bin falls from the ghost; a miss makes the flat card **snap** back into its on-deck
    slot and pop in there (scale 0.9 → 1, fading in — the Undo re-show's `settleIn` motion).
  - A move writes the position straight to the element and re-renders only `CarriedCard`,
    and only when the tilt changed. The screen → scene transform is read once, by `snapshot`.
  - It has its own portalled layer (`CARRIED_LAYER_Z`, 1001, beside the bubble layer), so it
    paints over the toolbar, the bin's caption and the on-deck cards (z 1000).
  *Code:* `carriedTilt.ts` → `carriedTiltAt`, `carriedRaise`, `HELD_CLEARANCE_PX`, `carriedProjector`, `MIN_TILT_TRAVEL`;
  `CarriedCard.tsx`; `SortBins.tsx` → `SortBinsHitTester`, `DockPickup`, `FULL_ISO_Y`,
  `PICKUP_RESIZE_MS`,   `CARRIED_LAYER_Z`; `AddCardsPage.tsx` → `carryCard`, `DraggableCard` (`onFirstDrag`,
  `onCarry`); `useBinCardMove.ts`; `src/components/miniCardStock.ts` → `STOCK_DEPTH`.
- **Hit test.** On the diagonal the bins' screen boxes overlap heavily, so the drop test
  is done on the **iso floor**: SortBins hands the page a `SortBinsHitTester` through
  `hitTesterRef`; at drag start it snapshots the scene's screen transform (`snapshot`),
  and each move maps the pointer back onto the world floor (z 0) and picks the platform
  nearest to it, within `HIT_MARGIN` (2 world units — about the gap, so a drop in a gap
  lands on the nearer neighbour). A pointer over a tall deck still maps inside that
  bin's own platform. The highlight and the drop share the one snapshot.
  *Code:* `SortBins.tsx` → `SortBinsHitTester`, `HIT_MARGIN`, `distanceToRect`;
  `AddCardsPage.tsx` → `binHitTesterRef`, `snapshotBucketRects`, `checkBucketCollision`.
- **A drop despawns the card; the deck plays the place animation.** On release over a
  bin the card is sorted **at once** (`DraggableCard` `onDrop` → `handleSortCard`): it is
  resolved and unmounts where it was let go, leaving its well empty, and a
  pack-completing drop starts the pack exit (§4.1) in the same frame. Nothing travels to
  the bin — the dropped card simply vanishes (user request 2026-10-29; a portalled
  "falling ghost" used to glide it onto the deck). The bin's deck grows in the same
  render, and its new top card (the dropped word's mini card) **falls from the hover ghost**
  onto the deck: the ghost is already showing it `PLACE_DROP_PX` (28px) up, so the drop
  removes the ghost with no fade and the top card falls from that height at once — an
  ease-in fall, then the small settle bounce, 320 ms, no delay
  (`.sort-bins__placed--from-hover`). The bin tells a drop from the card merely leaving
  because the hover clears and the deck grows in **one batched render**
  (`onHighlight(null)` + `onDrop` → `handleSortCard`'s synchronous `adjustTally`): a rise
  whose new top card is last render's `hoverCard` is a drop from the ghost. Any other
  rise keeps the older set-down — fading in from 28px above after a 120 ms beat
  (`PLACE_DELAY_MS`, `sort-bins__placed`). None of it animates under reduced motion. Until it lands, the deck under it keeps
  its OLD top card and face (or the bare platform and its number), which the new card then
  covers (`placingFrom`, cleared on the animation's end). **Undo** taking a card back off
  plays it **backwards**: the old top card, still showing its word, lifts off and fades
  out over the deck as it now stands — whose new top card, the one underneath, shows its
  own face (`.sort-bins__lifted`, `lifted`, which keeps the removed card since `cards` no
  longer holds it). Any other fall (more than one card at once) just redraws.
  *Code:* `AddCardsPage.tsx` → `DraggableCard`, `handleSortCard`, `adjustTally`;
  `SortBins.tsx` → `PLACE_DROP_PX`, `PLACE_MS`, `PLACE_DELAY_MS`, `.sort-bins__placed`,
  `.sort-bins__placed--from-hover`, `SortBin` (`placingFrom`, `lifted`, `placeFromHover`).
- **Moving a sorted card (a sort amend)** (owner request 2026-12-14). Dragging on a bin
  that holds cards **picks its top card back up**: the last word sorted there this visit.
  **Pressing** the bin (a tap and hold) lifts its top card off the deck to the
  hover-ghost height, like the Undo lift-off but without fading, and it rests there while
  the finger does; released without a drag, it settles back (user request 2026-12-14;
  `useBinCardMove` → `pressedBinId`, `SortBin` → `topCardPressed`, `.sort-bins__press`).
  The press must travel `PICKUP_SLOP_PX` (6px) to become a drag, so a tap moves nothing.
  At that point the card **snaps** off the deck, mid-lift or not: SortBins draws the deck without the held card (`heldFromBinId`),
  and `SortBin`'s `topCardHeld` suppresses the Undo lift-off that a one-card drop would
  otherwise play, since the card is already in the hand (user request 2026-12-14). It
  follows the finger in iso as the carried card (the bullet above). Over **any** bin, the
  one it came from included (user request 2026-12-14), it behaves like a dock drag: the
  bin grows, speaks its sentence and draws the card as its iso hover ghost. Released over its own bin, the card is
  set back down from the ghost with **no** server call (`useBinCardMove` → `finish`
  sends `onMove` only for a different bin).
  - **The only release that does anything is on another bin.** The card moves to the top of
    that bin's deck, set down from the ghost. The page issues a **sort amend**,
    `POST /api/starterPacks/amendSort { cardId, bucket, language }`
    (`StarterPacksService.amendSort`). It rewrites the card's history to exactly what a
    fresh sort into the new bucket seeds: `sortSeedTypedMarkHistory`, and `{}` for
    Unfamiliar. A re-`sort` cannot do this, because `sortCard` leaves an existing Learning
    row's history alone when the bucket seeds nothing, so a Target → Unfamiliar move would
    keep the Target seed. The amend 404s unless the card is a visible `library` row; it
    never creates or promotes a row. ⚠️ Like the sort seed, it **replaces** the whole
    history: a promoted provisional card sorted as Unfamiliar kept its earned marks, and an
    amend loses them.
  - **Any other release** (the bin it came from, the dock, the sky, a cancelled pointer):
    the card drops back onto its own deck (the normal set-down).
  - **The client keeps the stacks.** The move is made in the session decks at once and
    nothing is re-read. The pack's leveling record (§6, `packBucketsRef`) follows the card.
    A pack still on deck completes with the bin the card ended in. A pack that has already
    completed keeps the level its signal set: no recompute (owner 2026-12-14).
  - **An amend is its own Undo step** (owner 2026-12-14, §4.6). Undo moves the card back to
    the bin it came from (an amend back to the old bucket), and a further Undo un-sorts it.
    Amends share the 4-deep stack with sorts and skips.
  - **Ordering.** Every request about one card (sort, amend, undo) is queued behind the
    previous one for that card (`chainCardRequest`), so an amend never reaches the server
    before the sort that made the row. An amend queued behind a request that **failed** is
    not sent (`SKIPPED_AFTER_FAILURE`), because that failure's rollback takes the amend back
    too. A failed sort takes back every later amend of its card and lifts the card off
    whichever bin it is on now. A failed amend sends the card back to the bin it came from,
    together with any later amends. A failed Undo of an amend puts the card back on the
    bin it was moved to.
  - An **empty** bin stays a toy (below): `ToyPlatformDrag` is `disabled` while its bin
    holds cards.
  *Code:* `useBinCardMove.ts` → `useBinCardMove`, `PICKUP_SLOP_PX`;
  `SortBins.tsx` → `onTopCardGrab`, `heldFromBinId`, `shownDecks`, `.sort-bins__grab`;
  `AddCardsPage.tsx` → `handleAmendSort`, `moveCardBetweenDecks`, `chainCardRequest`,
  `handleUndo` (the `amend` branch), `handleSortCard` (its rollback);
  `starterPacksApi.ts` → `amendSort`; `server/services/StarterPacksService.ts` →
  `amendSort`; `server/controllers/StarterPacksController.ts` → `amendSort`.
- **Toy drag.** An EMPTY platform can be grabbed and tugged like a toy (user request
  2026-12-13). A platform holding cards picks its top card up instead (above).
  It follows the finger through a **rubber band**: it moves `TOY_GIVE` (0.9) of the
  finger's travel near rest, and less the farther it gets, approaching but never reaching
  `TOY_REACH` (64 viewBox px). A 20px pull moves it ~14px, 60px ~29px and 150px ~43px (loosened from 28 / 0.7 the same day). The
  whole bin moves together: platform, shadow, deck and number. On release it **springs
  back** (an underdamped spring, stiffness 520, damping 14, damping ratio ~0.31), so it
  overshoots rest and wobbles before it settles. Grabbing it mid-wobble picks it up where it
  is. Under reduced motion the release snaps it straight home. It is purely cosmetic: it
  never sorts anything, and the drop hit test (`SortBinsHitTester`) keeps reading the
  resting positions. The offset lives on its own `<g>` (`.sort-bins__toy`), between the bin
  slot (the page's entrance slide) and the bin (its active-hover scale), and it is written
  as an SVG `transform` attribute without a React render, so none of the three transforms
  replaces another.
  *Code:* `ToyPlatformDrag.tsx` → `ToyPlatformDrag`, `rubberBand`, `TOY_REACH`, `TOY_GIVE`,
  `SPRING_STIFFNESS`, `SPRING_DAMPING`; `SortBins.tsx` → `SortBins` (the `.sort-bins__toy`
  wrapper).

### 5.3a Learning supply glow — REMOVED 2026-10-29

The Learning tally pill's yellow "you arrived short of cards" halo went with the tally
(§5.3). The "short of cards" signal now lives on acp's entry point instead: td's menu row
Add Cards key wears a red notification dot while the core world is under the due-today
target — the §5.4 goal line's own condition (`DeckTowerPage` → `addCardsNotify`;
[DECK_TOWER.md](./DECK_TOWER.md) § "The menu row"). It hopped on low core Learning until 2026-12-14. The glow recipe
(`src/theme/lowSupplyGlow.ts`) outlived it as the dictionary cdp's `LearningToggle` add nudge
until both were deleted 2026-11-10. Since 2026-11-14 acp's due-today goal counts the
learner up to the due-today target (§5.4).

### 5.4 Due-today prompt (added 2026-11-14 as notifications; moved onto the sky 2026-12-13)

acp aims a learner at about **25 cards due at the start of the day** (`DUE_TODAY_TARGET`)
and warns them off taking on too many. Both messages are painted on the sky in the
**rating prompt's slot** (§ Rating prompt): the same `SortPrompt`, type and ink, so no
banners. They appear only once the learner has graduated the `sortRatePrompt` soft intro
(12 acp visits over 12+ days, [SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md)); before
that, the slot shows only "Rate each card 1–4 on how well you know it" (owner,
2026-12-13).

**Due today** = the core world's off-cooldown cards in **all four** utcm bands (the Deck
Tower's Learning-deck figure) + the cooling cards that come off cooldown **before the next
04:00 local** reset + this visit's sorts into **Unfamiliar, Target or Comfortable**.
**Mastered sorts do not count** (owner, 2026-11-14), because they start a 180-day cooldown.
The arrival figure is one read of `GET /api/onDeck/flpReadyCounts?ignoreFocus=1` on mount
(made only once graduated): focus mode would scope it to today's 25-card set, and this is
about every card due. Cooling cards are filtered to the 04:00 boundary on the client from
the response's 24 h `upcoming` schedule. The visit's sorts are added on the client from the
bins' session decks (§5.3), so Undo is accounted for, and nothing is re-read. The read is
`src/features/discover/useDueTodayCount.ts` → `useDueTodayCount`, shared with td's Add Cards
notification dot, which is up exactly while a learner would arrive on the **Goal** line
(core due today under 25; not gated on the soft intro — [DECK_TOWER.md](./DECK_TOWER.md)
§ "The menu row").

| Graduated learner, cards due today | Sky slot shows | Copy (owner, 2026-12-14) |
|---|---|---|
| under `DUE_TODAY_TARGET` (25) | **Goal**, counting down as counted sorts land | "Sort at least {n} new cards to get to at least 25 cards!" — one sentence throughout; only {n} updates |
| 25 – 39 (the target band) | the rate prompt again (owner, 2026-12-13) | "Rate each card 1–4 on how well you know it" |
| ≥ `DUE_TODAY_WARN_AT` (40): on arrival, or once a counted sort carries it over (owner, 2026-11-14) | **Warning**; Undo back under 40 takes it down | On arrival: "You already have {total} cards due today. Don't burn yourself out!" After sorting: "You have {total} cards due today. Don't burn yourself out!" |

- The text is not interactive (drags pass through it), so nothing is dismissed: the line
  just tracks the count.
- The rate prompt also shows in **set mode** (§5.2.1) and when the route's language is not
  the account's (the ready counts are read for the account's language), while the arrival
  read is in flight, and if it fails — a failed read shows no number rather than a wrong one.

*Code:* `src/features/discover/dueTodayTarget.ts` → `DUE_TODAY_TARGET`,
`DUE_TODAY_WARN_AT`, `DUE_TODAY_COUNTED_BUCKETS`, `nextStudyDayStart`, `countDueToday`,
`countedSessionSorts`, `dueTodayState`, `dueTodayGoalCopy`, `dueTodayWarningCopy`,
`dueTodayPromptCopy`; `useDueTodayPrompt.ts` → `useDueTodayPrompt`; `AddCardsPage.tsx` →
`ratePromptIntro`, `dueTodaySorts`, `dueTodayLine`, `SortPrompt`;
`src/api/flpReadyCounts.ts` → `fetchFlpReadyCounts` (`ignoreFocus`);
`server/controllers/OnDeckVocabController.ts` → `getFlpReadyCounts`. *Tests:*
`src/__tests__/dueTodayTarget.test.ts`.

### 5.1 Skip is a de-emphasized action, not a drag target
- Skip is a small lowercase **"skip" keycap at the right end of the toolbar** (undo · skip,
  top-right over the bins — §4.9) — not a drag bin. The intent is to
  **de-emphasize** skipping as an option.
- Client implementation: `src/features/discover/AddCardsPage.tsx` → `SortToolbar`,
  `handleSkipPack`.
- Pressing Skip **defers all remaining unsorted cards in the current pack** at once,
  then advances to the next pack. (Already-sorted/locked cards in the pack are
  unaffected — they were never the user's to sort.)
- Each deferred card is recorded **individually**, so it appears on its own in the
  skipped-cards sheet (§5.1a, §7) and can be brought back one at a time.
- A skip carries **no level signal**. Users skip for any number of unknown reasons
  (not interested, distracted, undecided), so a skip must never move the level
  estimate up or down.

### 5.1a Hidden: hold Skip for the skipped-cards sheet
- **Pressing and holding Skip for 2 s** (`SKIP_HOLD_MS`) opens a bottom sheet listing the
  user's currently-skipped cards for the language. It is **deliberately undiscoverable**:
  no label, tooltip, onboarding, or resting-state hint advertises it. Feedback appears
  only once a press is under way: the button's outline traces over the 2 s
  (`HoldProgressRing`, the same timer the sheet's cards use), and a 10 ms vibration fires
  when the sheet opens, on devices with the Vibration API (Android; iOS Safari and
  desktop get none).
- **Only a tap skips.** A press released within 250 ms (`useLongPress`'s `tapMaxMs`) is a
  tap and skips the pack as in §5.1. A press released after that but before 2 s is an
  abandoned hold and does **nothing**. A hold that completes opens the sheet and never
  also skips (the click that follows it is swallowed).
- Inside the sheet:
  - **The cards look like acp's on-deck cards**: the same tower card stock (cream rim,
    beige panel, one thick outlined panel with a cast shadow — `sortCardStockSx`) and the same staggered
    levitation, so a skipped word reads as the card it was on deck. The sheet is white, so
    the cast shadow is the iso shadow tone of white (`shadowTone(COLORS.white)`), not the
    time-of-day `look.groundShadow`. No desktop hover raise, and the bob stops while a card
    is held so the recycle ring traces a still outline.
  - **Tap a card** → the eip for that word (the same opener as an on-deck card's info
    button, §4.7). The eip stacks above the sheet (`depth` 1).
  - **Hold a card for 1.5 s** (`RECYCLE_HOLD_MS`) → a ring traces the card's outline over
    the hold, with a **"recycling…"** label above the card. When the ring closes, the
    card is recycled (its `discover_skips` row is cleared) and fades out of the list.
    Letting go early, moving more than 10 px, or scrolling abandons the hold. As with Skip,
    only a press released within 250 ms counts as the tap that opens the eip; a longer
    abandoned hold does nothing.
  - **Recycle all** → every skipped card back to the supply
    (`POST /api/starterPacks/:language/recycleSkips`).
  - **Header row** (shown only while the list is non-empty): a one-line instruction,
    *"Press and hold to recycle back into Add Cards."*, sits on the left
    in-line with **Recycle all** on the right (`SkippedCardsSheet.tsx` →
    `skipped-cards-sheet__hold-instructions`). It is the only on-screen mention of the
    card-level hold; the sheet itself stays hidden.
- Recycled cards are **not** pushed into the current session's queue. They rejoin the
  server supply and arrive through later `fetchNextPack` calls.
- The sheet re-fetches the list each time it opens (it is mounted only while open). A
  failed recycle re-fetches instead of guessing where to restore the card.
- Code: `src/features/discover/AddCardsPage.tsx` → `skipPress`, `SKIP_HOLD_MS`;
  `src/features/discover/SkippedCardsSheet.tsx` → `SkippedCardsSheet`,
  `RecyclableSkippedCard`, `SKIPPED_CARD_STOCK_SX`; `src/features/discover/sortCardStock.ts`
  → `sortCardStockSx`, `cardLevitateKeyframes`, `LEVITATE_PHASES_MS`; `src/hooks/useLongPress.ts` → `useLongPress` (tap vs. hold,
  click swallowing); `src/components/HoldProgressRing.tsx` → `HoldProgressRing` (the
  outline-tracing hold timer, sized to its host); `src/utils/haptic.ts` → `quietHaptic`. Server:
  `POST /api/starterPacks/:language/recycleSkip` → `StarterPacksController.recycleSkip` →
  `StarterPacksService.recycleSkip`.

### 5.2 When skipped cards come back
Skipped cards do **not** re-enter the sort flow automatically (this **replaces** the
earlier "recycle once in-level cards run out" rule). A skipped card returns only when
the user **chooses** to bring it back, in one of three ways:

- **Recycle all** — a button in acp's hidden skipped-cards sheet (§5.1a) clears the
  user's skips for the language, returning all of them to the normal supply as fresh
  single-card fallback packs.
- **Recycle one** — holding a card in the hidden skipped-cards sheet (§5.1a) clears just
  that card's skip.
- **Inside an authored pack** — a skipped card that happens to belong to an authored
  pack is shown draggable again (§4.5); sorting it there also clears its skip.

---

## 6. Adaptive leveling

### 6.1 Cold start, then a client-owned target level
- Every user starts at the **lowest level they have not yet cleared** for that
  language (§2), computed from their existing account state (mastered/library cards)
  the moment they enter the flow.
- From that point on, the **running target level lives on the client**, not
  recomputed from account state on every request. The client tracks it for the
  rest of the session and tells the server what to serve next.
- The target **moves in either direction** — there is no upward-only constraint.
- Two competing failure modes bound the adaptation (§2): the target must not
  **overshoot** above the user's real level, and it must not **undershoot** —
  leaving an advanced user stuck at a low level for too long.

### 6.2 A SortPack is one signal
- A **SortPack counts as exactly one signal**, however many of its (up to 4) cards
  get sorted — never one signal per card.
- The rule is a deliberately **naive ladder — no streaks, no thresholds, no counters** —
  read from the hardest verdict in the pack down (per-bin scores user-chosen 2026-11-09:
  Unfamiliar −1, Target 0, Comfortable +1, Mastered +1):
  - **Any Unfamiliar card in the pack** makes the whole pack's signal negative, whatever
    else is in it. The target drops to **(that pack's level) − 1**. One unknown word at
    the level is enough.
  - Otherwise, **any Target card** makes the pack **neutral**: the level was pitched
    right, and the target stays where it is.
  - Otherwise (every sorted card Comfortable or Mastered) the pack is positive and raises
    the target to **(that level) + 1** immediately.
- **Skips carry no signal** (§5.1) — a pack that is skipped, or partially skipped
  with no sorted cards in it, moves the target in neither direction.
- **Only cards still sorted count.** Undo (and a failed sort's rollback, §4.6) takes the
  card's bucket back out of `packBucketsRef`, so a sort that was undone never steers the
  pack's signal: Undo a sort, then Skip the rest, and the pack carries no signal. A failed
  Undo puts the bucket back. Undo does **not** withdraw a signal a pack already gave when
  it completed. That signal was applied when the pack left, and Undo leaves it in place.
- *Code:* `AddCardsPage.tsx` → `applyPackSignal`, `recordPackBucket`, `forgetPackBucket`.
- The new target is always computed as **(the completing pack's own level) ± 1**,
  never as an increment of whatever the client's current running target happens to
  be — the two can differ because a replacement pack may already be in flight (see
  §6.4), and anchoring on the completing pack's level keeps the adjustment from
  compounding on a value that's already stale.

### 6.3 Cards are matched to the level
- The user is normally served cards **at the current target level**.
- Cards too easy or too hard relative to the target are not served during normal
  operation.

### 6.4 Supply order, running out of in-level cards, and queue lag
- **At the target level, authored packs are served first**, then **system fallback
  single-card packs** for the remaining un-sorted, un-skipped words at that level
  (§4.5). The two groups order by **different authorities**, and this is deliberate:
  - **Authored packs: curation order (`sort_packs."packOrder"`, ascending).**
    `packOrder` is a human teaching sequence (applied within each pack's derived level
    = its hardest card's difficulty, migration 177) — packs at a level are written to build
    on one another — so nothing derived may reorder them. Applied once, in
    `SortPacksDAL.fetchPacksAtLevel`'s `ORDER BY`; `getNextPacks` consumes that order
    as-is and does **not** re-sort.
  - **Fallback singles: colloquial register — highest `frequencyScore` first**
    (natural/colloquial words before literary ones), cards with no score last, ties
    by card id. These are machine-selected words with no curation order to respect,
    so a derived ordering is the best available. Applied in `StarterPacksDAL.findSupplyRows`'s
    `ORDER BY`.

  > Authored packs were briefly re-sorted by mean `frequencyScore` inside
  > `getNextPacks`, which overrode `packOrder` on all but exact ties and made the
  > curation sequence effectively dead. Removed — if a level's packs are coming out
  > in the wrong order, fix their `packOrder`, not the serve path.
- When the user has **sorted all packs at their level**, the flow **offers packs from
  adjacent levels** so the user always has something to sort (§4.4), serving them **as
  close to the target level as possible** — exhaust the nearest levels first and only
  reach further out as those deplete. The user should drift away from the target level
  as gradually as the available cards allow.
- Previously skipped cards do **not** become eligible again here. They re-enter the
  flow only by explicit user action (§5.2), never automatically.
- Because the client always keeps a small queue ready ahead of the user (§4.3), a
  target-level change triggered by the pack now on deck only affects the
  **replenishment requested after it** — the pack already sitting in the buffer was
  fetched at the prior target and still gets shown. A one-pack lag on every level
  change is expected and acceptable.

### 6.5 Adaptation must not disturb the on-deck card
- A target-level change changes which cards are **served next**. It must never
  reorder, swap, or remove the card the user is currently looking at (restates §4.2
  from the leveling side) — it only affects the pack requested to replenish the
  queue after the change.

---

## 6.6 Manual level override — REMOVED 2026-11-21

There is **no manual level control**. Leveling is always the adaptive target of §6.1–§6.4.
Until 2026-11-21 the toolbar opened with a **level pill**: a dropdown of Auto plus one
entry per level, drawn as the six-triangle `DifficultyMeter`, with a soft-introduction
"DIFFICULTY" caption under it (si `sortDifficultyCaption`). It was removed, along with the
meter, when word `difficulty` stopped being shown to learners anywhere (owner's call
2026-11-21; the eip's Difficulty meter went at the same time, docs/DEFINITION_MAPPING.md).
`difficulty` still drives this leveling invisibly: a pack's `level` is derived from its
cards' det `difficulty` (docs/SORT_PACKS_IMPLEMENTATION.md).

- Client implementation: `src/features/discover/AddCardsPage.tsx` — `autoLevelRef` (running
  target) and `packBucketsRef` (per-pack bucket outcomes this session, from which
  `applyPackSignal` derives the pack's one ±1 signal — there is no streak/threshold
  state), bounded by `src/features/discover/difficultyLevels.ts` →
  `MIN_DIFFICULTY_LEVEL` / `MAX_DIFFICULTY_LEVEL`. Server: `StarterPacksService.getNextPacks`'s
  `requestedLevel` (the level to center supply on — the client's tracked target) and
  `manual` parameters, threaded through `GET /api/starterPacks/:language` (`level`/`mode`
  query params) and `POST /api/starterPacks/nextPack` (`level`/`mode` body fields) via
  `StarterPacksController`. The client never sends `mode: "manual"` any more; the server's
  pinned-level branch (no drift) is unused (docs/DEFERRED_WORK.md). `estimateLevel` is
  called **only** for the cold-start seed (§6.1) — never again mid-session.

---

## 6.7 Client API module — `src/features/discover/starterPacksApi.ts`

acp (`AddCardsPage.tsx`) and its `SkippedCardsSheet.tsx` reach the server through this
one module. It exports `fetchStarterPacks` / `fetchNextPack` / `sortCard` / `skipPack` /
`undoSort` / `fetchSkippedCards` / `recycleSkips` / `recycleSkip` (`fetchQuickMarkPage` was
deleted with Quick Mark, 2026-11-14).
(`recycleSkip` is used only by `SkippedCardsSheet.tsx`, acp's hidden sheet — §5.1a.)

Two rules it exists to enforce:

1. **One spelling per endpoint.** Each page previously hand-rolled its own
   `fetch(`${API_BASE_URL}/api/starterPacks/...`)` + `res.ok` ladder, so the same
   endpoint was written three different ways and a path or payload change had three
   places to miss.
2. **No `token` in the signature.** Calls go through the shared transport
   `src/api/http.ts`, which reads the bearer token fresh at call time. The pages used to
   keep an `authHeaders = useMemo(..., [token])` whose identity churned every ~15 minutes
   on a silent token refresh, dragging that churn into every callback dep array that
   touched it — the failure mode CLAUDE.md's "Never reload/reset a page on a silent token
   refresh" rule exists to prevent. Load effects key on `isAuthenticated`, never `token`.

API paths are camelCase; they must stay in step with `server/routes/starterPacksRoutes.ts`.

---

## 7. Skipped cards (no page — the hidden sheet only)

- Skipped cards are reached **only** through acp's hidden skipped-cards sheet (§5.1a):
  hold the Skip button for 2 s. There is **no Discover tile and no route** for them.
  The `/discover/skipped/:language` page (`SkippedCardsPage`) and its Discover bento
  tile were removed 2026-10-12, when the sheet became the sole entry point.
- The sheet lists **all words the user has currently skipped** in the route's language
  (§3), newest skip first (`StarterPacksService.listSkipped`). A card that has since
  been sorted or recycled (by any path) no longer appears.
- The removed page let a learner sort a skipped card straight into Learning /
  Already Learned from a tap popup. The sheet does not: tap opens the eip, and getting a
  skipped word into a bucket means recycling it and sorting it when it comes back.

---

## 8. Acceptance criteria (testable)

1. **Cold start:** a brand-new user entering the flow is shown the easiest cards, not
   hard ones.
2. **Per-language isolation:** a user's progress/level in one language does not affect
   the cards or level shown in another.
3. **Immutability:** while a pack is on deck, no background event changes, reorders, or
   removes its cards; a card leaves the pack only via a user sort, and the pack
   advances only when all its cards are sorted or it is skipped.
4. **No wait:** after a pack is finished, the next pack is on screen with no perceptible
   network delay; the client always has ≥1 pack ready behind the on-deck pack.
5. **Band bins:** sorting a card into a bin lands it in that bin's utcm band immediately
   (Unfamiliar, Target, Comfortable or Mastered on the core bar; reading/writing stay at 0).
6. **Skip is de-emphasized and signal-free:** Skip is a small keycap in the toolbar
   (not a drag target); pressing it defers all remaining unsorted cards in the pack and never
   changes the user's level estimate, in any quantity.
7. **Pack composition:** a pack shows up to 4 cards (no sentence); cards already in the
   library render locked with a "sorted!" watermark; a pack whose cards are all already
   sorted is never served.
8. **Authored-first supply:** at a level, authored packs are served before system
   fallback single-card packs.
9. **Level adaptation:** a finished pack contributes exactly one signal — any Unfamiliar
   card in it drops the target to that pack's level minus 1; otherwise any Target card
   holds the target; otherwise (all Comfortable/Mastered) it rises to that level plus 1.
   There is no streak or threshold to accumulate: one pack, at most one ±1 move. A skipped (or partially skipped, signal-less)
   pack changes
   nothing. The new target is always anchored on the completing pack's own level, not
   an increment of a possibly-stale running target.
10. **Out of in-level cards:** when the in-level pool is exhausted, the user is served
    nearest adjacent-level packs rather than hitting a dead end.
11. **Skips never auto-return:** skipped cards re-enter the flow only via the hidden
    skipped-cards sheet (Recycle all / hold-to-recycle) or when shown inside an authored
    pack — never automatically.
12. **Skipped sheet truthfulness:** a skipped card appears in the skipped-cards sheet
    until it is sorted or recycled, then disappears from it.
13. **Pack shown once:** a pack the user has finished or skipped is never served again.
14. **Per-card undo:** undo reverses one card action at a time — a sort **or** a skip —
    up to 4 actions back, restoring the card (bringing its pack back on deck if needed)
    and clearing any seen mark.
15. **Never empty:** under normal data volumes the user can sort indefinitely without
    reaching an "all sorted" state.
16. **No visible level:** there is no level control or readout on the page (removed
    2026-11-21, §6.6); leveling is always adaptive.
17. **Session decks:** all four bins start empty (the bare platform with its number) on every visit; a
    drop onto a bin adds one layer to its deck and one to its printed count as the card
    lands, Undo takes one back off, and a skip changes neither.
18. **Undo/level interaction (known simplification):** undoing a card action does not
    reverse any level-target change that action's completing pack already triggered —
    the target it moved to stays in effect. See `AddCardsPage.tsx`'s
    `applyPackSignal`.
19. **Hidden skipped sheet:** holding Skip for 2 s opens the skipped-cards sheet without
    skipping the pack, its outline tracing over the hold; nothing at rest advertises the
    gesture, and it is the only way to reach skipped cards. Holding a card in the sheet
    for 1.5 s recycles it; tapping it opens the eip.
20. *(Retired 2026-10-29 with the ⊞ expand button — §4.8.)*
21. **Time of day:** the page's ground, cast shadows and ground ink follow the Deck
    Tower's clock (and a feature tester's pinned phase) through day and night (§4.9); the cards stay cream in every phase.
