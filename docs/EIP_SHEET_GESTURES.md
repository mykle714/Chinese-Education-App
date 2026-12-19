# EIP Sheet Gestures (SheetPanel)

How the eip bottom sheet is sized, dragged, flung, and dismissed. One component owns
all of it: `src/components/sheet/SheetPanel.tsx` (**moved** 2026-09-04 out of
`src/features/flashcards/FlashcardsLearnPage/`, with its four styled surfaces, when the
compare sheet made it a cross-feature dependency — see
[FRONTEND_LAYERING.md](./FRONTEND_LAYERING.md)).

`SheetPanel` is the generic sheet chrome (scrim + rounded container + grabber +
optional tab strip). It hosts a *body* that exposes `{root, scroll}` through a
`SheetPanelBodyHandle` ref: `root` is the element the raw touch listeners bind to,
`scroll` is the element whose `scrollTop` decides resize-vs-scroll, and which the
browser pans natively in `scroll` mode (so it needs `touch-action: pan-y` +
`overscroll-behavior: contain` — see "Gesture mode lock"). Current bodies:
`InfoCardPanelBody` (eip), `CompareShelfBody` (the eip while Compare is open,
`src/features/flashcards/compare/`), and the own bodies of `AccountSheet`,
`SkippedCardsSheet` and `NotebookWordPickerSheet`. A former one,
`SettingsPanelBody` (the flp settings sheet), was deleted on 2026-08-28 when the
last of its rows moved out — see [AUDIO_PLAYBACK.md](./AUDIO_PLAYBACK.md).

**Mount sites.** The eip sheet is not flp-private: besides the flp (which mounts
`InfoCardSection` itself), the sort cards page (acp), td's card view
(`src/features/deckTower/cardView/TowerCardView.tsx`, which replaced the routed saved-card cdp
on 2026-11-23 — [DECK_TOWER.md](./DECK_TOWER.md) § "The card view") and the Dictionary page
(`src/features/dictionary/DictionaryPage.tsx`) all mount `EipSheet` → `InfoCardSection`, each
with its own `useEipTabs` word trail — acp opens it from each on-deck card's info button
([SORT_CARDS_REQUIREMENTS.md §4.7](./SORT_CARDS_REQUIREMENTS.md)). The sheet is the ONLY place
a dictionary word is shown: there is no read-only dictionary card page (deleted 2026-11-10).

| Host | `EipSheet` props that differ |
|---|---|
| acp (`AddCardsPage.tsx`) | `depth` 1 while its skipped-cards sheet is open |
| td's card view (`deckTower/cardView/TowerCardView.tsx`) | `showSynonymsRelated`, `showLearning`, `learningSkipsRoot` (the Add key is hidden on the root — the saved card itself — and appears on drilled-in words); no `showWordTools`. Opened from the flp's `MoreInfoPill` at the flp's position |
| Dictionary page (`DictionaryPage.tsx`) | `showSynonymsRelated`, `showWordTools`, `showLearning`, `defaultHeightRatio` 0.8 | Everything on this
page applies to all of them. `showWordTools` adds the `Write it` pill under the synonyms. Every
host also gets **Compare**, a mode of the panel itself that swaps the band and the shelf's
content ([WORD_COMPARE_FEATURE.md](./WORD_COMPARE_FEATURE.md)).

**The eip always shows pinyin (2026-10-04).** It is reference info, so `InfoCardSection`,
`InfoCardPanelBody` and `InfoCardTabContent` take **no `showPinyin` prop** — a study
surface's toggle (a game's pinyin chip, `useFlashcardLearnSettings`) can never reach it.
Before this, `EipSheet` forwarded that chip, so its hosts' eips went pinyin-less whenever
it was off on the flp (the flp's own chip was later removed entirely, 2026-10-18 —
[MASTERY_REWORK.md](./MASTERY_REWORK.md) § "The reading flp"). The only way left to show no pinyin is a data
gap, which `InfoCardSection` → `useMissingPinyinWarning` reports with a deduped
`console.warn` (a zh entry whose `resolveDisplayPronunciation` is empty). A host whose
entries genuinely have no pinyin must pass `missingPinyinReason="<why>"`; **no host passes
it today**. Spanish entries never warn.

**A host no longer supplies a positioned parent (2026-08-30).** Both the scrim *and* the
sheet are portaled to the frame-level host (see "The scrim covers the screen"), so
`absolute; inset: 0` and `absolute; bottom: 0` resolve against the whole screen and
`parentElement.clientHeight` — the number the height model caps on — is the frame's.
That is what makes `MAX_HEIGHT_RATIO = 1` mean *the whole screen*: rendered in place the
sheet sat inside the page's content area, which starts **below** the page header and is
clipped by `MobileTabScreen`'s `ScrollArea`, so it could never have covered the header no
matter what ratio it was given.

