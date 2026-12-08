# Home Screen

> ↑ Part of [DECK_TOWER.md](./DECK_TOWER.md) (a sub-document: the home screen is a stage of
> the Deck Tower page, not a route of its own).

The screen the app opens on. It stands on td's own sky (time of day, weather, stars, aurora)
and shows the **home platform**: its own floating platform with the learner's Mastered tower
and a MASTERED plate on it (no pawn), and the unlocks that will spawn there as they progress. Over it, the app's title (a placeholder
wordmark for now — § The title). Under the platform, in the footer row: the **Dictionary**
key bottom left, and the words **"Swipe down to enter"** painted on the sky bottom right
(§ The enter hint).

- **Dictionary** opens `/dictionary` with the circle transition. Its back arrow returns to
  td, not to the home screen.
- **Enter** — a swipe anywhere on the home that scrolls down toward the tower (finger up,
  wheel down; `useEnterSwipe`), or a tap on the words — takes the camera **down** to the sky above the top of the learner's deck, then
  scrolls down the tower to the platform, slowing a little at the end.
- **The home stands above the tower.** From td, a fresh pull up past the top of the deck goes
  back up to it (§ Back to home). Momentum stops at the top; only another swipe goes home.

## Status

Built 2026-11-09. Archived 2026-11-11 (replaced by the launch screen, `archive/home-screen`);
**revived 2026-12-07 behind the launch screen** (owner: launch → home → td, shown once per cold
start on `/`, the Dictionary key kept even though Dictionary is a footer tab again, because the
footer is hidden while the home is up). Client only: no route, no migration, no server change. **Unlocks:** none
yet, and there is deliberately **no unlock plumbing** (owner, 2026-11-09: "no plumbing"; wire
it up when the first real unlock arrives — § The platform). The pawn was removed 2026-12-07.

## Layers

