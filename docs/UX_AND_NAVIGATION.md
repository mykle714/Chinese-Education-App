# UX & Navigation

Umbrella reference for how users move through the app and how the mobile shell
behaves. This is the index for the navigation archetypes, the scrollable-page
layout, and the global touch/scroll/selection rules. Start here, then drill into the
specific doc.

## Sub-documents

| Concept | Doc | One-liner |
|---|---|---|
| **App navigation structure** | [NAVIGATION.md](./NAVIGATION.md) | No hamburger/sidebar; nav is the footer tabs, left to right — **Flashcards** (`/`, the Deck Tower), **Lessons** (not built: a tap shows a "Coming soon!" bubble, no navigation), **Dictionary**, **Menu** (no route: raises the Menu popover, a list of rows to Reader (whose collections include Adventures), Arena, …; Add Cards, Word Map (a "Coming soon!" bubble) and Community are keys in td's menu row under the header) — + back-arrow drill-ins (each lights its parent tab via `routeMeta.footerTab`; Menu's drill-ins go back in history). Add Cards is a Deck drill-in; a saved card opens in place over td's cards page as td's card view (no route; DECK_TOWER.md § "The card view"). Account is a sheet raised from td's header avatar (Logout and Settings live in it). |
| **Active-duty pages** | [ACTIVE_DUTY_PAGES.md](./ACTIVE_DUTY_PAGES.md) | Registry of every page/surface reachable from td (`/`) with its entry chain, plus flagged-off pages and orphans awaiting a deprecation decision. The lookup cache for CLAUDE.md's "Unreachable components" check. |
| **Scrollable footer-tab layout** | [MOBILE_TAB_SCREEN_LAYOUT.md](./MOBILE_TAB_SCREEN_LAYOUT.md) | Every footer-tab page uses `MobileTabScreen` (header scrolls away inside the scroll area). Dictionary uses it scrolling, Lessons (a td Tier-2 placeholder) with `scrollable={false}`; td (`/`) mounts it with `scrollable={false}`. |
| **Drill-in page archetypes** | [LEAF_NODE_PAGES.md](./LEAF_NODE_PAGES.md) | Two back-arrow archetypes. **Leaf** (`LeafPage`): down arrow, no footer, back-arrow-only exit, slides up/down. **Node** (`NodePage`): left arrow, keeps footer, slides in/out to the right. Rule of thumb: no footer ⇒ leaf, has footer ⇒ node. |
| **eip bottom-sheet gestures** | [EIP_SHEET_GESTURES.md](./EIP_SHEET_GESTURES.md) | `SheetPanel`'s height model: three stops (0 / default / max) with the default height as the floor, one snap rule, the resize-vs-scroll mode lock, and release momentum that stops at the default height instead of dismissing. |
| **Add Cards (Discover flow)** | [DISCOVER_FLOW.md](./DISCOVER_FLOW.md) | `/discover/sort/:language` drag-to-sort page (acp), a Deck drill-in reached from td's menu row (Add Cards key): footerless node page (no back arrow: the flp's gold exit plate, bottom-right, is Back → `/`, NodePage `backPlate`), hosting the skipped-cards sheet and the due-today prompt. |
| **Soft introductions (si)** | [SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md) | A minor UI element styled one way (intro) for a learner's first encounters, then another (graduated) once both a visit count and a day count are met. Per-device localStorage only; feature testers pick Auto / Force intro / Force graduated in Settings → "Soft introductions" (under "Enable testing features"). |
| **Deck Tower** | [DECK_TOWER.md](./DECK_TOWER.md) | `/`, the app's landing page and the footer's Flashcards tab: the Learning deck (off-cooldown cards) drawn as an isometric tower of cards on a platform, in the "Good Job!" art style (flat three-tone shading, no outlines). Built from the iso art framework. The floor plate is a decorative LEARNING label (it switched to a Mastered deck until 2026-12-13). Tapping the Learning tower studies it in place — the camera dives onto the top card and the flp is laid over it, no route change (§ Studying the tower). Once per launch it opens behind the **launch screen** ([LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md)): a solid sky colour with a pawn dropping onto a mini platform, which opens with a circle onto td once td is ready — onto td's **home screen** ([HOME_SCREEN.md](./HOME_SCREEN.md)) when the cold start landed on `/`, from which a swipe down enters the tower. |
| **Notifications** | [NOTIFICATIONS.md](./NOTIFICATIONS.md) | The app's one notification system (`useNotify`), replacing MUI Snackbar: tailless hint-bubble banners pinned under the page header at the phone frame, auto-hiding or sticky, updated in place by id. |
| **Iso art framework** | [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) | The "Good Job!"-style SVG kit in `src/features/deckTower/iso/`: projection and geometry, one component per object (platform, card, card stack, pawn), the single light and the one shadow rule (`IsoShadow`), levitation, and the palette. |
| **WebKit smoke tests** | [WEBKIT_SMOKE_TESTS.md](./WEBKIT_SMOKE_TESTS.md) | On-request headless WebKit (iPhone descriptor) Playwright tests — `npm run test:webkit` — over sign-in → Deck Tower, the flp's first mark, and the footer tabs + Menu popover, because the iOS app will render in WKWebView. How to run, what each spec covers, the driving gotchas, and the known WebKit bug held by `test.fail`. |

---

## Touch & Scroll (mobile)

This is a mobile-first app built around drag gestures. Components you create should
default to `touchAction: "none"` so background/empty-area touches don't trigger the
browser's native pan/scroll (which fights the drag interactions). Only set a
scroll-permitting value (`auto`, `pan-y`, etc.) on a component when explicitly told
it should be scrollable.