Two host obligations disappeared with it: stretching the host down through
`FOOTER_CLEARANCE` (acp's old `EipHost` negative bottom — the wrapper was deleted 2026-10-03), and
giving the host a z-index above anything the page lifts. What replaces the latter is
`SCRIM_BASE_Z_INDEX` / `SHEET_BASE_Z_INDEX` (**1200 / 1201**, `+ depth·2` per stack
level): the two layers now sort against the page's *top-level* layers, and those go high
— acp lifts its draggable cards to 1000 and its eip host to 1100. 1200 sits below MUI's
modal layer (1300), so a real `Dialog` still covers the sheet.

Because the sheet is portaled, nothing of `SheetPanel` is left in the page's DOM to walk
up from — so it renders an unpainted **anchor** (`display: none`) in place purely to give
`nearestScrimHost` a starting node, resolves the host in a layout effect (flushed before
paint, so there is no frame in which the sheet is unportaled), and mounts the sheet only
once the host is known. The mount/open-animation effect is keyed on `scrimHost` rather
than `[]` for exactly that reason.

---

## Two modes: modal (every host) and persistent (currently unused)

Everything below describes the **modal** sheet — the eip — which opens with an
animation, dims the page behind a scrim, and is dismissed by dragging it down. **Every
host is modal today.** Persistent mode's only caller was the old Home page's card-sets
sheet (deleted 2026-11-04; it had already gone modal on 2026-08-24).

Passing **`minHeight` > 0** switches the same component into **persistent** mode. The
mode is still implemented and still correct, but **no caller passes `minHeight` any
more** — treat the column below as a spec for the next persistent sheet, not as a
description of something on screen:

| | modal (`minHeight = 0`, default) | persistent (`minHeight > 0`) |
|---|---|---|
| stops | `{0, max}` — `default` is only the open height + threshold | `{minHeight, max}` — `default` **is** `minHeight` |
| on mount | laid out at `default`, slid up from below the frame (§ Open slide) | painted **at** `minHeight`, no animation |
| drag to the bottom | dismisses (`onClose` after the shrink) | stops dead at `minHeight` |
| release below default | dismiss | snap back to `minHeight` |
| release above default | max | the directional `snapCommitShare` rule (§ Height model), from `minHeight` |
| fling down | dismisses (from any height) | floors at `minHeight` |
| scrim | yes | `showScrim={false}` — it is always on screen, so a permanent dim, and a scrim tap would have nothing to dismiss to |
| `onClose` | required in practice | **omitted** — nothing to report |

The three constants are the only branch points in the code (`persistent =
minHeight > 0`): `computeSnapTarget` swaps the threshold rule for the directional {floor, max} rule, the mount effect skips
the open animation, and every `applyResize` floor becomes `minHeightRef.current`
instead of `0`. There is no second implementation of the gesture model.

**Choosing the resting height.** Derive it from the floating footer's own
geometry — `SLAB_FOOTER_TOTAL_HEIGHT + FOOTER_EXTRA_GAP
+ SHEET_LIP` (the old card-sets sheet's rule, restated for the slab — it was written
against the deleted flat bar's `FOOTER_HEIGHT`) — so the lip that showed above the pill (grabber + first caption) survives
any change to the footer. The footer is rendered at frame level with `zIndex: 100`
(`FooterPresenter`), well above the sheet's internal `11`, so the pill floats **over**
the sheet at every height; a persistent sheet's body must therefore reserve
`SLAB_FOOTER_TOTAL_CLEARANCE` of bottom padding exactly as a page's scroll area does,
and wear its bottom edge-fade (`EDGE_FADE_MASK_NO_TOP` from `MobileTabScreen`) so the
content dissolves under the pill rather than being cut by it.

A **modal** panel is the other case, and it is the common one: the footer is gone, so the
scroller wears the short sheet band (`sheetEdgeFadeSx`, `src/components/sheet/sheetStyled.ts`)
ending at its own bottom edge. The eip's tab panes take it per pane — each pane in
`InfoCardPanelBody` is its own scroller — as does the generic `SheetBody`. The same mask
fades the scroller's TOP edge over 20px, so a pane's first rows dissolve under the tab
strip as they scroll up. See docs/UX_AND_NAVIGATION.md § Edge fade.

---

## Height model — two stops and a threshold (2026-11-14)

| Height | Value | Meaning |
|---|---|---|
| `0` | — | **stop**: dismissed (panel unmounts after the shrink animation) |
| **default** | `parentHeight * defaultHeightRatio` (prop, defaults to `DEFAULT_HEIGHT_RATIO` = 0.6; the Dictionary page's `EipSheet` and `src/pages/AccountSheet.tsx` → `AccountSheet` pass **0.8**), or `initialHeight` for a stacked child panel | **not a stop** — the height the sheet opens to, and from then on the **threshold** between the two stops |
| **max** | `parentHeight * MAX_HEIGHT_RATIO` (**1**) | **stop**: fully expanded — the sheet IS the screen |

A modal sheet opens at default and rests there until the first gesture moves it; after
that it can only come to rest at max or closed. `computeSnapTarget(h, default, max, min,
direction, commitShare)` (`src/components/sheet/SheetPanel.tsx`) is the single rule every
release path uses:

| released at | goes to |
|---|---|
| above default | max (so a short pull down from max springs back up) |
| below default | `0` (dismiss) |
| exactly default | by the last direction (`snapDirectionRef`): growing → max, shrinking → dismiss, unknown (a tap-sized wobble) → stays |

The direction is `snapDirectionRef`, written by `writeVirtualHeight` (every
gesture-driven height write goes through it; the animated snaps call `writeHeight`
directly and never touch it) via `nextSnapDirection`
(`src/utils/directionalSnap.ts`), which ignores steps under `DIRECTION_MIN_STEP_PX` (2) so
a lifting finger's jitter cannot flip it. It resets to 0 when a new touch or header drag
grabs the sheet.

**Persistent panels keep a directional two-stop rule.** With `min > 0` the floor IS a
resting stop, so `computeSnapTarget` uses `directionalSnapTarget(h, min, max, direction,
commitShare)` — `src/utils/directionalSnap.ts` (td's tower ↔ cards snap zone shared it until
that became two pages, 2026-12-07): heading up, it commits to max once `commitShare` of the gap above the floor;
heading down, to the floor once `commitShare` of the gap below max; short of that it
springs back. `commitShare` is the **`snapCommitShare`** prop (default 0.5 = nearest stop).
No caller passes it today: the eip passed 0.25 for its old {default, max} choice, which
the threshold rule replaced (2026-11-14).

**History.** Until 2026-11-14 default was a third resting stop — a release between
default and max chose between them by the directional rule (eip `commitShare` 0.25), and a
downward fling's momentum floored at default so a fling never closed the sheet.

The open height is a fixed fraction of the screen, deliberately *not* measured from
content, so every eip tab opens to the same extent.

### The cap is 1, and the top stop MERGES the sheet into the page (2026-08-30)

`MAX_HEIGHT_RATIO` used to be **0.92**, and that 8% strip of visible scrim was doing two
jobs at once: it said "there is a page behind this", and it was the tap-to-dismiss
target. Raising the cap to **1** removes both, so the top stop had to grow chrome that
replaces them. `writeMergeChrome` (`SheetPanel.tsx`) interpolates a ratio `t` from 0 → 1
across the last **`MERGE_ZONE_PX` (64)** of travel below the cap and paints, all of it as
direct style writes on the sheet element:

| at `t = 0` (a sheet) | at `t = 1` (a page) |
|---|---|
| `border-radius: 20px 20px 0 0` | square corners |
| `flashcard.sheetShadow` | no shadow — a merged sheet is not a surface *on* anything |
| `padding-top: 10px` above the grabber | the status-bar inset, so the grabber clears the clock |

The header is **not** in that table: it is permanent chrome, identical at both ends of the
ramp. It was the fourth row until 2026-09-05 (clipped to zero at `t = 0`, full-height and
opaque at `t = 1`).

Because it is a linear function of the sheet's height, the merge is continuous under the
finger — there is no state flip at a threshold to pop mid-drag — and on an *animated*
write it inherits the same `SNAP_DURATION_MS` transition as the height, so the corners,
the shadow and the header all arrive exactly when the sheet reaches its stop. It writes
nothing on a frame where `t` has not moved, which is every frame of a drag below the
merge zone. Like the height, **none of it is React state** — same reason (see "Height is
imperative").

### The panel header

> **The eip does not use it (2026-10-29).** `InfoCardSection` passes no `title` and
> `showClose={false}`: the eip draws its own title row and close control (a down caret, not
> a ✕) in its UPPER panel, and the title row telescopes in only toward max — see **§ Telescope** below. Everything in
> this section still holds for every OTHER titled sheet (skipped cards, notebook). The Compare
> panel is like the eip: it draws its title in `EipUpperPanel` and passes no `title`. The
> account sheet also has no `title`: see **§ Page-style sheet header**.

The **`title`** prop supplies it; it is a real `PageHeader` (`size="node"`), not a
lookalike, so the header a panel wears is the app's one header. It lives in
`SheetHeaderSlot` (`sheetStyled.ts`) as the sheet's **second flex child**, directly under
the grabber row.

**The slot re-pads it.** `PageHeader`'s node spec is 23px above the row and the shared
14px gap below (`SIZE_SPEC.node`, `HEADER_PAD_BOTTOM_PX`; 0 until 2026-11-14) — right on a page, where that padding is the gap under the status bar
and nothing sits below the header but the page itself. A panel header is a *band*, with the
grabber above it and the body below, so the same asymmetry reads as the title and the ✕
shoved against the band's bottom edge. `SheetHeaderSlot` overrides both to
`SHEET_HEADER_PAD_Y` (12px), which centres the row at about the height the 23/0 version
had.

**It is present at every height (2026-09-05).** It used to be *merge* chrome — clipped to
zero by the slot and interpolated in over the last `MERGE_ZONE_PX`, so a panel only said
what it was once it had become the whole screen — with a `headerMode="always"` opt-out for
sheets whose body had no title row of its own (the compare sheet of the time). Every call site wanted
the header at every height in the end, so the opt-out became the only mode and the prop is
gone. What this bought, beyond a panel that names itself at 60% height: the ✕ **stops
moving**. Three things went with the change —

- `SheetHeaderSlot` is a plain `flex-shrink: 0` wrapper (it was `height: 0;
  overflow: hidden; opacity: 0`), renamed from `SheetMergeHeaderSlot`;
- the mount-time measurement of the header's natural height is gone, along with
  `MERGE_HEADER_FALLBACK_PX` — nothing interpolates that height any more;
- `writeCloseOffset` is gone entirely (see the close cluster below).

**It carries the close cluster, not a chevron or a flame of its own.** `showBack={false}`
and `showFlame={false}`; the ✕ and, on study surfaces, `MinutePointsFireBadge` are passed
as `rightContent` instead. A chevron beside a permanent ✕ would be a second close button
doing the same thing, and `PageHeader` puts its own flame *last* — outboard of
`rightContent` — which would leave the flame in the corner rather than the ✕. `showFlame`
now has no caller at all in the sheet path; pages must never pass it.

**The whole header resizes the panel.** It is wrapped in `bindHeaderDrag` like the grabber
and the tab strip: the top edge is where a hand reaches to pull a sheet back down, and
before that binding only the 44px pill above it responded. `useDrag`'s `filterTaps` is
what keeps the ✕ inside it tappable.

Titles, one per host: the eip's **"More Info"** (**"Compare"** while comparing) is drawn
by its upper panel (§ Telescope), not through this prop; `SkippedCardsSheet` **"Skipped Cards"**, `NotebookWordPickerSheet` **"Choose a word"**, and
`AccountSheet` its selected tab's label. A panel with no `title` has no header and therefore no ✕ — it still grows to
full height, it just has no way out but a downward drag. Nothing ships in that state.

### The close cluster (✕ + flame)

One cluster per panel, in the header's right slot: `MinutePointsFireBadge` (study surfaces
only) then `SheetCloseX`, so the **✕ is the corner control** on every panel. `showClose`
overrides its presence; the default is "every modal panel has one, a persistent one does
not".

**Why study surfaces get the flame.** A panel covers its page's header, flame included,
and it does that precisely while the learner is reading a definition — which *is* study
time. So the eip panels on flp, acp and td's card view pass `showMinutePoints` (every `EipSheet` does), and the
indicator survives at every panel height. **Pull-up dictionary flows never show it**
(2026-10-06): the eip's compare band (`CompareBand`)
and the Writing Notebook's `NotebookWordPickerSheet` omit it. That changes only the indicator, not earning — the host page's own `PageHeader`
stays mounted under the sheet and its `useMinutePoints` tick keeps accruing. Only the **root** panel draws it (`depth === 0`):
a stacked child covers its parent completely, so a second flame would be one indicator
behind another, and a third `useMinutePoints` tick.

**It does not move (2026-09-05).** The cluster used to live in the grabber row and slide
between rows as the panel grew — down into the tab strip's row when the word trail
appeared, and (briefly) onto the merge header's title line once there was one.
`writeCloseOffset` measured the target row's centre against the chrome row's on every
frame of a drag, `EipTabStrip` reserved a 41px `CLOSE_COLUMN_PX` for the cluster to land
in, and `writeMergeChrome` re-ran the measurement whenever the merge ratio moved. All of
that is deleted. The header is permanent, so the cluster simply lives in it, and the panel's
one always-available control is in the same place at every height — which is the property a
thumb actually needs. The trail gets its reserved column back as usable width.

**The eip has no ✕ (2026-10-29).** Its close control is a down caret that closes the whole
panel through the render function's `dismiss` (§ Telescope). The trail's pop rule
(`onCloseX` → pop the showing word; popping the root closes the panel — § The trail is a
breadcrumb stack) now runs only on **Escape**, through `requestClose`; returning `true` from
`onCloseX` still means "handled, stay open".

### The trail is a breadcrumb stack

**Since 2026-10-29** the trail is a STACK, not a set of tabs: the showing word is always the
LAST crumb, and the trail always reads as the path from the root to it.

| Action | Effect on the stack |
|---|---|
| Drill into a NEW word (breakdown row, example segment, "used in" row) | push it |
| Drill into a word ALREADY on the stack, or tap its crumb | pop everything above it — it is the top again |
| Escape (desktop) | pop the top (back one word); popping the root closes the panel |
| Swipe right on the first sub-tab (Definitions) | pop the top (back one word); at the root it only rubber-bands — § Swiping past the first sub-tab goes back one word |
| Down caret (⌄) | close the panel; the stack is kept (it outlives the panel — below) |

Any pop also cancels an in-flight drill-in lookup, so a fetch that lands after the learner
walked back cannot push onto the trail they left. A popped crumb's state (sub-tab, sense
pick) is discarded with it; the crumbs below keep theirs, so walking back restores each
word's last sub-tab.

While a drill-in lookup is in flight, `useEipTabs` reports `drillPending` (from its
`pendingKey`: set when the lookup starts, cleared when the LIVE lookup settles — success or
failure — and by any pop, a new root or `clear`). The flp shows the `PawnLoader` on it
(`FlashcardsLearnPage`, docs/DECK_TOWER.md § "Loading feedback"); the other eip hosts
(Add Cards, Dictionary, the tower card view, Reader, Voice) do not read it yet. A failed
lookup is still silent.

Code: `src/features/flashcards/FlashcardsLearnPage/useEipTabs.ts` → `useEipTabs`
(`activeIndex` is derived as `tabs.length - 1`, never set), `popTo`, `pop`,
`openForEntryKey`; `EipTabStrip.tsx` (crumb tap → `popTo`); the hosts'
`onCloseX` (`EipSheet.tsx`, `FlashcardsLearnPage.tsx` → `pop`).

### The trail scrolls, holds up to 50 words, and outlives the panel

**Its row is always present** — it carries the down caret, the speaker and the Add key (hosts passing `showLearning`)
(§ Telescope) — but the **crumbs are hidden until the learner first navigates to another
word**: a panel opened on a word shows an empty trail slot, not a lone crumb repeating the
headword. The first push (a drill-in) latches the crumbs on for that trail's
life, so walking back to the root still shows the root crumb; only a new root
(`openForRoot`, `clear`) resets it. Code: `useEipTabs` → `trailShown`, passed to
`EipTabStrip` as `showCrumbs` by `EipSheet.tsx` and `FlashcardsLearnPage.tsx`; the strip keeps
its flex slot while empty so the Add key never moves. It is a bare breadcrumb
(`过去 › 去`: CJK 15px words, the showing one in ink, chevrons between), not filled pills.

Three rules, all changed on **2026-09-06**:

- **It scrolls sideways.** `.eip-entry-tab-list` is an `overflow-x: auto` row: touch pans
  it natively (`touch-action: pan-x`, `overscroll-behavior-x: contain` so the end of the
  trail does not rubber-band the sheet), and desktop drags it with the shared
  `useDragScroll` mouse-drag hook — the same gesture the card shelves use. No scrollbar is
  drawn; the pill cut off at the edge IS the affordance.
  The trail is the upper panel's only sideways scroller: the header gloss is one dd that
  wraps (2026-11-05; it used to be a swipeable sense list — docs/SHELF_REDESIGN.md § 7b).
- **It is capped by COUNT, not by width** — `MAX_EIP_TABS` (50) in `useEipTabs`. It used to
  be a width gate (`fitsNewTab`, which measured a candidate pill off-DOM and refused any
  word that would not fit the row entirely) because a half-pill reads as "scroll for more"
  on a row that does not scroll. The row scrolls now, so that reading is true, and the
  measuring apparatus (`measureTabWidth`, `readStripGeometry`, `fitsNewTab`, the per-tab
  `measuredWidth` cache, and the `stripRef` the hook took to read the geometry) is deleted.
  `useEipOverflowNotice` (an app notification, docs/NOTIFICATIONS.md; was `TooManyTabsSnackbar` until 2026-11-14) still fires on the counter, now at 50 rather than after a handful.
- **The active pill is scrolled into view** whenever the active index or the tab count
  changes — twice, because a just-pushed pill is mid-entrance (`eipPillIn` widens it from
  `max-width: 0`) and a scroll aimed at it then lands short. The second pass runs at
  `EIP_PILL_IN_MS`; on an already-mounted pill both passes are no-ops (only the distance
  needed to bring the pill inside the row is scrolled). ⛔ It scrolls the pill row's OWN
  `scrollLeft` (`EipTabStrip.tsx` → `scrollActiveIntoView`), never `scrollIntoView`: that
  scrolls every scrollable ancestor too, and during the open slide (§ Open slide) the pill
  is below the frame — opening Compare (then a crumb) scrolled the phone frame itself, which is
  `overflow: hidden` and so stayed shifted (fixed 2026-10-30). The same rule holds for
  anything inside a sheet: no `scrollIntoView`, and `focus({ preventScroll: true })`.

**The trail now outlives the panel.** Closing the eip no longer clears the tabs — the trail
belongs to the CARD, so reopening the sheet on the same card resumes the same drill-in
chain on the same word. It is dropped when the ROOT changes: the flp's next card (the
`currentIndex` reset effect, plus `openForRoot` reseeding), another card's info button on
acp, or the page unmounting. (In td's card view the root never changes, so the trail
lasts for the view's life.)

### Telescope — the eip's two panels (2026-10-29, Tower Tier 2)

The eip is two stacked panels (design file "Tower Tier 2 - Time of Day", EIP artboards):

| Panel | Rows | Component |
|---|---|---|
| **Upper** — the tinted `ground` | TITLE ("More Info" + flame — a leaf `PageHeader`; maximized only) · TRAIL (speaker · compare · words · Add key) · HEADER (headword tile, gloss — ONE dd, the chosen sense's else the default's; a multi-sense word's full list sits at the top of the Definition tab, `EipSenseList`) | `EipUpperPanel` (its compare face: `compare/CompareBand`) |
| **Lower** — the white SHELF | its own small grabber · content tabs (sunken segmented track) · tab body | `InfoCardSection` (`.eip-shelf`) + `InfoCardPanelBody` (draws no entry header — `EipEntryHeader` is mounted only by `InfoCardSection` in the upper panel) |

The shelf has a 24px top radius and a solid 3px `edge` lip above it; the sheet's `surface`
(the upper panel's ground) shows in its corners.

The content tabs' selected state is ONE white chip that **slides** between the three
segments (`SheetSegmentedTabs`, driven by `selectedTab`), on the same
280 ms easing as the content panes below (`TAB_SWIPE_TRANSITION`), so chip and pane arrive
together whether the tab was tapped or swiped.

**The upper panel TELESCOPES.** It is SheetPanel's opt-in telescope (`telescopeRef`,
`SheetTelescopeHandle`): SheetPanel writes the upper frame's height on every height write,
with the same transition, piecewise linearly in the sheet's height:

```
sheet h:   0 ────────── open (default) height ────────── max
upper:     0 ──linear──▶ rest                ──linear──▶ rest + extra
lower:     the remainder (flex: 1)
```

`rest` is the panel's natural height without the title row, `extra` the title row's (both
measured by a ResizeObserver, never in the per-frame write — `measureTelescope`). So as the
sheet opens, BOTH panels grow from 0 together; pulled toward max, the upper panel grows
again to reveal "More Info" and the flame. The frame clips and bottom-anchors its content
(`justify-content: flex-end`), so a short frame shows the header first and the title row
is the last thing revealed. A content change (a two-line gloss, a Compare slot filling) re-places
the frame at the current height.

**Close is a down caret (⌄), shown at every height (2026-10-29).** It replaces the ✕
entirely and sits where a page header's back chevron sits. SheetPanel's own header and ✕
are off for the eip (`showClose={false}`, no `title`); the caret calls SheetPanel's
`dismiss` (handed out by the `children` render function), which closes the whole panel —
it does NOT run `onCloseX`, so it never pops a word.

<a id="the-panel-down-key"></a>
**The panel down key (2026-12-18).** The caret is drawn as `src/components/sheet/PanelDownKey.tsx`:
the beginner keyboard's close key (≈42.43×24 face on a 3px lip, `keycapStyle.ts` → `whiteKeySx`),
white on a grey lip. The exit plate's gold was tried and dropped the same day (too loud). Every panel
lowered by a down arrow wears it: the eip, the account sheet (`SheetPageHeader`)
and the keyboard itself, always in the panel's **top-right corner**. Leaf pages keep the bare chevron, sheets with a ✕ keep `SheetCloseX`,
and Compare's back arrow stays bare. The white does not follow the eip's palette.

There is **one caret at every height (2026-10-31)**, pinned to the upper frame's top-right
(`.eip-upper__caret`), so it rides the top of the panel and no second caret ever comes on
screen. It replaced a handover in which the trail row's caret faded out as the title row
brought in its own.

- **At the open height** it sits on the TRAIL row's line, and the row's right
  end (the Add key or the crumbs) keeps clear of it.
- **Below the open height it is left behind (2026-11-14).** The shrinking frame clips its
  bottom-anchored rows off the top; the caret lifts by `--sheet-telescope-clip` (rest −
  frame height, written by `writeTelescope`) so it stays on the trail row's line and is
  clipped away with that row, instead of riding the descending top edge down over the
  entry header.
- **Toward max** it eases 12px down onto the page header's line while the TITLE row is
  revealed under it. That row holds a `visibility: hidden` key, which keeps the
  flame left of the pinned one. Over the second half of the travel the trail row's right end (the
  Add key or the crumbs) slides right into the corner the key left. Both read `--sheet-telescope-t` (0 at the open height → 1 at max) and
  `--sheet-telescope-transition` (the snap's duration, or `0ms` while dragging), which
  `writeTelescope` sets on the frame alongside its height.

**The speaker cluster leads the trail row (2026-10-31)** (`.eip-upper__speaker-cluster`; the
`SpeakerButton` comes from `InfoCardSection` as `speaker`). The
**compare button** (2026-12-17, `EipCompareButton`, `.eip-upper__compare`) follows it, midway to
the trail (`eipBandLayout.ts` → `SPEAKER_CENTER`, `COMPARE_CENTER`). The cluster does not move with
the sheet's height.

- The trail starts on a one-character headword keycap's right edge (`TRAIL_LEFT`), the gloss's line.
- Its right end stops short of the down key at the open height and slides out toward max: the Add
  key to the gutter, or the crumbs to the screen's edge (`trailRightMargin`).
- The gloss (`EipEntryHeader` → `glossToScreenEdge`) starts at the keycap itself: its box runs
  from the keycap's right edge to the screen edge. The text stays inside it: its left inset
  (`GLOSS_KEYCAP_CLEARANCE`) keeps it off the keycap, and its right inset is
  `EIP_PANEL_GUTTER`. (The box ran edge to edge so a swiped sense list clipped at the screen;
  the gloss has been one wrapping dd since 2026-11-05, so nothing swipes in it now.) A multi-character keycap pushes the gloss right; the
  trail does not move.
- The cluster keeps its width when either button is absent.
- The speaker speaks the showing word. It is the eip's only speaker: `EipEntryHeader` has
  no speaker/Learning action stack (and always draws an md cpcd).

**The title row is a real `PageHeader`** (leaf size, `showBack={false}`,
`safeAreaTop={false}`, `titleColor` = the palette ink, flame only with
`showMinutePoints`), so a maximized eip puts its down key, title and flame on the line
a drill-in page's header would (the title starts on the gutter, with no back control before it): the merged sheet's top padding is the status-bar
inset (`writeMergeChrome`, with `edgePadding` off below), PageHeader adds the leaf's 27px,
and its 18px side padding is the panel's own gutter. The flame rides the title row, so it
shows only toward max.

**There is no top grabber** (`SheetPanel` `showGrabber={false}`, 2026-10-29): the whole
upper panel and the shelf's small pill are the resize handles (`bindHeaderDrag`).

**No sheet edge padding** (`edgePadding={false}`): the sheet container's own 10px top /
18px bottom padding is dropped, so the upper panel starts at the sheet's top edge and the
white shelf runs to its bottom edge — with it on, the time-of-day `surface` showed as a band
under the shelf and a gap above the telescoping upper panel. At full merge the top still
takes the status-bar inset (`writeMergeChrome`).

Code: `src/components/sheet/SheetPanel.tsx` → `SheetTelescopeHandle`, `writeTelescope`,
`measureTelescope`, `surface` / `showGrabber` / `edgePadding` props;
`src/features/flashcards/FlashcardsLearnPage/EipUpperPanel.tsx`, `EipEntryHeader.tsx`, `EipTabStrip.tsx`, `InfoCardSection.tsx`; `src/components/SwipeableTwoLineText.tsx` (`insetStart` / `insetEnd`).

**Removed with it:** SheetPanel's `tabStrip` slot and its "grow the sheet for the strip"
ResizeObserver. The trail was the slot's only user, and an always-present trail inside the
telescope never appears mid-session, so there is nothing to grow for.

### Page-style sheet header — the account sheet (2026-10-31)

`SheetPageHeader` is the eip's close control and page-like max without its two panels: a
leaf `PageHeader` (the white down key + title, no flame) shown at every height, for a sheet that should be
indistinguishable from a drill-in page once maximized. `AccountSheet` is its one host.

- **The host turns most of SheetPanel's own chrome off:** no `title`, `showClose={false}`,
  `edgePadding={false}`, and it passes `telescopeRef`. The caret calls `dismiss`; the whole
  header is a resize handle.
- **It keeps the drag bar** (2026-11-08): SheetPanel's grabber row stays on (`showGrabber`
  default). Under `edgePadding={false}` the row takes back the container's missing 10px
  (`GRABBER_ROW_TOP_PAD_PX` + `SHEET_TOP_PADDING_PX`), so the pill sits 14px below the
  sheet's top edge like every other sheet's. The host passes `SheetPageHeader`
  `withGrabber`, which drops the header's own open top inset (the pill row already spaces
  it). The pill stays at max, so maximized the panel is a page with a drag bar on top.
- **The caret does not line up with the eip's** once the pill is shown: it sits 10px lower
  at the open height (without `withGrabber` it is on the eip's trail-row line,
  `OPEN_HEADER_TOP_PX`). The telescope's
  `extra` is a 10px spacer (`MAX_EXTRA_TOP_PX`) rather than a title row, so the frame
  reveals the difference over the same open → max travel.
- **Ground:** `AccountSheet` passes `surface={COLORS.background}`, the paper a page sits on,
  at every height, so the sheet never changes colour mid-drag and its white rows stay
  raised off the ground as they do on a page.

The panel also has three tabs (General · Follow · Settings) on the eip's selector,
`SheetSegmentedTabs`. The eip passes its theme palette's colours; the account panel takes the
defaults, which are framework tokens for a paper ground. As in the eip each pane is its own
scroller and `selected` is folded into `bodyKey`, so SheetPanel re-binds to the shown pane.
The strip is a resize handle too. Panes change by tap OR by a sideways swipe over the panes —
the eip's exact gesture, shared through `useTabSwipeTrack` (§ Interaction with the body's own
horizontal swipe). A pane mounts on first visit, and a finger landing on the panes mounts the
current tab's neighbours (`warmNeighbours`) so a swipe never drags in a blank page; merely
opening the panel still does not fetch the leaderboard.