| Layer | File | Role |
|---|---|---|
| Page logic | `src/features/deckTower/home/homeLaunch.ts` → `homeDueOnLaunch`, `markHomeTaken` | Whether this td mount opens on the home stage (§ When it shows) |
| Shared utility | `src/utils/savedMasteredCount.ts` → `readSavedCoreMasteredCount`, `saveCoreMasteredCount` | The device's saved core Mastered count the home stands on (§ The saved count); written by `useMasteredCounts` |
| Page logic | `src/features/deckTower/home/useHomeEntrance.ts` → `useHomeEntrance`, `HomePhase`, `HomeShiftDirection`, `ShiftCarry`, `shiftFrameAt`, `descentTimeline` | The phases, both shifts' frames and the descent's speed profile (§ Enter, § Back to home) |
| Shared logic | `src/features/deckTower/useWorldPan.ts` → `carriedOutPlan`, `outDistanceAt`, `OutPlan` | A dash's out phase continuing a gesture: the world swipe's `PanCarry` and the pull home's stretch (§ Back to home → "The release carries on") |
| Page logic | `src/features/deckTower/home/useHomePull.ts` → `useHomePull` | The pull past the deck's top that goes back home: touch and wheel, armed only by a gesture that starts at the top (§ Back to home) |
| Page view | `src/features/deckTower/home/HomeStage.tsx` → `HomeStage` | The layer over td: the title, the scroller and scene (§ Scrolling), the landing pan (§ The landing pan), the footer row, the enter swipe (`useEnterSwipe`) and its own shift offset |
| Page view | `src/features/deckTower/home/HomeScene.tsx` → `HomeScene` | The iso scene: td's own `DeckTowerPlatform` in td's frame, with the main-world Mastered tower (`masteredCount`) and a decorative MASTERED plate, no pawn (§ The platform) |
| Page view | `src/features/deckTower/home/HomeCloudBed.tsx` → `HomeCloudBed`, `CloudBedBounds`, `cloudBedSkirt` | The bed of clouds the platform rests in, carved tight round the slab and drawn in two parts round it, puffs outlined (§ The cloud bed) |
| Shared view | `src/features/deckTower/DeckTowerPlatform.tsx` → `DeckTowerPlatform` (`plate` optional, its `onTap` optional — decorative; `lever` optional; `noGroundShadow`) | The platform itself, shared with td |
| Page logic | `src/features/deckTower/home/useHomePull.ts` → `usePullGesture`, `PullRelease`, `useHomePull`, `useEnterSwipe` | The one release-committed vertical gesture, read both ways: td → home and home → td (§ Back to home, § Enter) |
| Shared logic | `src/hooks/useScrollEdgeBand.ts` → `useScrollEdgeBand` (`top: "band"`, `bottom: "off"`) | The rubber band past the top of the home's scroll (§ Scrolling), td's own |
| Page view | `src/features/deckTower/home/HomeButtons.tsx` → `HomeButtons` | The Dictionary keycap, at the footer row's left end (§ The buttons) |
| Page view | `src/features/deckTower/home/HomeEnterHint.tsx` → `HomeEnterHint` | The "Swipe down to enter" words, in the footer row's bottom-right corner (§ The enter hint) |
| Page view | `src/features/deckTower/home/HomeTitle.tsx` → `HomeTitle` | The placeholder title wordmark (§ The title) |
| Shared style | `src/theme/towerKeycap.ts` → `towerKeyShadow` | The diagonal-wall keycap shadow, shared with the filter keys (`src/components/FilterKeycaps.tsx` — td's cards page) |
| Shared view | `src/features/deckTower/SpeedLines.tsx` → `SpeedLines` `axis="y"` | The world pan's streaks turned vertical, for the shift |
| Host | `src/features/deckTower/DeckTowerPage.tsx` → `home`, `homeUp`, `towerHeld`, `cardsScrollRef`, `pullHome`, `pinnedPull`, `homeShifting`, `homeStageShown`, `altitudeAt`, `homeAltitudeY`, `bankingHeld`, `openDictionaryFromHome`, `homeWorld` | Mounts the stage, hides the chrome, holds td's events, owns the scroller |
| Destination | `src/features/dictionary/DictionaryPage.tsx` → `readHomeBack`, `backToTower` | The back arrow shown only when the page was opened from home (§ Dictionary) |
| Hold | `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider` `held` | The banking run waits for the home screen to go (§ What waits) |

## When it shows

**Only with a saved Mastered count above 0** (owner, 2026-12-07). The home stands on the
learner's Mastered tower, and on the launch it reads the count **saved on the device**, never
the server's (§ The saved count). So the launch decides at td's mount, with nothing to wait for
(`DeckTowerPage` → `launchDue`, `homeLaunchCount`, `homeOnLaunch`):

- **Saved and above 0**: the home shows, its tower at the saved height.
- **Saved as 0, or nothing saved on this device yet** (first launch, a new account or language
  on this device, storage cleared): **no home**, the launch lands straight on td (owner:
  "just don't show the home page until we have it"). The next launch has a saved count.
- The cover does **not** wait for the Mastered count any more; it holds only for td's own
  `launchReady` (LAUNCH_SCREEN.md).

**The pull home** is off only while the home's count (`homeTowerCount`, below) is **known to be
0** (`DeckTowerPage` → `homeReachable`, gating `useHomePull` `enabled`). An unknown count (a
failed read, which `useMasteredCounts` does not retry) keeps the pull, the home then standing
empty: reading a failure as none locked the home away until a reload (seen 2026-12-07, a dev
backend restarting mid-load). The `homeSkip` → `useHomeEntrance` `skip` path remains for a
home whose count turns out to be 0 while it is up; on the launch's home it cannot fire, since
the saved count (> 0) holds until the learner leaves.

### The saved count

`src/utils/savedMasteredCount.ts` → `readSavedCoreMasteredCount`, `saveCoreMasteredCount`;
written by `src/hooks/useMasteredCounts.ts`; read by `DeckTowerPage` (`homeLaunchCount`,
`homeTowerCount`). Owner, 2026-12-07: the count does not have to be exact.

- **Stored** in `localStorage` under `deckTower.savedMasteredCount.<userId>.<language>`: the
  **core** (main-world) Mastered count only.
- **Refreshed by every successful server read** of `useMasteredCounts` (td's own, the cards
  page's, a retry), so it is at most one session behind.
- **The home's tower** (`homeTowerCount`) is the **saved** count until the learner first leaves
  the launch's home (`homeLeftOnce`), even after the server's answer is in, so the tower never
  jumps under the learner. From then on (td's own Mastered tower, every return home) it is the
  live count, falling back to the saved one while the live one is unknown.

**Behind the launch screen.** The launch screen ([LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md)) is the
app shell's boot cover on every cold start; td mounts under it already on the home stage, and
the cover's circle opens onto the home rather than the tower. While the cover is up the stage
is inert (`HomeStage` `busy` includes `launchUp`), so a swipe under the closing circle cannot
start Enter. A signed-out launch on `/` goes to `/login` under the cover; the first td mount
after the sign-in still finds the home due, so the learner lands on it.

The app **opens** on it once per launch (one JS session: a cold start or a reload), and only
when the launch itself landed on `/`. A launch that deep-links elsewhere (`/dictionary`, a cdp) never shows
it, not even when the learner later taps the Deck tab: that tap is navigation, not an app
open. Every later td mount (back from Dictionary, a Deck-tab tap) opens straight on the tower.
From td, the learner can always go back up to it with the pull (§ Back to home).

- "Landed on `/`" reads the document's own load URL (`performance` navigation entry,
  `LAUNCHED_ON_TD`), which no SPA route change rewrites.
- `homeDueOnLaunch` is a pure read, used as a `useState` initializer (which StrictMode may
  call twice). The page marks it spent with `markHomeTaken` from an effect.

## The landing pan

`HomeStage` → `landing`, `landingGo`, `landingState`; `useHomeEntrance.ts` → `landingTimeline`;
host: `DeckTowerPage.tsx` (`landing={!homeLeftOnce.current}`, `landingGo={!launchCovering}`).

The launch's circle opens with the **top of the Mastered deck a third up from the screen's
bottom**, sky above it, and the camera pans **down** the tower to the platform's resting line
(owner, 2026-12-07; until then it opened on a full screen of empty sky).

- **Only over a tall tower** (owner, 2026-12-07): the pan plays only when the main-world
  Mastered count is over `LANDING_MIN_CARDS` (150), the owner's rough estimate of where the
  tower's top starts to leave a generic phone's screen at rest. At or under it (or with no
  count) the stage waits at rest under the cover and lands the moment the circle opens:
  no hold, no pan; the title and footer row fade in as usual. Read live (`panWanted`), since
  the count can arrive after the stage mounts.
- **The first frame.** While landing, the stage's scroller holds one extra screen of sky
  (`home-stage__landing-sky`) above the scene, so there is room for the first frame over a
  short tower. The scroller starts at `landingStartTop`: the scrollTop that puts the deck's top
  (`HomeScene` → `homeSceneHeadroom` below the scene's top edge; the bare slab's top with no
  cards) `LANDING_DECK_TOP_SHARE` (2/3) down the stage. It is re-placed on every resize until
  the pan starts (the tower may still grow in under the launch cover), and clamped to the
  scroller's range.
- **The pan** starts once the circle starts to open (`landingGo`). It scrolls the stage
  scroller from the first frame down to its bottom on its own speed profile (`landingTimeline`; owner, 2026-12-07:
  start at no velocity, accelerate to a top speed, slow back down at the platform). It first
  holds still for `LANDING_HOLD_MS` (750 ms; owner: "delay the acceleration a little bit"),
  then runs a trapezoid of speed: constant acceleration from rest over the first `LANDING_ACCEL_SHARE` (30%) of the
  distance, a cruise at `LANDING_SPEED` (1.5 px/ms, faster when needed to fit
  `LANDING_MAX_MS`, ~2.4 s, hold not included), then constant deceleration to rest over the last
  `LANDING_SETTLE_SHARE` (35%). Enter's descent keeps its own short ease-in (`descentTimeline`);
  both are built on `easedTimeline`.
- **On the compositor** (owner, 2026-12-07: the earlier `scrollTop`-per-`requestAnimationFrame`
  pan was laggy). The scroller is set to the first frame and stays there; the scene box
  (`home-stage__scene-box`) is slid up by a **Web Animation on its `transform`**, the profile
  sampled into keyframes every `LANDING_KEYFRAME_MS` (16) with linear easing between, so the
  browser plays it off the main thread and td, the launch circle and React cannot stall it. The
  box carries `will-change: transform` from mount until landing, so its layer is rasterised
  during the hold rather than mid-pan. On finish the scroller jumps to its bottom and the
  animation is cancelled in the same task (the same picture, one frame). The target is fixed
  when the pan starts: the launch cover already waited for the Mastered count.
- **On landing** the extra sky is removed with the view kept on the platform line, and the
  scroller is pinned to its bottom (§ Scrolling).
- **The title and footer row** stay hidden through the pan and fade in on landing (320 ms).
- **No input during the pan**: the stage takes no gesture, the scroller does not scroll, and
  Enter is dead.
- **First time only.** It plays only the first time the stage is up. A return home (§ Back to
  home) arrives at rest. It is skipped under reduced motion.
- **Not yet:** the sky's altitude does not follow the pan. It is td's daytime sky throughout,
  with no space band at the top.

## It is a stage of td, not a route

`HomeStage` is an absolutely-positioned layer over td's scroller and header (`z-index: 4`),
with a transparent background, so td's `SpaceBackdrop` is its sky. The sky never remounts,
which is what lets Enter read as one camera move across it. While the stage is up:

- **The tower is laid out but hidden** (`visibility: hidden` on the scroller), so it can be
  measured for the shift. The scroller is locked (`overflow: hidden`, `pointer-events: none`).
- **No header, no footer.** The header layer sits at opacity 0 and fades in as the descent
  starts. The footer is hidden by `useHideFooter` (shared with a study) and slides back in as
  the descent starts.
- **No world swipe** (`panBlocked`), so the world arrows and the cards cue are hidden too, and
  the pager cannot move to the cards page (`useTowerPager` `enabled`; DECK_TOWER.md § Scrolling: two pages).
- **The platform stands in the main world's colours** (`homeWorld` = `litWorld(core, light)`)
  even when td opens on another world (a reload with `towerWorld` route state). The sky behind
  it is the world on screen's (`pan.palette`).

### What waits

td's own events would play unseen behind the stage, so they **wait for `towerHeld`
(`launchUp || homeUp`: the launch cover, then the home) to clear** and then play where the
learner can see them:

| Event | Hold |
|---|---|
| The opening grow (main's tower opening at its last height, then growing to today's count — DECK_TOWER.md § Opening at the last height) | The `resolveRecount` effect returns early while `towerHeld` and re-runs on its change |
| Cooldown releases (sky drops) | `releaseCooldowns` skips the shown tower while `towerHeld` (it is in the effect's deps) |
| The daily banking run (header flame → avatar embers) | `DailyBankingProvider held={bankingHeld}` (`launchUp ||` the home hold): held only until the learner first leaves the launch's home (`homeLeftOnce`). The run is stamped seen as it starts, so starting it unseen would lose it for the day, and a later return home must not cancel a run already playing |

## The platform

**It is td's platform**, not a lookalike: `HomeScene` renders `DeckTowerPlatform` itself with
td's layout (`towerPlatforms.ts` → `TOWER_LAYOUT`, the 11 × 11 slab), td's projector and
td's frame, so every style, size and behaviour is td's own.

- **Same spot.** `HomeStage` places the svg the way td's scroller places its scene at rest on
  the platform line: full width, bottom edge on the footer slab's top (`SLAB_FOOTER_TOTAL_HEIGHT`
  up from the screen's bottom). Its viewBox takes td's left edge, width and bottom edge
  (`DeckTowerPage` passes td's `scene` as `frame`; those three are the same for every tower
  size); only its top is its own (`HEADROOM_Z` over the higher of the slab and the Mastered
  tower's top). So Enter lands td's platform exactly where the home's stood.
- **The Mastered tower** (owner, 2026-12-07). The deck on the home platform is the learner's
  **main-world Mastered** deck: `HomeScene` `masteredCount`, fed by `DeckTowerPage` →
  `homeTowerCount` (the device's saved count until the launch's home is left, then the main
  tower's live Mastered figure — § The saved count). Drawn
  with td's own stack (`TOWER_DECKS.mastered` label and band), every card, at full height,
  standing still (`progress: 1`, no resize or sky drop). **Decorative**: no `onTap`, so no
  pointer cursor and nothing happens on a tap. With no count known (a return home with no saved
  count and a failed read), or at 0 cards, the spot stands empty. A tall deck runs far above the screen: the stage scrolls (§ Scrolling).
- **The plate** (owner, 2026-12-07): td's deck plate on the floor, reading **MASTERED**
  (`TOWER_DECKS.mastered` label, band and wall steps — `HomeScene` → `HOME_PLATE`). Decorative:
  no `onTap`, so `DeckTowerPlatform` draws it as an image (`role="img"`), not a button: not
  focusable, never presses.
- **No pawn** (owner, 2026-12-07): `HOME_PAWNS` is empty.
- **What it leaves off**: no "0 cards" imprint and no focus lever, no corner fixture, no
  lightning, no cloud shadows.

## The cloud bed

`HomeCloudBed`; `HomeScene` `bed`; `HomeStage` → `viewport`, `bed`; `DeckTowerPlatform`
`noGroundShadow`. Owner, 2026-12-07: the bottom half of the background is a bed of clouds that
the platform rests in.

- **Look.** The sky's own toy clouds (IsoCloud's pill prisms in the palette's `cloud` material,
  washed for the hour), packed on one level (`BED_Z`, a little under the floor) with lumpy tops
  (`PUFF_RISE`). Every puff strokes its silhouette in `palette.cloudOutline` (IsoSolid
  `outline`, 1px) so packed puffs read one by one (owner, 2026-12-07: they were "all blending
  together"). ⚠️ `cloudOutline` is `shadeHex(white, 0.1)` (0.3 at 1.5px, then 0.22, then 0.15, were too strong), not a token — an opaque stand-in for
  a stronger `--line2` (an rgba the wash cannot take), and the iso framework's only outline.
  Under the puffs
  a flat fill in the clouds' shaded wall tone, so gaps read as shade, never sky.
- **Extent.** From the screen's middle **at rest** (scrolled to the platform) down to the
  screen's bottom (`CloudBedBounds` `bottomY`, where the fill ends), edge to edge. `HomeStage`
  measures the stage's height (the stage, not the scroller, which reaches past the screen), the
  scene's width and the footer gap (the scene box's bottom margin, which carries the safe area)
  and converts them to the svg's units. Part of the scene, so it scrolls and shifts with the
  platform: the landing pan brings it up from below, climbing a tall tower leaves it behind.
- **The near edge ends naturally, off screen** (owner, 2026-12-07: the bed was "cut off
  abruptly by the original screen edge" as Enter's shift slid the stage up). Past `bottomY` the
  bed runs on `EDGE_ROWS` (1) more row of puffs with no fill under them, the outer half-row
  thinned at random (`EDGE_DROP`, 0.3), so it ends in the puffs' own ragged walls and then
  sky. The scroller clips to its box, so `HomeStage` extends it `skirtPx` below the screen
  (`cloudBedSkirt`: the edge rows plus the largest puff's reach and wall, in svg units, turned
  to px) with a `home-stage__bed-skirt` spacer of that height under the scene box, which keeps
  the platform on its line when pinned to the bottom. ScreenRoot's `overflow: hidden` hides the
  skirt at rest. **The shift travels the screen plus the skirt** (`HomeStage`'s `transform`:
  `shiftY × (100% + skirtPx)`), so Enter's `out` scrolls the pile's hidden end up into view and
  on off the top, and a stage parked at −1 hides the skirt too (a plain −100% left it hanging
  at the screen's top through the cruise and `in`). The return's `in` brings it down from above
  the same way.
- **The grid is screen-aligned** (u = x − y, v = x + y), so the far edge is level across the
  screen. Each cell's jitter is a hash of its indices, so a resize keeps the puffs in place.
- **Carved tight round the slab** (owner, 2026-12-07: "a space carved out for the bed, it just
  needed to be tighter"). No puff reaches into the slab's footprint grown by `RING_GAP` (0.05).
  A ring of puffs (`ringPuffs`) lines each of the slab's four edges, each placed so its inner
  side sits `RING_GAP` off the wall; lattice puffs whose centre falls within `RING_KEEP_OUT` of
  the footprint give way to it.
- **Depth.** Puffs past the platform's high-x or high-y face are drawn after the platform
  (`part="front"`, covering its lower walls, so it sits sunk in the bed), the rest before it
  (`part="back"`). Drawing the whole bed under the slab was tried and read as the platform
  floating over the clouds.
- **Quiet zone behind the enter hint** (owner, 2026-12-07: make the words more readable).
  `CloudBedBounds` `quiet` (`CloudBedQuietZone`): an ellipse round the hint's words + chevron,
  measured by `HomeStage` off `HomeEnterHint`'s `floatRef` (the words' box relative to the scene
  box and stage, in the same pass as the bed's bounds) and converted to svg units. Its core is
  the words' box × √2 (the smallest ellipse holding the box's corners) and its rim
  `QUIET_FADE_PX` (28) further out. Graded **puff by puff** (`quietOpacity`): an outline
  whose puff's screen centre is inside the core strokes at `QUIET_REMAIN` (25%) opacity, one
  at or past the rim at full, smoothstepped between (IsoSolid `outline.opacity`, a plain
  `stroke-opacity`). ⚠️ Not an svg `<mask>`: a pixel-smooth mask version (2026-12-07) is the suspected cause of the
  landing pan lagging in desktop Chrome, since every masked stroke can cost an off-screen pass per
  paint. The zone is in scene units, so it sits under the words at rest (when Enter is armed); climbing the tower
  carries it down with the bed.
- **No ground shadow** (`noGroundShadow`): there is no sky plane under the bed to catch it.

## Scrolling

`HomeStage` → `home-stage__scroller`, since 2026-12-07 (owner: "allow the home screen to
scroll" rather than cap or shrink a tall Mastered tower). Laid out as td's scroller is: a flex
column whose scene box is pushed to the bottom (`marginTop: auto`) and stands on the footer
slab's line (`mb: SLAB_FOOTER_TOTAL_HEIGHT`), so a short tower leaves sky above it and a tall
one overflows upward.

- **It rests at the bottom** (the platform in place). `pinnedToBottom` holds it there while it
  rests: a `ResizeObserver` on the scene box re-pins when the tower's height changes (the count
  arriving after the launch cover opens). Scrolling up unpins; coming back down re-pins.
- **What scrolls:** the scene **and the footer row** (the Dictionary key and the enter hint;
  owner, 2026-12-07). The row hangs off the scene box's bottom (`home-stage__keys`, `top: 100%`,
  inside the box's `SLAB_FOOTER_TOTAL_HEIGHT` footer margin), so at rest it stands in the
  footer slab's footprint and climbing the tower carries it down off the bottom of the screen.
  **What stays:** the title, drawn over the scroller, so a tall tower passes behind it.
- **The top gives** (owner, 2026-12-07): a scroll on past the top stretches the scroller down
  on the app's **drawn rubber band**, td's own (`HomeStage` → `useScrollEdgeBand(…, { top:
  "band", bottom: "off" })`; the band itself — inputs, curve, momentum — is [DECK_TOWER.md §
  "Scrolling: two pages"](./DECK_TOWER.md#scrolling-two-pages)). Touch, wheel and trackpad alike,
  also when a short tower does not overflow. Only a pull past the top drives it: a fling that
  coasts into the top just stops (no bounce); the scroller sets `overscroll-behavior: none`, so no browser bounce
  stacks on it. The title stays put; the footer row rides the band with the scene. **The bottom does not give** (it is Enter's
  pull; with the native bounce off, iOS no longer bounces there either). History, same day:
  a first drawn band summed every wheel event, momentum included, and pulled far too far; the
  browser's native band was then tried and was undetectable on the owner's desktop trackpad.
- **Enter is armed only at the bottom** (`useEnterSwipe` `canArm`): the mirror of the pull
  home, which is armed only at td's top. A notched mouse wheel arms on reaching the bottom
  mid-stream (`notchesMidStream`), as the pull home does at the top.
- Locked (`overflow: hidden`) while the stage is `busy` (under the launch cover, mid-shift).
- The sky does **not** follow this scroll (SpaceBackdrop's `altitudeY` reads td's scroller
  only), so climbing a very tall home tower never reaches td's space band. Open question.
- Lit for the hour: the main world through `litWorld`, and the scene takes `light.wash`.
- Weather: the sky's particles are SpaceBackdrop's. The platform also takes td's platform rain
  (not under an aurora) and td's fog field (`fogClouds`, planned against td's identical frame).
- **Unlocks (future).** Not built. When the first one lands, it needs a slot in
  `DeckTowerPlatform`'s obstacle layers (its `layers` / `roam.obstacles` pairing). The one existing minutes→unlocks curve,
  the Night Market's `unlocksForMinutes`, was removed with that feature on 2026-11-09 (archived —
  [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)). This is an open decision, not a plan.

## The title

`HomeTitle`, centred `TITLE_TOP_PX` (56 px) under the top safe area (`HomeStage`), in the sky
the hidden header leaves. ⚠️ **Placeholder** until a real title asset exists: the app's name
("Cow", as `index.html` and `usePageTitle`'s `APP_NAME` spell it) in the face td paints on its
sky (`FONTS.cjk`, bold, 64 px — "Tap to Start"'s), `COLORS.white` under the hour's wash, with a hard 4 px (1, 1) cast
shadow in `--home-ground-shadow` (`shadowTone(sky)`, set by `HomeStage`). The asset replaces the component's body;
`HomeStage` places the box.

## The enter hint

**"Swipe down to enter"** over one down chevron centred under the words (`HomeEnterHint`), in
the **bottom-right corner**: the rest of the footer row, right of the Dictionary key
(`HomeButtons`, `flex: 1`, centred). Owner, 2026-12-07: back where it first stood
(2026-11-09); from 2026-11-10 it stood mid-screen on td's "Tap to Start" line, which a tall
Mastered tower would cover. It scrolls with the scene, so climbing the tower takes it off
the bottom of the screen (§ Scrolling). Its quiet-zone box is measured against the scene box
(the stage's bottom at rest = the box's bottom + its footer margin), so the reading does not
depend on the scroll position.

- **Quiet zone.** The cloud bed's puff outlines fade behind the words (§ The cloud bed →
  "Quiet zone"), so they sit on a calm patch of cloud.
- **Look.** A cue in td's world-label family (`WorldIndicator`): `FONTS.cjk` bold, but in
  **ink**, washed `COLORS.onSurface` (`HomeStage` → `hintInk`), because it stands on the white
  cloud bed (owner, 2026-12-07; it was white on the sky before). The MUI chevron turned down (`ExpandMore`) and the shared sky-cue
  float (`skyCueFloat` → `FLOAT_MS`, `floatPhaseDelay`), drifting down 4 px (the way the swipe
  goes). One step up from the world labels: **`SIZE.title` (22 px)**, chevron 44 px (owner,
  2026-11-11; kept on the move back to the corner). Words + chevron are a little taller than
  the row's 60 px key and overflow it evenly, centred on the key's middle line.
- It is a `<button>`, so a tap or the keyboard also enters, but the swipe is the way in it
  advertises (§ Enter).

## The buttons

One row (`HomeButtons`) in the hidden footer slab's footprint: the Dictionary keycap at the
row's **left end** (bottom-left corner), a third of the row wide (`KEY_WIDTH`; glyph over
label, like the footer's tabs), then a `CAST_PX + 6` gap clearing its cast shadow, then the
enter hint in the rest of the row (§ The enter hint).

The keycap is 60 px tall, 15 px radius, in the hidden footer
slab's footprint (`HomeStage`: its 16 px side insets, standing on `SLAB_FOOTER_BOTTOM`, its
top on the slab's top line), cut exactly like td's cards-page filter keys: a diagonal 5 px wall, a hard cast
shadow on the sky, the hairline rounded edge (`towerKeyShadow`) and the app's raised-key press
(`keycapPressSx`, down the (1, 1) diagonal). Like the filter keys it carries **no outline**: on
the sky a keycap's edge is its wall and cast shadow (the tower style's exception to CLAUDE.md's
outline rule). The cast shadow is **translucent ink** (`HomeButtons` → `KEY_CAST_SHADOW`,
owner 2026-12-07), not the sky's opaque `--home-ground-shadow` the filter keys use: the key
stands over the cloud bed as well as the sky, and a sky-toned shadow on white cloud read as a
blue smear. ⚠️ It borrows `COLORS.border` (`--line2`, ink at 16%): the framework has no
translucent shadow token.

| Key | Face / wall | Glyph |
|---|---|---|
| Dictionary (left) | `COLORS.cardFace` / `COLORS.cardWall`, the card stock of the slab footer | `translate` (the Dictionary tab's) |

The key and the words go dead once the shift starts.

## Dictionary

The key pushes `/dictionary` with the **circle transition** grown from the key's centre
(`useSlideNavigate` `circleFrom`), with route state `{ homeBack: true, circleFrom }`.

- Only with that state does `DictionaryPage` wear a back arrow (`showBack`, node-style left
  arrow). Opened from the footer it stays a bare tab root.
- The arrow (`backToTower`) runs `usePageSlide`'s **circle exit** onto the same point (the
  page is wrapped in `dictionary-page__surface` so the exit has a surface to clone), then pops
  to td's own history entry (`navigate(-1)`), so the arrow and the browser's Back agree. If the
  Dictionary is the tab's first entry (a reload), it replaces itself with `/`.
- Either way td remounts **without** the home screen, which is spent for the launch.

## Enter

`useHomeEntrance`. Phases: `home` → `shift` → `descend` → `done`.

**The trigger** is `useEnterSwipe` on the home stage's root, armed only with the stage
scrolled to its bottom (§ Scrolling): the same gesture as the pull home
(`usePullGesture`, the same thresholds) read the other way — a one-finger drag UP that commits
on release past `PULL_PX` (or a `FLICK_MIN_PX` flick at `FLICK_SPEED`), or a wheel stream
scrolling DOWN `WHEEL_PULL_PX`. "Swipe down" means scroll down toward the tower, which is
below. A tap on the words does the same.

1. **The shift** is the world pan's dash turned vertical, on the same beats (`DASH_MOTION`).
   The camera goes DOWN (the home is above the tower):
   - `out` (260 ms): the home stage slides up off the top of the screen (ease-in) as vertical
     speed lines gather (`SpeedLines axis="y" direction={-1}`, streaks rising: the camera
     sinks).
   - `cruise` (260 ms): empty sky races past. Its first frame calls `onCruise("enter")`: with
     nothing on screen, the page jumps the scroller to the **top of the tower** (scrollTop 0,
     the tower top + `TOP_HEADROOM` of sky) and measures the sky's altitude where it left (the
     platform line) and at the top (`altitudeAt`). Through the cruise the sky blends between
     them (`homeAltitudeY` → `SpaceBackdrop` `altitudeY`, smoothstep), so a tall tower's top
     arrives in space without a jump.
   - `in` (300 ms): the sky over the tower's top rises in from below (the scroller's
     `translateY`, ease-out) as the streaks die away.
2. **The descent** scrolls from the top down to the platform line (`platformScrollTop`):
   a power-2 **ease-in** over the first 140 px (so it leaves the shift's rest with no lurch),
   a cruise at ≥ 1.5 px/ms (faster for a very tall tower, keeping the move near 2.2 s), and a
   gentle power-2 **settle** over the last 300 px: it "slows down a little at the end"
   (`descentTimeline`; the pieces meet at the same speed). The target is read every frame, so
   a refit mid-descent is absorbed. Each frame is marked as the page's own scroll
   (`placedScrollTop`), so `climb` ignores it.
3. **Landed**: td is fully in charge. The held events play (§ What waits). On first open
   that usually means main's opening grow, cards dropping from the sky onto the tower.

A short tower that fits the screen has nothing to scroll: the descent is instant, and the
shift lands straight on the platform. Under `prefers-reduced-motion` Enter goes straight to
`done`.

While the move runs, a refit of td's scene (its counts arriving) keeps the scroller at the
top through the shift (`homeAtTop`) and leaves it to the descent after that
(`DeckTowerPage`'s refit layout effect checks `homePhaseRef`).

## Back to home

From td, **a fresh pull up past the top of the deck** goes back up to the home
(`useHomePull` → `useHomeEntrance` `returnHome`), as long as there is a home to go to (at least
one main-world Mastered card — § When it shows). Owner rule (2026-11-09): **momentum stops at
the top of the deck, and another swipe triggers it.** A fling up the tower that coasts into the
top stops there (the scroll's own edge; a coast into it does not bounce) however fast it was. So a pull
counts only when the gesture **started** with the scroller already at the top
(`scrollTop` ≤ `TOP_EPS_PX`, 2 px):

| Input | Armed by | Commits |
|---|---|---|
| Touch | a one-finger touch that starts at the top | on **release**, if the finger travelled down `PULL_PX` (80 px), or `FLICK_MIN_PX` (28 px) at `FLICK_SPEED` (0.6 px/ms), and the scroller is still at the top. A shorter pull springs back on td's rubber band. A second finger disarms it |
| Wheel / trackpad | a wheel **gesture** that starts at the top. Gestures are read by the shared `src/utils/wheelInput.ts` → `createWheelGestureReader`, the same reading as td's page boundaries (docs/DECK_TOWER.md § "Scrolling: two pages"): a new one starts on a quiet 240 ms gap, a change of direction, or a speed that rises again after slowing (a finger back on the trackpad while momentum still streams) | at once, after `WHEEL_PULL_PX` (120 px) of upward travel. Any downward delta disarms it. A trackpad's momentum tail is not a new gesture, so a fling that coasts into the top stops there; the next swipe does it, even one made before the momentum dies away. Tested: `src/__tests__/wheelGesture.test.ts` |
| Notched mouse wheel (`isNotchedWheel`: Firefox line mode, or a legacy `wheelDeltaY` that is a multiple of 120 and not a trackpad's `-3 × deltaY`) | the first notch that finds the scroller at the top, **even mid-stream** (a mouse wheel has no momentum) | after `WHEEL_NOTCH_PULL` (3) notches counted from that one: the learner just keeps spinning past the top (owner, 2026-12-07). Trackpads keep the fresh-gesture rule above. Tested: `src/__tests__/homePullWheel.test.ts` |

Not while anything else moves the camera (`enabled: !panBlocked && !cardViewUp`: a pan, a deck swap, a
resize, a study, the launch cover or the home move itself, or td's card view being open). Deep in the cards page the scroller is never at the
top, so nothing there can trigger it.

**The return shift** is Enter's shift mirrored (`shiftFrameAt(ms, "return")`), and the camera
goes UP:
- `out`: the tower slides down off the bottom as the streaks fall (`direction={1}`). The header
  fades out and the footer slides away as it starts.
- `cruise`: `onCruise("return")` measures the sky and parks the scroller back on the platform
  line, the home phase's own state (the tower hidden there, `visibility: hidden`). The sky
  blends from the tower top's altitude down to the home's.
- `in`: the home stage comes down in from above.

**The release carries on** (`DeckTowerPage` → `pullHome`; the world swipe's `PanCarry` idea).
The pull stretches td's drawn rubber band (`useScrollEdgeBand`, DECK_TOWER.md § "The rubber
band"): at release the tower stands stretched down by it, about to spring back. In the
release's own event, `pullHome` ends the band (`edgeBand.current.takeOver()`, which returns the
stretch on screen), locks the scroll at 0 and holds the content down by the stretch with an
inline `translateY` (`pinnedPull`). It then hands the stretch and its speed to the shift as a
`ShiftCarry`, both in stage heights. The speed is the finger's release speed (`PullRelease`)
scaled by the band's give (stretch ÷ finger travel); a wheel's pull carries its stretch and no
speed. The out phase starts from there (`carriedOutPlan`: shortened to the distance left, never
slowing), and a layout effect drops the inline styles once the shift's first frame has
committed at the same offset, so the band flows into the slide. A native bounce (a negative
`scrollTop`) is still read as a fallback, should a browser ignore `overscroll-behavior: none`.

**First frame.** Both shifts commit their first frame together with their phase
(`playShift`), and their clock starts on the first animation frame after that commit, so a
heavy commit (the home stage mounting, the tower revealed) pauses the slide rather than
skipping it ahead.

Then the phase is `home` again, exactly as at launch. Enter works the same way the second
time. Under reduced motion the return cuts straight to the home.

Tests: `src/__tests__/homeEntranceTimeline.test.ts` (descent endpoints, continuity, the
settle, the duration cap, both shifts' frames).