⚠️ **But a container that IS scrollable must scroll natively.** `touch-action: none`
on a scroller means something has to move it from JS, and a `scrollTop += dy` inside a
non-passive `touchmove` runs on the **main thread** — so the scroll advances only as
fast as the main thread finishes each frame, and any render/layout work in the content
becomes visible stutter. Use `pan-y` (+ `overscroll-behavior: contain`) and let the
compositor pan it; if a gesture handler must also claim some of those touches, have it
`preventDefault()` only the ones it actually takes, on the gesture's first (cancelable)
move. Learned from the decks sheet, 2026-08-24 — see
[EIP_SHEET_GESTURES.md](./EIP_SHEET_GESTURES.md) § "Only `resize` is driven by JS".

**The app shell is non-scrollable by default — scrolling is opt-in per page.**
`html`/`body` are pinned to the visible viewport with `overflow: hidden` (see
`src/index.css`), and `#root` is the only shell-level scroller (`100dvh`,
`overflow-y: auto`, in `src/App.css`) — it exists solely to reveal the desktop
phone card and never scrolls on mobile. A page that needs to scroll must provide
its **own inner scroll container**; nothing should make the whole page (header +
footer) scroll. For footer-tab hub pages this container is `MobileTabScreen`'s
`ScrollArea`. Never reintroduce `overflow-y: auto` / `min-height: 100vh` on
`html`/`body` — that lets the entire app scroll and drags the scroll-away header
and the footer bar with it.

> ⚠️ **A scroll container needs a DEFINITE height, and on the `plain` shell that means
> `100dvh`, not `100%`.** `Layout`'s non-frame branch (`src/components/Layout.tsx`)
> wraps the page in a column flex box with **`minHeight: 100dvh` and an auto height**,
> so a child's percentage height has no definite parent to resolve against: the box
> silently grows to its content, `overflowY: auto` never engages, and the pinned
> `html`/`body` clip the overflow instead. The symptom is a page that renders correctly
> but simply will not scroll. Frame-shell pages don't hit this — `MobileTabScreen` /
> `LeafPage` already bound the height, so their scroll areas use `flex: 1`. (No plain-shell
> page scrolls today; the worked example, the Gravity Lab, was deleted 2026-12-13.)

Text is **non-selectable by default app-wide** — `src/index.css` sets `user-select:
none` on `body` (it cascades to everything). Form fields (`input`/`textarea`/
`contenteditable`) are re-enabled there. The **only** selectable content exception is
**cpcd** (`.cpcd-row__chars` / `.cpcd-row__pinyin-cell`), and only on non-touch
devices — the `@media (hover: hover) and (pointer: fine)` block in `index.css` makes
cpcd selectable on desktop but keeps it non-selectable on mobile. Don't sprinkle
per-component `userSelect: "none"`; rely on the global default and only opt specific
content into `userSelect: "text"` (desktop-gated) when called out.

### Buttons that must work mid-fling (scroll-to-top)

A tap that lands while a scroller is still coasting from a fling is spent by iOS/Chrome
Android on **stopping** the scroll, so an `onClick` scroll-to-top button needs two taps. And a
JS scroll tween started while native momentum is still running gets each frame overwritten,
so the page stops instead of gliding. Any back-to-top / scroll-action button needs all of these:

0. **Stand outside the scroller.** Put the button in a sibling layer drawn over the scroller
   (or a toolbar beside it), never in its content, `position: sticky` included. On iOS a touch
   on a coasting scroll view makes WebKit's touch recognizer fail at touch-down
   (`WKContentViewInteraction.mm` → `_shouldIgnoreTouchEvent`): the page gets **no** event at
   all, so the button does not even show its pressed state. Worked example: `DeckTowerPage` →
   `deck-tower-page__up-plate-layer`.
1. **Fire on `touchend`.** Pass `scrollSafeTap` to `HeaderIconButton` / `HeaderActionChip`
   (`src/components/PageHeader.tsx`), or spread `useScrollSafeTap(onTap)`
   (`src/hooks/useScrollSafeTap.ts`) onto a custom button. Opt-in only: the trailing `click`
   comes after the action, so don't use it for a button that opens something under the finger.
2. **Kill the momentum, then free the scroller.** Hold the scroller's `overflowY` hidden for a
   few frames BEFORE the tween, clear the inline style (`""` restores the stylesheet value), and
   tween on the free scroller, ending the tween on any `touchstart` / `wheel`. Don't hold it
   through the tween: on iOS a swipe begun during a hold cannot scroll. `towerPager.ts` → `up`.
   (`NotebookGrid.tsx` → `flyTo` still holds it for its whole flight.)

Used by td's cards page up plate (`DeckTowerPage` → `FloatingCornerPlate`) and the Writing Notebook's back-to-top
(`WritingNotebookPage`).

### Pan/zoom surfaces

One surface lets the user move a camera over a world larger than the screen:

* **Memory Map** (`src/games/memory-map/MemoryMapWorld.tsx`) — plain DOM, one CSS
  `transform` on a world div, no rAF loop. It is capped at 50 absolutely-positioned
  word nodes (`MEMORY_MAP_CAPACITY`), which is what makes that safe: nothing to cull,
  no scene graph to justify. Its camera is stored as **the world coordinate at the
  centre of the viewport, plus a zoom** rather than as a pixel offset, so a run saved on
  one screen size resumes looking at the same place on another.

A future pan/zoom surface with DOM-sized content should follow it. One that needs a scene
graph (hundreds of animated sprites) should start from the archived Night Market Pixi host
(`pixiRuntime.ts`, removed 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)) rather than a fresh abstraction.