Code: `src/components/sheet/SheetPageHeader.tsx` → `SheetPageHeader`;
`src/components/sheet/SheetSegmentedTabs.tsx` → `SheetSegmentedTabs`;
`src/pages/AccountSheet.tsx` → `AccountSheet`, `AccountSheetPanes`;
`src/components/sheet/useTabSwipeTrack.ts` → `useTabSwipeTrack`.

### Light / dark theme — the eip's palette

> ⚠️ **Dormant since 2026-12-14:** the Settings theme picker was removed and Dark delisted
from `ThemeContext` → `availableThemes`, so every device runs Light; the Dark paths stay in code
for a one-line revert.

The eip follows the app's colour **theme** (formerly Settings → Theme, `ThemeMode` in
`src/contexts/ThemeContext.tsx`), **not** the time of day. `eipPalette.ts` →
`eipPaletteFor(mode)` returns one of two fixed palettes; `useEipPalette.ts` → `useEipPalette`
reads the theme mode; `EipPaletteContext.tsx` → `EipPaletteProvider` publishes it, and pieces
read it with `useEipColors()` (the LIGHT palette outside a provider). The sheet
(`InfoCardSection`) mounts the provider — the eip's only host since the inline dictionary-cdp
panel was deleted (2026-11-10).

- **Light** — the Light theme. A pale **cornflower** (hue 261°, the writing platform's
  `bluCorn` hue) on the upper panel's ground and wells, at about 16% of the tower sky's
  chroma, so the sheet echoes td's blue without its loudness. The key lips and shelf grabber
  are hued to match. The lower shelf (the panel body) stays **white** by decision; the tab
  track is the well mixed into white. Faces, cards and ink are the app's light colours. Chosen
  2026-11-17 in the EIP Sky Tint Lab artifact; it replaced the design Day artboard's pale-sky
  tint (#E0F3FF at hue 238°, upper panel only), which the Dictionary page ground
  (`src/timeOfDay/tier2Look.ts` → `day`) still uses.
- **Dark** — the Dark theme. The design's *Night–inverted* artboard: slate panels (#2A3446
  upper, #1E2735 shelf), light ink, cards a lifted slate. The provider also **re-themes the
  subtree** — the flashcard palette's ink/border tokens are swapped — so everything that
  reads `theme.palette.flashcard.*` (cpcd, dd, synonyms, compare) follows without knowing.
  It is the design's own palette, NOT derived from ThemeContext's 'dark' MUI theme (still
  underived — [SHELF_REDESIGN.md](./SHELF_REDESIGN.md) decision D4).
- **Popups:** `src/components/CpcdPopup.tsx` (the copy toast and the est's definition popup)
  turns #2A3446 on the dark palette. Portalled, but the provider's `CpcdPopupTonesCtx` still reaches it.
- **History.** Until 2026-11-05 these were the DAY and NIGHT palettes, driven by the shared
  day clock (`src/timeOfDay/useDayClock.ts`) and blended across each twilight. The blend read
  as the eip dimming in daylight (fills sliding to slate under still-dark ink), so the clock
  was dropped for the eip. The Deck Tower, the Dictionary page ground
  (`tier2Look.ts`) and acp still follow the clock — so in the Light theme at night the
  Dictionary page shows a slate page ground behind a light eip sheet, and in the Dark theme
  by day a pale ground behind a dark one.

**Does not follow the dark palette:** anything reading `COLORS.*` directly — notably `SheetCloseX` (fixed `textFaint`). (The SensePicker's
white menu used to be listed here; the eip header no longer mounts the picker.)

**⚠️ Outside the colour framework** (like the tower's `NIGHT_SKY`): the phase grounds and
wells, the whole night palette, the shelf grabber (#D2D2D8 — no token is close)
and the Add key's check green (#008A48). Design values mapped to the NEAREST token instead:
`--edge` #E2E2E6 → `COLORS.grey` #E7E7EA; `--line` .08 → `COLORS.rowBorder` (.10); the
selected tab chip's `0 1px 2px @.12` → `SHADOW.rest` (@.05). The Dictionary page's tier-2
ground (`src/timeOfDay/tier2Look.ts`) carries the same day hexes for its page.

### Add key — the eip's Learning key (2026-10-29)

`EipAddKey` — the design's `.kc.add`, built exactly: a 92px raised key in the trail row,
at its right end (`+ Add` on a 5px lip, lifted 1px; held, it sinks 4px and loses the lip;
`✓ Added!` sits 2px low on a 2px lip with a green check). Driven by `useLearningToggle`
(EipSheet `showLearning`: the Dictionary page, td's card view and the Reader); tapping "Added!" removes. The hook is
optimistic: Add ⇄ Added! flips on the tap and the request follows after paint, so the key is
never disabled waiting on the network (LEAF_NODE_PAGES.md § "The Learning control"). **No glow.**
With `learningSkipsRoot` (td's card view) the key is hidden while the trail's root is
showing — the root is the saved card the view is about, so the key would only offer to un-save
it — and appears on every word drilled into from it. It is the app's only Learning control
(the dictionary cdp's glowing `LearningToggle` was deleted with that page, 2026-11-10). acp
offers none. **Outside the eip** it has one mount: the Reader's dictionary keycap
(VocabDisplayCard `renderHeaderActions`, wired by `src/reading/useReaderWordActions.ts`),
under the light palette `useEipColors` returns outside a provider. That toggle is SHARED with
the Reader's eip (EipSheet `sharedLearning`): while the eip shows the selected word, its trail
key runs on the keycap's state, so a tap in the eip flips the keycap's key behind the sheet
(drilled-into words use the sheet's own hook). There it also uses the key's
**`compact` size** (`size` prop; `KEY_SIZES`, width in `eipAddKeySizes.ts`) when the keycap
stacks its controls under a long headword — same press arithmetic, smaller key.

**The flp's key is ADD-ONLY (2026-11-11).** The flp mounts `InfoCardSection` itself, so it
calls `useLearningToggle` directly (`FlashcardsLearnPage.tsx` → `eipLearning`) and passes
`learning` only while the hook's `inLibraryOnLoad === false`: the server's answer when the
showing word was last *loaded*, not moved by taps. So a word already in Learning shows no key;
a word that is not (including a lent `'provisional'` card) shows `+ Add`; after a tap it stays
as `✓ Added!` (still tappable to remove) while that word is showing, and the next load
re-evaluates it and the key disappears. The hook re-loads on any entry change: walking the
trail away and back, or closing and reopening the eip (the hook is fed `null` while the panel
is closed). The flp root, the card being studied, is a working-loop
entry with no `discoverable` field, so the hook is inert there (`available` false) and the key
shows only on drilled-in words. A failed add/remove raises the flp's own
`flp-eip__learning-error-snackbar`. (An earlier add-only "+" on the flp was removed 2026-10-29;
this replaced it.) Code: `src/hooks/useLearningToggle.ts` → `inLibraryOnLoad`,
`FlashcardsLearnPage.tsx` → `eipAddKeyShown`.

**Both eip keycaps carry the straight-lip rounded edge** (a 1px top rim light just inside the
outline ring; docs/designGuidelines.md § "The rounded edge"). The headword tile also draws the
0.5px fillet over its lip; the **Add key does not** (nor the Reader's More Info key built to
its recipe, `src/reading/ReaderMoreInfoKey.tsx`): its inset outline ring sits between
face and fillet, so the fillet's face→lip blend read as a near-white seam under the outline
(dropped 2026-11-17 — the outlined-key exception). Code: `EipAddKey.tsx` → `restShadow`.

**Both eip keycaps press the same way** — the Add key and the headword tile use the app's
raised-key press, `src/theme/keycapPress.ts` → `keycapPressSx`: they SNAP down onto the lip
and back up with no transition. Since 2026-10-29 (by request) that is EVERY raised keycap in
the app — the tower plates (`towerPlate.ts` → `towerPlatePressSx`), the acp toolbar, the
Dictionary page's keycaps, the beginner keyboard and td's cards-page mini cards
(`src/components/miniCardStock.ts` → `cardStockPressSx`) all spread the same helper. Two options cover the
mini cards: `pressedX` pushes a key back diagonally. The press always moves through
`transform`, which composes with the inline `translate` that `useScrollStretch` writes on
those same cards mid-scroll. It used to
animate (the scene plate's 80 ms ease-out sink and 220 ms overshoot pop).

**`:active` does not work in the upper panel.** Both keys sit inside its drag handle, and
`useDrag` captures the pointer onto the handle on pointerdown; Chrome then applies `:active`
to the capture target, not the key under the finger, so a CSS-only press never shows. The
keys get their pressed look from pointer events instead — the app-wide keycap delegate
(`src/utils/keycapPressDelegate.ts` → `installKeycapPress`, below), which hears the release
on `window`, so the handle's capture does not matter.

**Every raised key presses through one delegate** (2026-10-30). `keycapPressSx` marks its
element with the custom property `KEYCAP_MARKER_PROPERTY` (`--keycap-press: 1`, registered
non-inheriting), and a single capture-phase `pointerdown` listener on `window` (installed
in `src/main.tsx`) finds the marked key under the finger and adds `KEYCAP_PRESSED_CLASS`
directly on the DOM — no React render, so the press is on the next frame even when the
tap's click does heavy work. A release sooner than `KEYCAP_MIN_HELD_MS` (100 ms,
`src/theme/keycapPress.ts`) keeps the key down for the rest of it; 8px of travel (a sheet
drag, a scroll) or a `pointercancel` lets it up at once. Disabled keys (`:disabled`,
`aria-disabled="true"`) are skipped, presses are per pointer, and a `MutationObserver` puts
the class back if React rewrites a held key's `className` (the Add key flips to Added! on
the tap itself). No consumer wires anything: the tower plates (Compare, More
Info), these two eip keys, the acp toolbar, the Dictionary page's keycaps and the beginner
keyboard all get it by spreading `keycapPressSx`.

### Height is imperative, not React state

`heightRef` + a direct write to `element.style.height` (`writeHeight`) are the only
owners of the sheet's height; `height` never appears in the JSX `style` prop, so
React has no record of it and can never overwrite it. This matters because callers
pass `children` as a **render function** (`InfoCardSection`), so any state update in
`SheetPanel` re-renders the whole eip body — which, at one update per touchmove and
per momentum frame, produced the long frames that made flings stutter and die early.

`writeHeight(h, animate)` also owns the CSS transition: it is set for exactly the one
write that wants it and cleared for every other. So grabbing a snapping sheet returns
to 1:1 finger tracking immediately instead of trailing by the snap duration.

`freezeHeight()` pins the sheet to its **on-screen** height (via
`getBoundingClientRect`, minus any open slide's offset) and kills the transition. It is called on a gesture's first
*real movement*, never at touch-down — so a tap can't interrupt the open animation,
but a drag always takes over from what the user sees rather than from an animation's
not-yet-reached target.

### Open slide (transform, not height) — 2026-10-30

A modal sheet's OPEN is the one motion not on the height model: `playEntrySlide` lays the
sheet out at its open height in one write and slides it up from below the frame
(`translateY(h + ENTRY_SLIDE_SHADOW_CLEARANCE_PX)` → `0`, `SNAP_DURATION_MS` ease-out),
then hands back (`endEntrySlide`). Animating `height` from 0 re-laid-out the whole eip body
on every frame of the open; a transform is compositor-only. Side effect: the telescope
frame (upper panel) is at its open height from the first frame rather than growing with
the sheet.

While the slide runs, the visible height is `heightRef − translateY`. **Every height write
takes over from it**: `writeHeight` (and `applyResize`, which reads `heightRef` first)
call `endEntrySlide(true)`, which pins the height to what is on screen and clears the
transform before the write — so a grab, a wheel tick, a scrim-tap dismiss or Escape during
the slide continue from where the sheet visibly is. Drags, snaps and the dismiss still
animate height.

While it slides the sheet is laid out BELOW the frame, so anything in it that asks the
browser to reveal itself (`scrollIntoView`, a `focus()` without `preventScroll`) scrolls
the frame instead — see § "The trail scrolls, holds up to 50 words, and outlives the panel" → the active-pill scroll.

---

## Gesture mode lock

A touch gesture picks one mode on its **first committed move** and keeps it for the
rest of the gesture *and* for its release momentum. Modes never cross over: a resize
that reaches a boundary is a hard stop, and the user must lift and start a fresh
gesture to begin scrolling (or vice versa).

- swipe **up** (`dy > 0`) → `resize` while there is room to grow, else `scroll`. With
  `squeezeOnOverstretch`, a maxed sheet whose content cannot scroll further down also
  takes `resize`, which then overstretches (see "Overstretch")
- swipe **down** (`dy < 0`) → `scroll` while the content is off its top, else `resize`

### Only `resize` is driven by JS; `scroll` is native

The mode decides *who moves the pixels*, and this is the load-bearing part:

| Mode | Driver | `preventDefault()`? |
|---|---|---|
| `resize` | `applyResize` → a direct write to `element.style.height` | **yes** |
| `scroll` | the **browser**, panning the body's scroller | **no** — the handler returns |

A body's scroller therefore MUST carry `touch-action: pan-y` (plus
`overscroll-behavior: contain`, since the browser now owns the pan and would
otherwise chain it into the page behind the sheet). `SheetPanel` cancels only the
touchmoves it converts into a resize, and the mode is locked on the gesture's
**first** committed move — the one touchmove that is still cancelable — so a resize
is never lost to a scroll the browser already started.

> **Why (2026-08-24).** `scroll` mode used to do `scrollEl.scrollTop += dy` inside
> this non-passive handler, with the scroller pinned to `touch-action: none`. That
> put the scroll on the **main thread**, so every frame of it waited on whatever
> React/layout work the body was doing. On a light body (the eip) it was invisible;
> on the (since deleted) decks panel — ~470 mini cards, each with a cpcd row that
> re-measures itself — it stuttered badly, while the identical grid on a natively
> scrolled page did not. Handing `scroll` back to the compositor closed the gap.

> **The eip's own panes were missed by that change (fixed 2026-08-28).**
> `InfoCardSection` kept passing `scrollTouchAction="none"` down to
> `InfoCardPanelBody`'s three tab panes, so in the eip `scroll` mode did nothing at
> all: `SheetPanel` correctly stopped writing `scrollTop`, and the browser refused
> to pan a `touch-action: none` element. The symptom was that a drag grew the sheet
> normally but the content stayed frozen once the sheet hit max height — visible
> only on the est tab, the one pane whose content routinely overflows. The panes now
> pass `pan-y`, which also leaves the tab-swipe free to `preventDefault` horizontal
> moves (the browser never owns those under `pan-y`).

---

## Release: snap, dismiss, or fling

Release velocity is measured over the **last `VELOCITY_WINDOW_MS` (90ms)** of samples,
not smoothed over the whole gesture — so a quick flick at the end of a slow drag still
flings. A release landing more than that window after the last move counts as
stationary (velocity 0): the finger was parked when it lifted.

On `touchend` (only when the *last* finger lifts):

1. `resize` mode and height < default → **dismiss** (below the threshold).
2. `|v| < FLING_MIN_VELOCITY` (or overstretched) → **settle** (`computeSnapTarget`).
3. otherwise, a **modal** panel's fling picks a stop outright: **down → dismiss** (from
   any height, max included), **up → animate to max**. No coast — the snap/dismiss
   animation is the follow-through.
4. a **persistent** panel's fling → **momentum** — `resize` mode only. A `scroll` gesture
   is the browser's, fling included; running our rAF momentum on top of a native fling
   would double-scroll, so `touchend` returns early for it.

### Momentum (persistent panels only)

Momentum in `resize` mode is clamped to `[minHeight, max]`: a downward fling coasts to the
floor and stops there; an upward fling stops dead at max. Inertia still cannot cross
between the two modes — the gesture's mode is locked before either kind of inertia can
start.

Momentum integrates with a capped frame time (`MOMENTUM_MAX_FRAME_MS`, 32ms) so one
janky frame can't teleport the sheet or wipe out the fling through the
`decay^(dt/16)` term. Whenever momentum ends — decayed out or stopped at a boundary —
`resize` mode runs `settle()` so it always comes to rest on a stop.

The live-finger path uses floor `0` for a modal panel (that's the dismiss gesture).

### Overstretch — pulling past max squeezes the upper panel (2026-11-05)

Opt-in via SheetPanel's **`squeezeOnOverstretch`** prop (requires a telescope); the eip
(`InfoCardSection`) turns it on, AccountSheet does not. A **live** resize drag that reaches
max keeps going: the sheet cannot grow (it is the whole screen), so the extra travel goes
into `overstretchRef` (raw px past max) and squeezes the upper, colored panel's **spacing**.
No row changes size:

- the telescope handle declares `squeezable`, the px of gap it can give up. The eip gives
  up **every vertical gap below the title row**: `TRAIL_TOP_PAD` (10, title → trail),
  the trail row's slack around its 30px buttons (`TRAIL_ROW_SLACK`, 3 above and 3 below:
  the row is 36px), `HEADER_GAP` (6, trail → entry header) and `HEADER_BOTTOM_PAD` (17,
  entry header → shelf), 39px in all. The compare face rides the same squeeze.
  Lips are not spacing and stay: the headword keycap's 4px bottom margin, and, when the
  Add key is present, the trail row's bottom slack, which its lip hangs into;
- `writeTelescope` shrinks the frame by `S = rubberBand(raw, squeezable)` (the iOS
  rubber-band curve, `OVERSTRETCH_RESISTANCE` 0.55, asymptotic to `squeezable`) and writes
  `--sheet-squeeze` = `S / squeezable` (0 → 1) on the frame;
- `EipUpperPanel` (`squeezeShift`) closes its gaps from that fraction. **No component
  changes height, and the title row ("More Info" + flame) is not affected at all.** It and
  the pinned caret stay put while the trail row and entry header close up toward the
  shelf. The rows are offset with `position: relative; top`. That is not a layout change,
  so `measureTelescope` never sees the squeeze. It is also not a transform, which would
  make the trail row a containing block for fixed-position popups;
- the white shelf (`flex: 1`) rides up into the freed space.

Release always springs back: `settle()` zeroes the overstretch and re-writes max
**animated**, so the frame height and the row offsets (which ride
`--sheet-telescope-transition`) return together on the snap transition.
A release while overstretched never flings. The sheet height itself never leaves max, so
the merge chrome is untouched.

Who can overstretch: the touch `resize` path (`applyResize(dy, minH, true)`) and the
header/pill drag (`bindHeaderDrag`), both through `writeVirtualHeight` (a "virtual height"
= real height + overstretch). Momentum and the wheel cannot. A fresh upward swipe on the
**body** at max scrolls natively while the content can still scroll down. When it
cannot (the content is short, or already at its bottom), the swipe locks to `resize` and
squeezes. The lock is taken on the first move, so a native scroll that reaches the bottom
mid-gesture does not squeeze; lift and pull again. A gesture caught mid spring-back is
always `resize`, so the squeeze is never stranded. `freezeHeight`
recovers the raw overstretch from the frame's on-screen height (`inverseRubberBand`), so
grabbing a panel mid spring-back continues from what is visible.

Code: `src/components/sheet/SheetPanel.tsx` → `squeezeOnOverstretch`, `overstretchRef`,
`rubberBand`, `inverseRubberBand`, `writeVirtualHeight`, `writeTelescope`, `settle`,
`freezeHeight`, `SheetTelescopeHandle.squeezable`; `EipUpperPanel.tsx` → `squeezeShift`,
`squeezable`; `InfoCardSection.tsx` (opts in).

### Wheel (desktop)

`deltaY > 0` grows the sheet; `deltaY < 0` shrinks it, but only from the top of the
content. A wheel gesture has no release, so crossing below the default height
dismisses immediately. Because nothing settles a wheel gesture, it is the one input
that can still park a modal sheet **between** default and max (kept deliberately,
2026-11-14). Only the top-most mounted `depth` reacts (module-level
`mountedDepths` set); touch is already top-only via DOM hit-testing.

### Escape key (desktop)

Escape does exactly what the ✕ does: both call `requestClose`, which runs `onCloseX`
first and only `dismiss()`es when it does not return `true`. So on the eip, Escape pops
the word that is showing, and the panel closes only when the root itself is popped. Only the **most recently opened dismissible panel** reacts. That panel is tracked
by a module-level `escapeStack` of per-panel tokens in mount order. It is separate from
`mountedDepths` because that set is keyed by depth and also holds persistent sheets.
Persistent panels (`minHeight > 0`) never register. Escape still works while focus is
in a text field inside the sheet. It is ignored when the key auto-repeats (holding
Escape would empty the trail at once), during IME composition, and when it comes from
inside an MUI Modal/Dialog. MUI handles Escape for its own dialogs and does not stop
the event from propagating, so without that check one press would close both the dialog
and the sheet under it.
Code: `src/components/sheet/SheetPanel.tsx` → `requestClose`, `escapeStack`, the
"Escape = the ✕" effect.

### Dismiss

`dismiss()` is idempotent (`dismissingRef`), stops momentum, animates to 0, and calls
`onClose` on a `SNAP_DURATION_MS + 20` timer — a timer rather than `transitionend`
because the duration is ours and a timer can't be missed if the transition is
interrupted or never fires. **Tapping the scrim goes through `dismiss()` too**; it used
to call `onClose` directly, so the sheet and its dim vanished in a single frame while
every other close path shrank.

`dismiss()` also **fades the scrim out** over `SCRIM_FADE_OUT_MS` (= `SNAP_DURATION_MS`),
so the dim leaves with the sheet instead of staying fully lit for the whole shrink and
then popping off. The fade IN is the other half and lives elsewhere: a mount-time
keyframe on `EicScrim` (`eicScrimIn`, 0.18s), because mounting is the whole trigger.
The fade OUT cannot work that way — only `SheetPanel` knows a dismiss has begun — so it
is written imperatively (`scrimRef`), for the same reason the height is: a state flag
would re-render the entire sheet body through the `children` render function on the way
out. It sets `animation: none` first and flushes, so the transition starts from a real
computed opacity of 1 rather than from the finished keyframe.

A host that unmounts the panel WITHOUT going through `dismiss()` (a route change, say)
still gets no fade — there is no animation frame left to play it in.

---

## The scrim covers the screen — and must share the sheet's stacking context

`EicScrim` is `position: absolute; inset: 0`, which dims exactly its nearest positioned
ancestor. Rendered in place that ancestor was the host page's content area (flp's
`ContentArea`), so the page's own header stayed bright and the dim read as covering only
part of the screen. `SheetPanel` therefore **portals** the scrim out, in a layout effect
that walks up from the panel's in-place anchor (`nearestScrimHost`, `SheetPanel.tsx`).
Since 2026-08-30 the **sheet is portaled to the same host**, for the height reason in
"Mount sites" above; everything below about choosing that host applies to both layers.

The host is **not** unconditionally the phone frame. It is the nearest ancestor that
satisfies BOTH of:

1. **It creates a stacking context** (`transform` / `filter` / `perspective` /
   `backdrop-filter` / `contain` / `will-change: transform`) — or it IS the frame-level
   host, which is where the walk stops.
2. **It covers the frame** (rect check). An animated inner box could satisfy (1) without
   filling the screen; hosting there would dim a box instead of the page, so the walk
   falls back to the frame-level host.

`document.body` is the last-resort fallback.

**The frame-level host is `.mobile-demo-frame`** (`FrameRoot`), and it works only because
that element is **positioned**. Sheet layers are `position: absolute`, which resolves
against the nearest positioned ancestor; `FrameRoot` was once static, and hosted there the
sheet escaped the frame entirely and pinned itself to the initial containing block. On
mobile that is invisible (the frame is full-bleed, so the two rects coincide), but on
**desktop the frame is a 402px centered card and the sheet spanned the whole browser
window** (fixed 2026-09-06). `FrameRoot` now carries `position: relative` itself — it is
what the footer bar pins against — and its height is the on-screen height, which is what
`parentElement.clientHeight` in the height model wants.

> Until 2026-09-13 the host was an inner `FrameViewport` box, which existed to reserve a
> strip at the bottom of the iOS home-screen app. That strip turned out to be the bug
> rather than a necessity, so the box is gone and `position: relative` moved up to
> `FrameRoot` — see [IOS_STATUS_BAR_BUG.md](./IOS_STATUS_BAR_BUG.md) § 3 round 6.

**Why (1) matters — the cdp bug (fixed 2026-08-24).** z-indexes only compare inside a
shared stacking context. `NodePage`'s `Surface` carries the page-slide `transform`
(`usePageSlide`), which both creates a stacking context and becomes the containing block
for absolute descendants. The sheet's `11 + depth·2` was sealed inside `Surface`, `Surface`
itself competed at `auto`, and a frame-hosted scrim at `10 + depth·2` painted over the
entire page **including the sheet** — the cdp's eip looked greyed out the whole time it
was open. Hosting the scrim inside `Surface` puts the two back in one context. Any new
page archetype that transforms its surface inherits the fix automatically.

- **Not `position: fixed`** — on desktop that resolves against the viewport and would dim
  the browser window around the phone card.
- **Plain pages are unchanged.** flp's content area is `position: relative` with
  `z-index: auto` and creates no stacking context, so the walk still reaches the frame.
- **The footer is hidden for every modal sheet, by the sheet itself** (2026-08-30).
  `SheetPanel` calls `useHideFooter(minHeight <= 0)`, so the hold covers its whole
  lifetime on every host and is released on unmount. It used to be each page's job —
  `useHideFooter(eipOpen)` in `AddCardsPage`, `useHideFooter(infoOpen)` in
  `VocabCardDetailPage` (the routed cdp, itself deleted 2026-11-23), **both now deleted** — which left other hosts' modal sheets
  without one. A **persistent** sheet keeps the footer: it is page furniture whose
  resting height is chosen to clear the bar, not a modal that takes over the screen.

  Hiding the bar is not cosmetic. It is opaque, rendered at frame level
  (`FooterPresenter`, z-index 100) and outside every page's DOM, so it covered the
  sheet's bottom ~`FOOTER_CLEARANCE`px — including the end of whichever tab pane was
  showing. The pane still scrolled (its content had already reached the end); the end
  was simply underneath the bar, which read as "this tab refuses to scroll". That was
  the cdp definition-tab report (fixed 2026-08-28). Note the sheet's z-index now clears
  the bar on its own (1201 > 100); the hold is what keeps the bar from sitting *beside*
  a full-height sheet with nothing to do.

---

## Drag zones outside `root`

The grabber, the eip's upper panel (trail + entry header) and the shelf's grabber sit
**outside** the body's `root`, so the raw touch listeners never see them. They share `bindHeaderDrag`
(`useDrag`, `axis: "y"`, `filterTaps: true`) instead, which tracks absolutely from
the height captured on the drag's first real movement and calls the same `settle()`
on release. `filterTaps` keeps taps on header icons and tab chips working.

## Off-screen panes mount late

`InfoCardPanelBody` renders only the ACTIVE pane's content on the opening commit. The
other panes' scrollers are mounted (empty) from the start — so `paneRefs`, the edge fades
and the track never change shape — and their `InfoCardTabContent` fills in once
`panesWarm` flips: `OFFSCREEN_PANES_WARM_MS` (260 ms, just past the open slide) after
mount, or at once on the first touchstart on the track (a swipe must find its neighbour
drawn). A tapped tab needs nothing: the active pane always renders. One-way — once warm,
all panes stay mounted for the panel's life.

## Interaction with the body's own horizontal swipe

`InfoCardPanelBody` (and `AccountSheet`) bind their own **raw** touch listeners on an
inner clip box — both through the shared hook `src/components/sheet/useTabSwipeTrack.ts` →
`useTabSwipeTrack` — so its `stopPropagation()` runs before `SheetPanel`'s ancestor
listener (React synthetic handlers would be too late — see the long comment at the hook's
gesture effect). It swallows every touchmove until its axis lock resolves; if it resolves `y`
it stops interfering and `SheetPanel` sees one correct larger delta covering the
gesture so far.

### Rubber-band at the ends of the tab strip

Toward a neighboring tab the finger delta is clamped to one pane width. Toward an
**end** of the strip — left on the last tab (breakdown / "used in"), right on the first
(definition) — the track used to clamp to exactly **zero** travel, which is visually
indistinguishable from "this tab has no swipe at all". It now rubber-bands instead:
the track follows the finger at `TAB_SWIPE_EDGE_RUBBER_RATIO` (0.25) of its travel,
capped at `TAB_SWIPE_EDGE_RUBBER_MAX_PX` (40px), and springs back on release. The cap
sits below the commit threshold (`paneWidth · TAB_SWIPE_COMMIT_RATIO`, 0.16 since
2026-11-14 — ~60px on a 375px pane) and
`settleDrag` rejects out-of-range targets, so an overscroll can never land on a tab
change. See `useTabSwipeTrack`'s touchmove handler and the constants at the top of
`src/components/sheet/useTabSwipeTrack.ts`.

### Swiping past the first sub-tab goes back one word

On the eip sheet, the first sub-tab's left edge is not always an end. While the trail
has a word **below** the showing one, a right-swipe on Definitions follows the finger
like a swipe toward a real neighbour (no rubber-band), and a release past the commit
threshold pops the showing word. It is the same `popTo(activeIndex − 1)` as tapping the
previous crumb, so that word comes back on its **remembered** sub-tab, and the entry
pager slides it in from the left.

There is deliberately **no forward counterpart**: the trail is a stack (§ The trail is a
breadcrumb stack), so nothing sits after the showing word, and a left-swipe on the last
sub-tab still rubber-bands. At the root the host passes no handler, so both ends rubber-band.

On release the hook clears its inline transform before calling the handler. The pop's
entry-jump effect (`InfoCardPanelBody`) pins the track for the new word in the same
commit, so nothing visibly snaps back. A handler that changes nothing leaves no stuck track.

Code: `src/components/sheet/useTabSwipeTrack.ts` → `useTabSwipeTrack` (`onSwipePastFirst`,
`settleDrag`, the touchmove `hasNeighbor` check); `InfoCardPanelBody.tsx` / `InfoCardSection.tsx`
(`onSwipeBack`, a pass-through); the hosts `FlashcardsLearnPage.tsx` and `EipSheet.tsx`
(`onSwipeBack`, set only when `eip.activeIndex > 0`).

---

## Word-trail transitions (entry pager)

Two horizontal motions live in this panel and they must not fight:

| Motion | Scale | Owner |
|---|---|---|
| Sub-tab track (definition / examples / breakdown) | one pane | `InfoCardPanelBody` — declarative transform + `TAB_SWIPE_TRANSITION`, plus the drag path above |
| **Entry pager** (word ↔ word in the trail) | whole panel body | `InfoCardSection` |

A drill-in (breakdown character, example segment, "used in" row) pushes a **new pill**
onto the trail whose sub-tab starts at Definitions. Because the body is a single
persistent instance serving every entry tab, that used to show up as the sub-tab track
sliding **backwards** to Definitions — motion that read as "you went back" while the
trail had in fact grown forwards.

Now:

1. **The sub-tab track jumps silently on an entry change.** `InfoCardPanelBody`'s
   entry-jump `useLayoutEffect` pins the track inline with `transition: none` at the new
   entry's resting transform, flushes, and hands the position back to the declarative
   style on the next frame. Its `entryJumpRef` also suppresses the `selectedTab` effect's
   inline-clear for that one frame (which would otherwise restore the transition and let
   the suppressed slide play). Both the rAF and the effect cleanup clear the pin, so a
   second drill-in in the same frame cannot leave the track frozen. The effect depends on
   `selectedTab` as well as the entry key and gates on the key having actually changed —
   a plain sub-tab tap keeps its normal slide.
2. **The panel body slides in from the side the trail moved.** `InfoCardSection` runs a
   WAAPI enter animation (`ENTRY_SLIDE_TRAVEL_PCT` 34%, `ENTRY_SLIDE_MS` 280ms, easing
   matched to `TAB_SWIPE_TRANSITION`) on a wrapper around the body whenever the active
   tab's **id** changes; the direction is the sign of the `activeIndex` delta, so a pushed
   word enters from the right and a pop (Escape, or tapping an earlier crumb) enters from the
   left. Hosts opt in by passing `entryTabId` / `entryTabIndex` (the flp does, and `EipSheet`
   does for all its hosts — acp, td's card view, the Dictionary page).
   - It is **enter-only** — the outgoing word's DOM is already gone — which is why the
     travel is a fraction of the panel width rather than a full page.
   - It is **imperative, not a keyed remount**: remounting would tear down the three
     always-mounted panes, re-bind `bodyKey`'s scroll coupling, and drop per-pane scroll.
   - The wrapper sets `overflow: hidden` only for the animation's duration, so nothing
     the panel legitimately overhangs with (menus/popovers) is clipped at rest.
3. **The new pill grows into the strip.** `EipEntryTab` carries a mount-time keyframe
   (`eipPillIn`, `styled.ts`) animating max-width + horizontal padding + opacity, so the
   pills already on the strip are pushed aside rather than jumped aside. A pill only ever
   mounts when a word is added to the trail, so the mount *is* the trigger — no state.

---

## Header tap-to-copy (headword)

**Added 2026-09-06.** Tapping the eip header's headword copies it. Successive taps
**alternate**: the first copies the **characters**, the next copies the **pinyin**, then it
cycles back — each confirmed by a small floating caption ("Characters Copied!" /
"Pinyin Copied!") that self-dismisses after `COPY_MESSAGE_MS` (1.4 s).

- **Where it lives.** The behaviour is a `CPCDRow` property (`tapToCopy`, defaulting to
  false), threaded through `ForeignText` and switched on for the eip header's
  `ForeignText` in `EipEntryHeader` (and the Dictionary page's result headwords,
  `DictionaryEntryRow.headwordTapToCopy`, and the Reader keycap's headword for a word with
  a single reading — one with several cycles its reading instead,
  [USER_DOCUMENT_FEATURE_SUMMARY.md](./USER_DOCUMENT_FEATURE_SUMMARY.md) § "Reading choices"). It is opt-in because most cpcd surfaces
  already own the tap (flip the card, select a segment); the eip header is the one place
  the headword is shown purely as a reference, so a tap there has nothing else to mean.
- **The headword sits in a pressable KEYCAP (2026-10-29).** The raised tile around it
  (`.mobile-demo-eic-headword-tile`, a `ButtonBase`) is at least `HEADWORD_TILE_MIN` (81px)
  both ways, so a one-character word is a true square, and sinks onto its 4px lip while held with
  the app's raised-key press (`keycapPressSx`, § Add key), and the WHOLE tile copies: a tap on its padding is forwarded as a click on
  the cpcd row (`EipEntryHeader` → `copyFromTile`), so CPCDRow stays the one copy
  implementation (alternation and caption included).
- **The caption is the est's popup**, not a new widget: `CpcdPopup`
  (`src/components/CpcdPopup.tsx`), anchored to the row's root element, non-interactive,
  class `.cpcd-row__copy-toast`. See
  [EXAMPLE_SENTENCES.md](./EXAMPLE_SENTENCES.md) § "Segment popup → eip drill-in".
- **What is copied.** Characters = the row's items joined; pinyin = each item's syllable
  joined by spaces, empty syllables dropped (so it matches how the row reads on screen and
  how the dictionary stores a pronunciation). A row with **no** pinyin at all never enters
  the pinyin leg — it always copies characters.
- **Which field is next** is a ref, not state: it must advance synchronously so a fast
  double tap sees the first tap's result, and it drives no rendering.
- **Clipboard fallback.** `src/utils/copyToClipboard.ts` prefers
  `navigator.clipboard.writeText` and falls back to a hidden-textarea `execCommand('copy')`,
  because the async Clipboard API only exists in a secure context and this app is regularly
  opened over plain http on the LAN. A failed copy says "Copy failed" rather than claiming
  success.
- **It does not fight the sheet drag.** The header doubles as the drag-to-resize handle
  (`headerDragBind`), but `useDrag` is configured with `filterTaps`, so a tap is not a drag
  and the click still reaches the row.
- **Latin-script (es) headwords are unaffected** — `ForeignText`'s plain-text branch has no
  pinyin half to alternate with and ignores the prop.

---

## CpcdPopup motion (2026-11-10)

Every `CpcdPopup` — the est's segment definition box, the header's copy caption, and the
Definition tab sense list's commonality popup — **grows in** with the hint bubble's
grow-in, and fades away on exit (owner's picks):

- **Enter:** grows out of its anchor from a speck, overshoots to 1.08, settles
  (`HINT_MOTION.growMs`, plain ease-out — the overshoot is in the keyframes). Above its anchor
  it grows up (`growIn`, origin bottom-centre); flipped below, it grows down
  (`growInFromAbove`, origin top-centre); floated right (`placement="right"`, the
  single-column sense list since 2026-11-17) it grows sideways (`growInFromLeft`, origin
  left-centre) — all read from Popper's resolved `placement`.
- **Exit:** a plain fade away (`fadeOut`, `FADE_OUT_MS` = 160ms, ease-out). The hint
  bubble's pop (swell + ring) was tried first and dropped the same day as too loud for a
  caption. A fading card takes no taps.
- **Reduced motion:** a plain fade in; the exit is already a fade.
- **Subject change while open** (`contentKey`: the sense index, the est's segment range): the
  card re-mounts and grows in afresh at the new spot instead of sliding there. The copy caption
  passes none.
- **Mechanics:** Popper's `transition` mode keeps the popup mounted after `open` falls until
  `TransitionProps.onExited`, which `CpcdPopupMotion` calls on a `FADE_OUT_MS` timer (not
  `animationend`, which a skipped animation never fires). Callers clear their anchor and
  caption on close, so the popup holds the last open anchor, caption, `interactive` (the est's
  drill-in chevron and left-aligned layout) and `pressed` grey (`held`) through the fade —
  the card fades out exactly as it last looked, nothing inside it changing first.

**Code:** `src/components/CpcdPopup.tsx` → `CpcdPopup` (`held`, `contentKey`),
`CpcdPopupMotion`; `FADE_OUT_MS`; `src/components/hintBubble/bubbleKeyframes.ts` (shared with
`HintBubbleSurface`); `src/components/hintBubble/hintMotion.ts` → `HINT_MOTION`; callers
`src/components/SegmentedSentenceDisplay.tsx`, `src/components/CPCDRow.tsx`,
`src/components/SenseList.tsx` (the eip's and the Reader's sense list).

---

## Pane scrollbar (overlay, never a gutter)

Each eip tab pane hides its native scrollbar (`hiddenNativeScrollbarSx`) and gets a thin
thumb drawn **over** its content by `OverlayScrollbar`. A classic desktop scrollbar takes
~15px of width, and reserving that width (`scrollbar-gutter: stable`, the old approach)
pushed every pane's content off-centre. The thumb is display-only (`pointer-events:
none`) — wheel/trackpad/touch still scroll the pane — appears while the pane scrolls and
fades out ~0.9s after. It is a sibling of the scroller inside a non-scrolling
`.mobile-demo-tab-pane-slot`, so it neither scrolls with the content nor gets clipped by
the pane's edge-fade mask.

The AccountSheet's three panes (Account / Friends / Settings) use the same pair, each
scroller inside a non-scrolling `.account-sheet__pane-slot`. Without it, a pane's content
narrowed by the bar's width whenever it grew past the viewport (a friend row expanding)
and widened again when it shrank.

Code: `src/components/OverlayScrollbar.tsx` → `OverlayScrollbar`,
`hiddenNativeScrollbarSx`; `InfoCardPanelBody.tsx` (the pane slot);
`src/pages/AccountSheet.tsx` → `AccountSheetPanes`, `paneScrollSx`.

## Referenced code

- `src/components/sheet/SheetPanel.tsx` — everything above
- `src/components/sheet/SheetPageHeader.tsx` — the page-style header (§ Page-style sheet header)
- `src/components/sheet/SheetSegmentedTabs.tsx` — the sunken tab selector, shared by the eip and the account panel
  (the scrim portal host, constants block, `computeSnapTarget`, `writeHeight`/`freezeHeight`/`applyResize`,
  the open slide: `playEntrySlide`/`endEntrySlide`/`entrySlideOffset`,
  `settle`/`dismiss`, `bindHeaderDrag`, the wheel + touch effect, `startMomentum`,
  the telescope: `SheetTelescopeHandle`, `writeTelescope`, `measureTelescope`)
- `src/features/flashcards/FlashcardsLearnPage/EipUpperPanel.tsx` — the eip's upper
  panel (PageHeader title row, trail row with the down caret, entry header slot); the
  telescope's frame
- `src/features/flashcards/FlashcardsLearnPage/EipAddKey.tsx` — the Dictionary eip's
  Add ⇄ Added! key
- `src/features/flashcards/FlashcardsLearnPage/eipPalette.ts` (`eipPaletteFor`,
  `EIP_LIGHT_PALETTE`), `useEipPalette.ts` (`useEipPalette`, `useEipColors`),
  `EipPaletteContext.tsx` (`EipPaletteProvider`) — the light / dark theme palette
- `src/contexts/ThemeContext.tsx` (`ThemeMode`, `useTheme`) — the theme the palette follows
- `src/components/sheet/SheetCloseX.tsx` — the shared ✕ (every sheet but the eip), also worn by the challenge
  sheet (`src/features/studyChallenge/ChallengeSheet.tsx`, docs/STUDY_CHALLENGE.md § 3.2)
- `src/components/PageHeader.tsx` — `rightContent`, which is how the panel header carries
  the close cluster
- `src/features/flashcards/FlashcardsLearnPage/InfoCardSection.tsx` — eip wiring,
  `bodyKey` (re-binds the coupling when the active tab's scroller changes), the entry
  pager slide (`entryTabId` / `entryTabIndex`)
- `src/features/flashcards/FlashcardsLearnPage/InfoCardPanelBody.tsx` — body handle,
  per-pane scrollers (each with an `OverlayScrollbar` thumb), deferred off-screen panes
  (`panesWarm`, `OFFSCREEN_PANES_WARM_MS`), horizontal tab-swipe axis lock, end-of-strip rubber-band, the
  entry-jump layout effect (`entryJumpRef`)
- `src/components/OverlayScrollbar.tsx` — the pane scrollbar thumb (§ Pane scrollbar)
- `src/features/flashcards/FlashcardsLearnPage/styled.ts` — `EipEntryTab` + the
  `eipPillIn` entrance keyframes
- `src/features/flashcards/FlashcardsLearnPage/EipTabStrip.tsx` — the trail breadcrumb
  (always shown; rendered inside EipUpperPanel's trail row)
- `src/components/sheet/useTabSwipeTrack.ts` — the shared tab-swipe gesture and its
  `TAB_SWIPE_*` constants (axis lock, commit ratio, edge rubber-band); the transition is
  `TAB_SWIPE_TRANSITION` in `src/components/sheet/sheetStyled.ts`
- `src/components/CPCDRow.tsx` — `tapToCopy` (the header copy gesture) and
  `src/components/CpcdPopup.tsx` — the shared caption card it confirms with
- `src/utils/copyToClipboard.ts` — clipboard write with the non-secure-context fallback
- `src/features/flashcards/compare/` — Compare, the eip's second face (`CompareBand`,
  `CompareShelfBody`, `useEipCompare`, `useCompareSwap`)
- `src/features/flashcards/FlashcardsLearnPage/eipBandLayout.ts`, `EipBandCaret.tsx`,
  `EipBandTitle.tsx` — the band geometry and the parts both faces share
- `src/pages/AccountSheet.tsx`, `src/features/discover/SkippedCardsSheet.tsx`,
  `src/features/flashcards/writingNotebook/NotebookWordPickerSheet.tsx` — the other
  MODAL hosts. Persistent mode has no callers
- `src/features/flashcards/FlashcardsLearnPage/useEipTabs.ts` — tab state + drill-in
  lookups (`openForRoot`, `openForEntryKey`, `clear`); takes an optional `language` that
  scopes those lookups
- `src/api/dictionary.ts` — `lookupVocabEntry(entryKey, language?)`, the single
  det-lookup-and-adapt every eip host goes through
- `src/features/flashcards/FlashcardsLearnPage/EipSheet.tsx` — the shared non-flp mount
  (`InfoCardSection` + `EipTabStrip` + `useEipOverflowNotice`), used by
  `src/features/discover/AddCardsPage.tsx` (`handleOpenCardInfo`) and
  `src/features/dictionary/DictionaryPage.tsx` (`handleEntryClick` — the only host that
  passes `showSynonymsRelated`, `showWordTools` and `showLearning`). `depth` (default 0) is
  forwarded to SheetPanel; acp passes 1 while its hidden skipped-cards sheet
  (`SkippedCardsSheet`, docs/SORT_CARDS_REQUIREMENTS.md §5.1a) is open, so an eip opened
  from a card in that sheet stacks above it

## Edge overlay (`edgeOverlaySx`)
SheetPanel takes an optional `edgeOverlaySx`: an overlay absolutely filling the sheet container
above its content (`.sheet-panel__edge-overlay`; the sheet's radius, pointer events off,
z-index 10). It exists because an inset box-shadow on the container itself is hidden under the
content's own fills (the eip's upper panel and shelf), so a host that wants to draw on the
sheet's inside edge draws on the overlay instead. The eip forwards it: `EipSheet` →
`InfoCardSection` → `SheetPanel`. Only user: Imposter's your-move glow
(`src/features/imposter/imposterStyles.ts` → `turnGlowSx`, docs/IMPOSTER_GAME.md § 2f).
Code: `src/components/sheet/SheetPanel.tsx` → `edgeOverlaySx`.