> ⚠️ **`@use-gesture` drag + pinch on touch — two traps, same symptom.** Both present as
> "panning is broken on mobile" (see MEMORY_MAP_GAME.md § 14.5):
>
> 1. Binding `drag` and `pinch` together requires `drag: { pointer: { touch: true } }`.
>    Otherwise the pointer-event stream is cancelled on touch devices once the browser
>    arbitrates between the two gestures, and the pan **works with a mouse and does
>    nothing on a phone**. A plain `useDrag` with nothing competing (AddCardsPage) does
>    not need it — it is the combination that breaks.
> 2. If you need `eventOptions: { passive: false }` (to preventDefault the browser's own
>    pinch-zoom), you **must** bind with the `target` option and must **not** spread
>    `bind()`. React's synthetic listeners are always passive, so asking for both yields
>    a half-bound gesture rather than an error — and because spread handlers are rebuilt
>    on every render, the gesture dies the first time the surface re-renders during play.
>
> Relatedly: on a surface where draggable content covers most of the screen, child
> elements with their own tap handlers must distinguish a tap from a pan themselves
> (a press-position + slop check), or every pan that begins on a child fires that
> child's tap (§ 14.6).

**Games must block the mobile edge-swipe-back gesture by default.** Every game page
should call `useBlockEdgeSwipe(true)` (`src/hooks/useBlockEdgeSwipe.ts`) so a swipe
from the left/right screen edge doesn't navigate away mid-drag. `touch-action: none`
does NOT stop this — the browser claims the history-navigation gesture before the
element sees the touch, so it must be cancelled at the touch-event layer. Reference
implementation: `src/games/match-speed/MatchSpeedPage.tsx`.

---

## Edge fade (every scrollable surface)

Nothing in the app is allowed to be *sliced* by the edge of its scroll area — content
dissolves into that edge instead, at **both** the top and the bottom. The mechanism is
always a CSS **mask** anchored to the scroller's own box (not to the scrolled content),
so the bands stay parked at the edges while the content moves between them. There are two
mask families, and which one a surface wears depends on whether the floating footer bar is
over it:

| Surface | Top band | Bottom band | Constant |
|---|---|---|---|
| A **page** (footer bar floats over the scroll area) | 28px | 34px by default (per-page `bottomFadeBand`) ending on the bar's top edge, plus a fully-transparent run for the bar's own height | `edgeFadeMask` / `edgeFadeMaskNoTop` (default-band export `EDGE_FADE_MASK_NO_TOP`) — `src/components/MobileTabScreen.tsx` |
| A **sheet or panel** (no footer: a modal sheet holds `useHideFooter` for its lifetime) | 20px | 24px ending at the surface's own bottom edge | `SHEET_EDGE_FADE_MASK` / `sheetEdgeFadeSx` — `src/components/sheet/sheetStyled.ts` |

**A taller bottom band per page.** `MobileTabScreen` / `NodePage` take `bottomFadeBand`
(px, default 34). A page with furniture floating just above the bar raises it so the
content scrolling behind that furniture is already dissolved rather than busy under a
button. No page passes it today. A band must stay
≤ `EDGE_FADE_VAR_CAP` (128px, `scrollEdgeFade.ts`) or the tracked var caps it short.

**The bands are scroll-aware: a fade only appears where content is actually cut off.**
The fade exists solely to ease the line between *scrolled* content and the scroller's
wall. A band on an edge with nothing past it is a bug. Before this rule, the page's top
band ate the top 28px of the page **header** at rest (the header lives inside the scroll
area so it can scroll away), which visibly faded /arena's full-bleed division banner.
Each band's height is the px of content scrolled past that edge, clamped to the band
size. So at `scrollTop = 0` there is no top band, it grows in over the first 28px of
scroll, and at the end of a list the bottom band shrinks away the same way. The page's
fully-transparent run under the footer bar stays on regardless, because the bar covers it.

Mechanism: `trackScrollEdgeFade(el)` (`src/components/scrollEdgeFade.ts`) writes
`--edge-fade-above` / `--edge-fade-below` onto the scroller from a passive scroll
listener, plus Resize/Mutation observers for content that changes height without a
scroll. It writes straight to the element style in a rAF, with no React state. The masks
read them through `edgeFadeAboveBand(band)` / `edgeFadeBelowBand(band)`, i.e.
`min(var(--edge-fade-…, band), band)`. **Every scroller that wears one of these masks
must be tracked.** An untracked one falls back to the full, always-on bands, which is the
old behaviour. Tracked today: `MobileTabScreen` → `ScrollArea` (ref callback), `SheetBody`
(`useScrollEdgeFade`), `InfoCardPanelBody`'s panes, and `ChallengeSheet`'s scroller.

**The scrollbar is drawn over the fade, not inside it.** A mask on a scroller also clips
that scroller's own scrollbar, so a classic desktop scrollbar used to dissolve at both
ends. The tracker also writes `--edge-fade-scrollbar`, the gutter width
(`offsetWidth − clientWidth − side borders`). Every mask is worn through
`edgeFadeMaskSx(gradient)` (`src/components/scrollEdgeFade.ts`), which applies the
gradient only to the content column and puts a solid layer over the gutter. Overlay
scrollbars (mobile, macOS) take no gutter, so they still fade with the content. **Wear a
fade through `edgeFadeMaskSx` (or `sheetEdgeFadeSx`), never as a bare `maskImage`.**
Doing that brings back the faded scrollbar.

Only the **bottom** differs in kind. A page reserving the footer's height makes sense; a
*panel* doing it spends ~164px of the surface on emptiness, which is why the two families
exist. The panel's bands are
the page's 28/34 scaled down, keeping the same top-is-slightly-shorter proportion.

A surface may drop its top band deliberately — `MobileTabScreen`'s `topFade={false}` /
`EDGE_FADE_MASK_NO_TOP`, and the panel-side `SHEET_EDGE_FADE_MASK_NO_TOP` — when its first
row must stay solid. No panel does today.

Panels wearing the sheet band: `SheetBody` (so any future `SheetPanel` body
gets it for free), `InfoCardPanelBody` (per tab pane — each eip pane is its own scroller,
so each fades independently), and `ChallengeSheet`'s scroller (its words dissolve into
the pinned action bar below rather than stopping dead against it).

⚠️ **A mask clips its whole rendered subtree, `position: fixed` descendants included.**
Never put one of these on a box that hosts an overlay — that is the bug documented in
`src/components/overlayHost.ts` (the challenge sheet's vanished Send button). Portal the
overlay out to the frame first (`useScreenOverlayHost` — § Dimming the background).

---

## Scroll stretch (elastic card spacing)

Every list of **preview cards** behaves as though it were laid on a sheet of **elastic
fabric** being dragged by the scroll. The sheet is **pinned at the trailing edge** of
travel (the edge cards are leaving by) and the scroll draws the rest of it away from
that pin, further the further from it a card sits — so the visible cards lag behind the
scroll rather than running ahead of it, every neighbouring pair moves apart, and the gaps
**open out** while the list moves and close again when it stops. Card sizes never change;
only the space between them does.

The shape is two independent pieces, and keeping them independent is what makes scrolling
up behave identically to scrolling down: `rubberBand(|drag|)` gives **how much** the sheet
is open in total, and `spreadProfile(distance from the pin)` gives **how that spreads**
along it. The magnitude is direction-free; the profile carries the sign. The profile must
be strictly *increasing* in distance — a gap is the difference between two neighbouring
shifts, so an increasing profile opens gaps and a decreasing one closes them. Taking an
absolute value anywhere in the profile turns one side of the pin back into a squeeze —
which is exactly the bug that shipped for a day.

The model is **UIScrollView's**, deliberately, and three of its properties are what make
it read as native rather than as an animation:

| Property | What it means here |
|---|---|
| **Displacement-driven, never velocity-driven** | The stretch is a function of how far the content has actually been dragged (`drag`, integrated from real per-frame scroll deltas), not of an estimated speed. The fabric tracks the finger instead of reacting to it — and there is no velocity estimate, so there is nothing spiky to filter. |
| **Resistance saturates, never clamps** | Apple's rubber band `b(x) = (1 − 1/(x·c/d + 1))·d/c` reduces to `A·x/(x + A)` for asymptote `A = d/c`, easing onto a ceiling it never reaches. A hard cap instead puts a visible crease in the fabric — every card past the cap moving as one rigid block — and the crease travels through the list as you scroll. We split Apple's single `A` into `A·x/(x + half)`, because the original form makes the asymptote double as the curve's half-way point — raising it also pushes the curve out, the two cancel, and the knob does almost nothing. |
| **The return never overshoots** | `drag` decays exponentially, which is monotone by construction, so the spacing eases shut and stops. Nothing in iOS scroll physics springs back past its resting value. |

**To put more air between two cards**, `maxStretchPx` is the whole sheet's opening, not a
per-gap distance. The widest a single gap gets is `maxStretchPx / (SPREAD_ROWS + 1)`, so
raise the first or lower the second — measured at a firm fling (drag ≈ 60px):

| `maxStretchPx` | widest gap | | `SPREAD_ROWS` (at 200) | widest gap |
|---|---|---|---|---|
| 80 | 9.7px | | 1 | 60.5px |
| 120 | 14.5px | | 2 | 40.3px |
| 200 | 24.2px | | 3 | 30.2px |
| 300 | 36.3px | | 4 | 24.2px |

Lowering `SPREAD_ROWS` concentrates the same total into the gaps nearest the pin, so it
buys distance at the cost of the gradient — at 1 the sheet reads as one tear with a rigid
block behind it rather than as fabric.

**Speed and depth are coupled**: the equilibrium stretch at a given scroll speed is
`DRAG_GAIN · r/(1−r)`, where `r` is `DRAG_RELAX_PER_STEP`. Changing the relax alone
changes how far the sheet opens as well as how fast it shuts — hold that product fixed
(≈1.5) to move one without the other. `DRAG_AT_HALF_STRETCH_PX` should stay near the drag
a firm fling produces (≈60), so a real fling lands mid-curve rather than on a flat end.

A card's lag is computed from its distance to the anchor **in pixels**, not from its
index in the track array. That is what keeps the relax smooth: an index is an integer,
so the anchor advancing by one row — or the windowed grid rebuilding its rows so index
`i` means a different row — moved every card by a whole step in a single frame. A pixel
distance slides continuously and survives a rebuild. The anchor sits at the top edge
of the viewport scrolling forward and the bottom edge scrolling back; it still jumps by a
whole viewport when travel reverses, which is safe only because that switch is keyed on
`sign(drag)`, and `drag` can only change sign by passing through zero — where every
shift is zero regardless of where the anchor is.

One hook owns it: `src/hooks/useScrollStretch.ts`.

```ts
useScrollStretch(listRef, { axis: "y" });          // wrapping grid on a scrolling page
useScrollStretch(rowRef,  { axis: "x", enabled }); // horizontal strip
```

### Where it is applied

| Surface | Component | Axis |
|---|---|---|
| Card preview grids (td's cards page, skipped, Quick Mark, challenge review) | `MiniVocabCardGrid` | y |
| Lent-card previews (pre-round notice, end-of-round sort offer) | `ProvisionalCardGrid` | y |
| Scrollable shelf rows (no caller passes `scrollable` today) | `shelf/Shelf.tsx` → `ShelfRow scrollable` | x |
| Community design strip | `community/CommunityFeedRow` | x |

A **non**-scrollable `ShelfRow` opts out (`enabled: scrollable`) — a wrapping row never
scrolls, so the listener could never fire.

`MiniVocabCardGrid` carries a `scrollStretch` prop (default `true`) for the other kind of
opt-out: a grid that is not the thing the reader is travelling through. **View Challenge
passes `scrollStretch={false}`** — its nine word cards are a settled reference list under
a horizontally-swipeable test (§ 5.4b of [STUDY_CHALLENGE.md](./STUDY_CHALLENGE.md)), so
rows springing apart there read as the page coming loose rather than as the list having
weight. The rule: stretch the list the scroll is ABOUT, not every list the scroll passes.

### Why it moves transforms and not `gap`

Animating the container's `gap` is the obvious implementation and is wrong here on
three counts, all of which the hook's header comment states in full:

1. `MiniVocabCardGrid` is **windowed** (`useWindowedRows`), and the window's spacer
   arithmetic is done against a **constant** `rowGap`. A live gap would make the spacers
   lie by (rows above × stretch) px and the scroll would jump.
2. A changing gap on a wrapping grid changes the container's height, moving every
   sibling below it mid-scroll.
3. `gap` is a layout property — every frame would cost a relayout of the list, during a
   scroll.

Opening the gaps is exactly "translate each card along by its lag", so a
compositor-only translation (the CSS `translate` property, with a z term) is visually
identical and the only affordable one.
**Do not "simplify" this into a `gap` animation.**

### Cards must not move on hover

A card in one of these lists highlights on hover by **elevation only** — `SHADOW.raised`
→ `SHADOW.float`, no `translateY`. This is a hard rule, not a taste call: these cards are
the hook's own track elements, so a hover lift would stack on top of the hook's
per-frame inline `translate` and the card would sit off its row mid-scroll.

For the same reason **neither `transform` nor `translate` may appear in a card's CSS
`transition`**. A transition re-filters every frame the hook writes through a 200ms ease,
which turns the elastic stretch into lag. Transition `box-shadow` alone. The entrance
`cardPopIn` is a keyframe *animation* on `transform`, a different property from the
hook's `translate`, so the two compose — which matters because cards DO pop in
mid-scroll (a windowed grid mounts rows as it moves; the td cards page's snap glide
runs while the cascade is still playing).

Applies to `MiniVocabCard`.

### Contract for new card lists

- The hook groups the container's children into **tracks** by their cross-axis offset
  (a grid row moves as one; a horizontal strip is one card per track), measured from
  the DOM — a caller never declares its column count.
- Children marked `aria-hidden` are skipped, which is what keeps the windowing spacers
  from counting as tracks. Mark any decorative filler child `aria-hidden`.
- It writes `style.translate` on children **directly** (a fling costs zero re-renders)
  and removes it the moment the fabric settles. `translate` composes with a child's own
  `transform` rather than overriding it, so an entrance pop-in keeps playing under the
  stretch. Do not switch it back to `style.transform` — that made a card popping in
  mid-scroll ignore the stretch for 0.4s and then jump.
- Offsets are cached per scroll burst and invalidated by a childList mutation or a
  resize. They are **layout** positions (`offsetTop`/`offsetLeft`, which ignore
  transforms), never a child's `getBoundingClientRect()`: rebuilds happen mid-stretch
  (a windowed grid mounts rows during the scroll that is stretching it), and a visual
  read bakes each row's current shift, and a popping card's `scale`, into its offset, so
  rows land at the wrong distance from the anchor or merge into one track
  (`useScrollStretch.ts` → `buildTracks`).
- `prefers-reduced-motion: reduce` disables it.

### The frame budget (why the hook reads almost nothing)

The effect runs **during** a scroll, so any forced synchronous layout it causes is a
dropped frame the user feels as scroll lag. Four rules keep it compositor-only. They
are the answer to "the stretch makes scrolling stutter" — do not relax one without
re-measuring:

| Rule | What it means | What breaking it cost |
|---|---|---|
| **A. No DOM reads in the rAF loop** | Scroll position comes from the scroll event (`lastPos`); the viewport size is cached and refreshed only on resize / scroller re-resolve | Reading `scrollTop`/`clientHeight` *after* the previous frame wrote transforms forces a full layout flush, once per frame, for the whole list |
| **B. Write only the visible band** | Tracks within `BAND_OVERSCAN_PX` of the viewport are transformed; the rest are left alone and evicted when the band moves | Writing every track made the per-frame paint scale with the **library size** instead of the screen — the 470-card account paid for ~150 off-screen rows per frame |
| **C. Skip unchanged writes** | A track whose shift moved less than `WRITE_EPS_PX` is not written, and a frame in which the spring moved less than that is skipped entirely | Every capped track (`SPAN_CAP`) re-wrote an identical transform each frame |
| **D. Re-measure at most once per frame, never in an observer** | `MutationObserver`/`ResizeObserver` only set a `tracksDirty` flag; `buildTracks` runs in the frame's read phase, before any write | A **windowed** grid mutates its children on nearly every scroll frame, so measuring (and `getComputedStyle`-walking for the scroller) from the observer put a forced style+layout flush directly in the browser's scroll path |

Two supporting details: the anchor and band edges are found by **binary search** over the
sorted track offsets (recomputed only when the scroll actually moved, not per frame), and
`will-change: transform` (which promotes the layer for `translate` too) is set only while an element is inside the band and removed on
eviction/settle — a bounded handful of layers rather than one per card.

`findScroller` is the one expensive call (a `getComputedStyle` walk). It runs at mount, on
a window `resize`, and once **after** the spring settles — which is also where a list that
was re-parented between scrollers picks up its new one.

---

## Safe areas and the iOS status bar

**The band behind the clock is PAGE PIXELS.** `index.html` ships
`viewport-fit=cover` **and** `apple-mobile-web-app-status-bar-style:
black-translucent`, so the web view paints edge to edge — under the status bar at
the top and under the home indicator at the bottom — and whatever surface is on
screen colours those strips. A game's accent ground runs all the way up behind the
clock; a paper page keeps the strip paper.

⚠️ **It takes BOTH tags, and the second one is the load-bearing half.** A first
attempt (2026-09) shipped `viewport-fit=cover` alone with the style left at
`default` and did **not** work: in a home-screen web app, `default` (and `black`)
keep the view letterboxed below an opaque OS-painted bar no matter what
`viewport-fit` says, `env(safe-area-inset-top)` resolves to `0px`, and every
`SAFE_TOP` consumer below silently contributes nothing. `black-translucent` is the
only value that actually extends the view under the bar.

### Why it had to work this way

It is tempting to think `<meta name="theme-color">` covers this. It does not, in the
one place that matters:

| Context | Who paints the strip | Does `useThemeColor` reach it? |
|---|---|---|
| Android Chrome | The browser toolbar, from `theme-color` | ✅ |
| iOS Safari tab | The browser, from `theme-color` | ✅ |
| **iOS home-screen web app** | **Nobody, now — it is page pixels** | ❌ and never did |

Before `black-translucent` the standalone web view was **letterboxed inside the safe
area**, and iOS filled the letterbox itself using the document background it captured
**when the app launched**. Every runtime write — the meta tag, `documentElement`'s
background — was ignored, so the strip stayed paper-white forever, on games and on
ordinary pages alike. `src/hooks/useThemeColor.ts` is not wrong; it was aimed at a
surface the standalone app does not have.

Two consequences worth knowing:

- **iOS snapshots `index.html`'s `apple-mobile-web-app-*` tags when the icon is
  added to the Home Screen.** Changing them does nothing to an already-installed
  icon — it has to be deleted and re-added. A fix here that "didn't work" is usually
  this.
- `apple-mobile-web-app-status-bar-style` is **`black-translucent`**, which is the
  price of controlling the band at all: the app no longer picks the GLYPH colour. On
  iOS 13+ the clock/battery follow the **system appearance**, so a device in dark mode
  draws light glyphs over the app's paper-white pages (the app has one light palette —
  shelf redesign D4 — so it cannot follow along). If that reads badly in practice the
  answer is a dark top band on light pages, **not** a return to `default`, which
  cannot colour the band at all.

### The bottom shortfall (open, and NOT fixable from CSS)

`black-translucent` buys the top band at a price that is **not** an inset: iOS extends
the standalone web view over the **whole** screen but leaves the document's **initial
containing block** at the old `screen height − status bar height`. The web view is 852pt
on a 393×852 device; the containing block is 793pt; the difference is exactly
`env(safe-area-inset-top)` (59pt). Uncorrected, the shell stops 59pt short of the bottom
of the screen and that strip renders as a flat `#FFFFFF` band **on every page, whatever
that page's ground is**. The symptom is diagnostic: the top band starts matching and an
*identically sized* band appears at the base. (Found 2026-09-05.)

This is **not** `SAFE_BOTTOM`. That inset describes a strip the page *does* paint and
merely has to keep content out of; this one is a strip the page fails to paint at all.

**The fix — measured on-device 2026-09-13**, full attempt log and probe numbers in
[IOS_STATUS_BAR_BUG.md](./IOS_STATUS_BAR_BUG.md) § 3 round 6:

⚠️ **No CSS unit can express the real height.** `100%` and `100svh` always give the short
793; `100vh`, `100dvh` and `100lvh` give 793 *or* 852 depending on the page load, with
identical CSS, and `window.innerHeight` is just as unstable. Only `screen.height` (852)
and `documentElement.clientHeight` (793) hold still. `src/hooks/useAppHeight.ts`
measures the gap from those two and publishes the web view's height as a plain **px**
value, `--app-height`, set only in the iOS home-screen app (`navigator.standalone`, gap
in `0 < gap ≤ 100px`, and the gap equal to `env(safe-area-inset-top)` within 2px — a
letterboxed web view shows the same gap with a 0 inset, and stretching it clips the bottom;
see docs/IOS_STATUS_BAR_BUG.md round 7) and unset everywhere else, where every consumer falls back to the
`100dvh` / `100%` it used before the hook existed.

⚠️ **`html, body` is the load-bearing consumer, and the one three earlier rounds
missed.** `index.css` gives them `overflow: hidden`, which makes `body` a **clipping
box**: its height is a hard ceiling on `#root` and the frame no matter how correctly
those are sized. Round 3 and round 5 both sized `#root` and `FrameRoot` to 852 and still
shipped the strip, because `body` was 793 and quietly slicing 59pt off them.

| Consumer | Why |
|---|---|
| `html, body` (`src/index.css`) | the clipping box — **without this one, none of the others matter** |
| `#root` (`src/App.css`) | the shell scroll container |
| `FrameRoot` (`MobileDemoFrame`) | the phone surface |
| `Layout`'s `minHeight` | the non-frame shell |

⛔ **The region past the containing block is visible and ours.** An earlier version of
this section said the opposite — that the missing pixels are *outside* the web view, that
no layout can paint them, and that growing the shell only clips content. A device probe
painted `793..852` and it appeared on screen with the home indicator inside it. The
clipping that observation was based on was real, but `body` caused it, not the web view.
There is **one** height, not a paint height and a shorter layout height.

⚠️ **Whatever ships, iOS snapshots the `apple-mobile-web-app-*` tags when the icon is
added** — an installed icon has to be deleted and re-added before a *tag* change takes
effect. CSS and JS changes ship with a normal reload.

### The status-bar scrim

Observed 2026-09-05: the band behind the clock is not the flat page ground but an
overlay fading out downward — ~68% white at `y=0`, reaching zero at ~77pt, over a ground
of exactly `RAMP.red.ink`. Nothing in `src/` draws it: it is not the edge-fade mask: it
stayed white with every mask disabled, and with the masks turned hot pink.

**Its tint comes from `body`'s background, but the overlay itself remains.** A device probe
(2026-10-30, Deck Tower) showed that painting `body` recolours the fade; the blur stays.
So on mobile (below MUI's `md`) `body` takes the claimed ground from `--surface-ground`
(`ThemeContext` → `MuiCssBaseline`; `useThemeColor` → `applyTopClaim` writes the variable),
which matches the tint to the ground and hides the fade over flat colour only. Before any
claim, it is paper. On desktop `body` is the backdrop around the phone card, so it stays
the palette's default and never follows a claim. **Any surface that paints its own ground to the top of
the screen must claim it**: games (`GameSurface`), `DeckTowerPage`, `AddCardsPage`,
`useTier2Look`, `DivisionBanner`, and `SheetPanel` while fully merged
(`writeMergeChrome` → `claimThemeColor`).
Other projects report the overlay on `black-translucent` home-screen apps since iOS 26.1,
with removing the tag as the only known way to lose it. Details:
[IOS_STATUS_BAR_BUG.md](./IOS_STATUS_BAR_BUG.md) round 8.

### Who absorbs the insets

`SAFE_TOP` / `SAFE_BOTTOM` (`src/theme/safeArea.ts`) are CSS **strings**
(`env(safe-area-inset-*, 0px)`), not numbers — `env()` is resolvable only by the
browser, so any geometry that mixes them with the design's px is a `calc()`. Both
fall back to `0px`, so desktop, the phone-card frame and every non-notched device
compute exactly the design's original geometry.

| Surface | What it does | Where |
|---|---|---|
| Page header | Adds `SAFE_TOP` to its own top padding | `PageHeader` (`Header`) — every hub / node / dense / leaf header funnels through it, so this is stated once for the whole app |
| Footer slab | Sits `max(26px, SAFE_BOTTOM)` off the bottom edge, so it never rests on the home indicator | `MobileFooter` → `SLAB_FOOTER_BOTTOM`, `SLAB_FOOTER_TOTAL_HEIGHT` |
| Footer hide travel | Translates by the slab's footprint plus its cast shadow, or the shadow's tail peeks back | `FooterPresenter` → `SLAB_FOOTER_HIDDEN_OFFSET` |
| Scroll clearance + bottom edge-fade | Reserve and fade against the slab's total footprint | `MobileTabScreen`, `SLAB_FOOTER_TOTAL_CLEARANCE` |
| Sheet pills, the acp platform, sheet bodies | Offset by `SLAB_FOOTER_TOTAL_CLEARANCE` (a CSS string carrying the inset) | `SheetPill` (its `bottom` prop is a CSS string now; no callers since the routed cdp was deleted 2026-11-23), `AddCardsPage` |
| flp merge sheet | Its own top padding ramps to `SAFE_TOP` as the sheet merges into a full-screen page, so its header passes `safeAreaTop={false}` and does not add the inset twice | `SheetPanel` → `writeMergeChrome` |

**The header, not the frame, carries the top inset.** Padding the frame would stop the
ground short of the top of the screen again — which is the whole bug. The surface stays
full-bleed and only the header's *text* moves down.

**A header that is not at the top of the screen must pass `safeAreaTop={false}`.**
Today that is only the flp merge sheet's header.

---

## Keyboard and popups

**Rule: a popup is never covered by a keyboard** — neither the handwriting keyboard
(docs/BEGINNER_KEYBOARD.md) nor the OS keyboard. Both popup families get this centrally;
a new popup inherits it by being one of them, and nothing per call site opts in.

| Popup family | Behaviour while a keyboard is up | Where |
|---|---|---|
| Every MUI `Dialog` | The Dialog **root** gets `padding-bottom: var(--keyboard-inset)`, so the paper re-centres in the space above the keyboard and a tall dialog's own `max-height` shrinks it (its content scrolls). Animated on the keyboard's own slide curve via `--keyboard-inset-timing`. | `src/contexts/ThemeContext.tsx` → `MuiDialog.styleOverrides.root` |
| `IconPickerDialog` (on top of the Dialog rule) | Pans up: pins to the top of the space above the keyboard, fills it (≤ 520px), and hides its Remove row, so the icon grid stays usable instead of being squeezed. | `src/components/IconPickerDialog.tsx` → `keyboardUp` |
| Every `SheetPanel` (eip, its Compare, acp) | The sheet does **not** move. The body's scroll element gets extra bottom padding equal to the inset, so every row can be scrolled up above the keyboard. | `src/components/sheet/SheetPanel.tsx` → the "Keyboard clearance" layout effect |

**A long-form writing field keeps the caret comfortable.** Where a learner writes a
passage (the Reader's edit mode, the cyoa passage editor), the page ends its scroll box at
the keyboard's top edge (reserving `useKeyboardInset()`), and
`src/hooks/useComfortableCaretScroll.ts` holds the line being written no lower than 60% of
that box, leaving visible space below it rather than the browser's caret-on-the-last-line
reveal. A new writing surface uses the same pair, and it needs run-out below its last line
to scroll into (docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Editing → Comfortable caret scroll).

**Sheets with a dictionary search maximize on focus.** Focusing a field inside an element
marked `data-sheet-maximize-on-focus` animates its `SheetPanel` to full height (the same
snap as a drag to the top), on the tap itself — so the sheet grows as the keyboard rises
rather than leaving a part-height sheet showing only the field. The marker sits on
`DictionaryWordSearch`'s field, so every paneled dictionary gets it: the eip's Compare
(`features/flashcards/compare/CompareShelfBody.tsx`) and the Writing Notebook's word picker
(`NotebookWordPickerSheet`). Other sheet inputs are deliberately not marked. Code: `src/components/sheet/SheetPanel.tsx` → the "Maximize
when a dictionary search takes focus" effect; `src/components/DictionaryWordSearch.tsx`.

The number behind both is `useKeyboardInset()` — the `Math.max` of our keyboard's
measured surface and the OS keyboard's `visualViewport` occlusion — which
`BeginnerKeyboardProvider` also publishes to `:root` as `--keyboard-inset` and
`--keyboard-inset-timing` (`src/features/beginnerKeyboard/useKeyboardInset.ts` →
`KEYBOARD_INSET_CSS_VARIABLE`, `unionKeyboardInset`; `transition.ts` → `timingForInset`).
The provider measures it for **every** learner, not just the ones the handwriting keyboard
serves, because a Spanish learner's OS keyboard covers a dialog just the same.

Why it matters most for the handwriting keyboard: it suppresses the OS keyboard with
`inputMode="none"`, so iOS never pans the page to reveal the focused field — without the
padding a centred dialog's text field and buttons sit directly under it.

**Gotchas:**
- The Dialog padding is on `root`, **not** `container`: MUI's `Fade` writes an inline
  `transition: opacity …` onto the container, which would replace the padding transition.
- The SheetPanel padding is written as an inline style on the scroll element, layered over
  the body's own (class-based) padding, which it reads back first. A sheet body must not
  set its scroll element's `padding-bottom` through an inline `style` prop.
- Menus/Popovers are not covered (none hosts a text field today).
- The OS-keyboard figure on the web is inferred from `visualViewport` (see
  docs/BEGINNER_KEYBOARD.md § 7a) — **iPhone-verified: not yet** (2026-10-03).

---

## Dimming the background

**Rule: a dim covers the ENTIRE screen** — the status band, the page header, the page and
the footer bar — and nothing beyond it (on desktop: the 402px phone card, not the browser
window). Every scrim in the app obeys it; a new one inherits it by using the shared host.

**How:** a dim is written in place but **portaled to the phone frame**
(`src/hooks/useScreenOverlayHost.ts` → `useScreenOverlayHost`, which resolves
`src/components/overlayHost.ts` → `frameOverlayHost`), pinned `position: absolute; inset: 0`
there (never `fixed` — the frame is not a containing block for fixed children, so a fixed
scrim dims the whole desktop window), at a z-index above the footer bar's 100. The footer
**stays where it is** and is dimmed with everything else; no dim takes a `useHideFooter`
hold.

| Dim | Host / z-index | Where |
|---|---|---|
| Every MUI `Dialog` | mounted in the frame by `MuiDialog.defaultProps.container` (`dialogContainer`); root re-pinned `absolute` inside the frame; backdrop `absolute`, `COLORS.modalScrim`; z 1300 | `src/contexts/ThemeContext.tsx` → `MuiDialog` |
| `SheetPanel` (modal: eip, acp, compare) | frame; scrim 1200 / sheet 1201 (+2 per stack depth) | `src/components/sheet/SheetPanel.tsx` |
| `MinimizablePopup` → `ProvisionalSortOffer`, `ProvisionalSortDonePopup`, Memory Map's inspect popup | frame; 200 / 210 (flp's exit offer 1400) | `src/components/MinimizablePopup.tsx` |
| `ChallengeSheet`, `SteppedHelpPopup` | frame; 1200 / 1300 | `src/features/studyChallenge/ChallengeSheet.tsx`, `src/components/SteppedHelpPopup.tsx` |
| `ChallengeRoundScoreboard` | `nearestOverlayHost` — the leaf Surface, which already fills the screen on a footerless game page; 1200 | `src/games/runtime/ChallengeRoundScoreboard.tsx` |
| `ProvisionalCardsNotice` | `position: fixed` inside a transformed leaf Surface (games; the flp dropped it 2026-11-11), which makes the Surface its containing block — the whole screen; 1400 | `src/components/ProvisionalCardsNotice.tsx` |

**Deliberate exceptions:**
- **Speed Reading** passes `inPlace` to its sort offer (it has no end popup; results go to
  the flp break's card): its sideways stage
  rotates its whole contents, header included, and already covers the screen — a
  frame-hosted popup would draw upright over a sideways game.
- **The game countdown** (every flp break game's 3·2·1) dims the whole screen like any
  other dim, Leave's row included, since 2026-11-10. Unlike the others it is
  **pointer-transparent**, so the dimmed Leave arrow and audio chip stay usable during the
  count (decided 2026-10-06, re-confirmed 2026-11-10). An in-place input shield inside the
  `GameFrame` blocks the board instead. See [GAMES_FEATURE.md](./GAMES_FEATURE.md)
  § "The countdown". Until 2026-11-10 it dimmed only the game panel.
- Tile-level washes (a drop bucket's hover, a bubble's dim, acp's held-card-over-target
  cue) are not background dims.

**Cost:** a frame-hosted overlay is outside the page surface, so the page-slide exit
clone does not carry it — navigating away with one open removes it at once instead of
sliding it off with the page.

**History:** until 2026-10-06 overlays hosted at `nearestOverlayHost` (inside a
transformed page Surface) and slid the footer away with `useHideFooter`. That left the
leaf header lit above five games' end popups (their scrim was pinned to a `relative`
content box below the header), the footer lit — and tappable — above acp's set-complete
popup, and MUI dialogs dimming the whole desktop browser window in MUI's own black.

---

## Referenced code

- `src/index.css` — shell `overflow: hidden`, global `user-select: none`, cpcd desktop-selectable exception
- `src/theme/safeArea.ts` — `SAFE_TOP` / `SAFE_BOTTOM`, and `index.html`'s `viewport-fit=cover` + `apple-mobile-web-app-*` tags (see above)
- `src/hooks/useThemeColor.ts` — `theme-color` claims for Safari tabs / Android Chrome only
- `src/App.css` — `#root` shell scroller
- `src/hooks/useBlockEdgeSwipe.ts` — edge-swipe-back blocker
- `src/contexts/ThemeContext.tsx` → `MuiDialog`, `src/components/sheet/SheetPanel.tsx`, `src/features/beginnerKeyboard/useKeyboardInset.ts` — keyboard clearance for popups (see above)
- `src/components/overlayHost.ts` → `frameOverlayHost`, `nearestOverlayHost`, `dialogContainer`; `src/hooks/useScreenOverlayHost.ts` → `useScreenOverlayHost` — where a dim is hosted (§ Dimming the background)
- `src/hooks/useScrollStretch.ts` — displacement-driven elastic card spacing (see above)
- `src/hooks/useScrollSafeTap.ts` → `useScrollSafeTap`; `src/components/PageHeader.tsx` → `HeaderIconButton` / `HeaderActionChip` `scrollSafeTap` — buttons that must fire mid-fling (§ Buttons that must work mid-fling)
- `src/games/match-speed/MatchSpeedPage.tsx` — edge-swipe reference implementation
- `MobileTabScreen`, `LeafPage`, `NodePage` components — see the sub-docs above
