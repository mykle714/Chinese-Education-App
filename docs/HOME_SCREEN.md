# Home Screen

> ↑ Part of [DECK_TOWER.md](./DECK_TOWER.md) (a sub-document: the home screen is a stage of
> the Deck Tower page, not a route of its own).

The screen the app opens on. It stands in **space** (td's space colour and stars, no weather)
over a spinning **globe** (§ The globe) and shows the **home platform**: its own floating platform with the learner's Mastered tower
on it (no deck plate, no pawn), and the unlocks that will spawn there as they progress. Over it, the app's title (a placeholder
wordmark for now — § The title). Under the platform, in the footer row: the **Dictionary**
key bottom left, and the words **"Swipe down to enter"** painted over the globe bottom right
(§ The enter hint).

- **Dictionary** opens `/dictionary` with the circle transition. Its back arrow returns to
  td, not to the home screen.
- **Enter** — a swipe anywhere on the home that scrolls down toward the tower (finger up,
  wheel down; `useEnterSwipe`), or a tap on the words — takes the camera **down** to the sky above the top of the learner's deck, then
  scrolls down the tower to the platform, slowing a little at the end.
- **The home stands above the tower.** From td, a fresh pull up past the top of the deck goes
  back up to it (§ Back to home). Momentum stops at the top; only another swipe goes home.
- **Swiping the platform away** — a left or right swipe throws the platform and its tower off
  round the globe's curve; it stays gone until home comes up again (§ Swiping the platform away).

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
| Page logic | `src/features/deckTower/home/homeLaunch.ts` → `homeDueOnLaunch`, `homeShowsFor`, `markHomeTaken`, `markHomeShown` | Whether this td mount opens on the home stage (§ When it shows) |
| Shared utility | `src/utils/homeShownAt.ts` → `HOME_COOLDOWN_MS`, `homeCoolingDown`, `saveHomeShownAt` | When a launch last showed the home, on this device (§ The launch cooldown) |
| Shared utility | `src/utils/savedMasteredCount.ts` → `readSavedHomeMasteredCount`, `saveHomeMasteredCount` | The device's saved all-languages core Mastered count the home stands on (§ The saved count); written by `useHomeMasteredCount` |
| Page logic | `src/features/deckTower/home/useHomeMasteredCount.ts` → `useHomeMasteredCount` | The live all-languages core Mastered count (§ The Mastered tower), over `src/api/masteredCounts.ts` → `fetchCoreMasteredAllLanguages` |
| Server (Controller → Service → DAL) | `GET /api/onDeck/masteredCounts/allLanguages` → `OnDeckVocabController.getCoreMasteredAllLanguages` → `OnDeckVocabService.getCoreMasteredAllLanguages` → `OnDeckVocabDAL.countCoreMasteredAllLanguages` | `{ core }`: core-bar Mastered cards summed over every vet table in `LANGUAGES` (§ The Mastered tower) |
| Page logic | `src/features/deckTower/home/useHomeEntrance.ts` → `useHomeEntrance`, `HomePhase`, `HomeShiftDirection`, `ShiftCarry`, `shiftFrameAt`, `descentTimeline` | The phases, both shifts' frames and the descent's speed profile (§ Enter, § Back to home) |
| Shared logic | `src/features/deckTower/useWorldPan.ts` → `carriedOutPlan`, `outDistanceAt`, `OutPlan` | A dash's out phase continuing a gesture: the world swipe's `PanCarry` and the pull home's stretch (§ Back to home → "The release carries on") |
| Page logic | `src/features/deckTower/home/useHomePull.ts` → `useHomePull` | The pull past the deck's top that goes back home: touch and wheel, armed only by a gesture that starts at the top (§ Back to home) |
| Shared logic | `src/features/deckTower/swipeFeel.ts` → `WORLD_SWIPE_FRACTION`, `WORLD_SWIPE_MIN_PX`, `DRAG_FOLLOW`, `swipeCommitThreshold` | The horizontal swipe's sensitivity, shared with td's world swipe (§ Swiping the platform away) |
| Shared logic | `src/hooks/useSwipeCommit.ts` → `useSwipeCommit` (axis-locked, `paint` mode) | The follow-the-finger left/right gesture under the platform swipe and td's world swipe |
| Page view | `src/features/deckTower/home/HomeStage.tsx` → `HomeStage` | The layer over td: the title, the scroller and scene (§ Scrolling), the landing pan (§ The landing pan), the footer row, the enter swipe (`useEnterSwipe`) and its own shift offset |
| Page view | `src/features/deckTower/home/HomeScene.tsx` → `HomeScene` | The iso scene: td's own `DeckTowerPlatform` in td's frame, with the all-languages core Mastered tower (`masteredCount`) no deck plate, no pawn (§ The platform) |
| Page view | `src/features/deckTower/home/HomeGlobe.tsx` → `HomeGlobe` (lazy) | The spinning globe under the platform: sea, flat land, Antarctica's ice, lakes, rivers, outlines, limb shading, labels, the horizon's glow, the skirt's fade (§ The globe) |
| Page logic | `src/features/deckTower/home/globeGeometry.ts` → `globeCamera`, `globeRotation`, `travelBasis`, `GLOBE_FLOW_SLOPE_DEG`, `d3RotateAngles`, `GLOBE_ORBITS`, `orbitFrame`, `globeLayout`, `GLOBE_ARC_DEG`, `HOME_EARTH_Z`, `boundingCap`, `globeSlide` | The globe's pure maths: td's camera basis, the orbit's rotation, the d3 angles, the layout (§ The globe), the platform's slide over the surface (§ Swiping the platform away) |
| Page logic | `src/features/deckTower/home/globeData.ts` → `loadGlobeData`, `GlobePolygon`, `GlobeLine`, `GlobeSurface`, `GlobeLabel`, `buildLabels`, `isCollapsed` | Natural Earth 50m countries (simplified to 25%) plus the surface asset (lakes, rivers) and the labels, loaded on demand, collapsed rings dropped, and split into polygons/lines with vertex buffers and caps (§ The globe → "The data", "Surface detail", "Labels") |
| Page logic | `src/features/deckTower/home/globeLabels.ts` → `buildLabelSprites`, `drawLabels`, `LABEL_FONTS` | The place names: city pins and country names prerendered as sprites, each shown or hidden once as it comes on screen, by a look-ahead along the spin, so shown labels never overlap (§ The globe → "Labels") |
| Page logic | `src/features/deckTower/home/globeCityBag.ts` → `drawCityBag`, `CITY_BAG_MIN_SEP_DEG` | The per-session random, sparse draw from the city bag (`CITY_BAG_BAG_SEP_DEG` sets the bag-to-bag spacing) (§ The globe → "Labels") |
| Build script | `scripts/build-globe-surface.sh` | Regenerates `src/features/deckTower/home/globe-surface.json` (Natural Earth 50m lakes/rivers) and `globe-labels.json` (Natural Earth 110m countries, 50m places: always-shown cities, the bag, island cities) (§ The globe → "Surface detail", "Labels") |
| Analysis script | `scripts/analyze-globe-city-bag.ts` | Lists the bag cities lost to a nearby always-shown city (never drawn, boxed out, rarely clear) and those on no preset path (§ The globe → "Labels") |
| Build script | `scripts/score-globe-orbits.ts` | Scores candidate orbits by the labels shown in the spin's first 15 s; `GLOBE_ORBITS` is picked from its output (§ The globe → "The spin") |
| Shared view | `src/features/deckTower/DeckTowerPlatform.tsx` → `DeckTowerPlatform` (`plate` and `lever` optional — the home passes neither) | The platform itself, shared with td |
| Page logic | `src/features/deckTower/home/useHomePull.ts` → `usePullGesture`, `PullRelease`, `useHomePull`, `useEnterSwipe` | The one release-committed vertical gesture, read both ways: td → home and home → td (§ Back to home, § Enter) |
| Shared logic | `src/hooks/useScrollEdgeBand.ts` → `useScrollEdgeBand` (`top: "band"`, `bottom: "off"`) | The rubber band past the top of the home's scroll (§ Scrolling), td's own |
| Page view | `src/features/deckTower/home/HomeButtons.tsx` → `HomeButtons` | The Dictionary floating plate, at the footer row's left end (§ The buttons) |
| Page view | `src/features/deckTower/home/HomeEnterHint.tsx` → `HomeEnterHint` | The "Swipe down to enter" words, in the footer row's bottom-right corner (§ The enter hint) |
| Page view | `src/features/deckTower/home/HomeTitle.tsx` → `HomeTitle` | The placeholder title wordmark (§ The title) |
| Shared style | `src/theme/floatingPlate.ts` → `floatingPlateSx`, `plateCastPx` | The Dictionary key's floating-plate skin, shared with td's menu row (`TowerMenuRow`) and the Community keys |
| Shared view | `src/features/deckTower/SpeedLines.tsx` → `SpeedLines` `axis="y"` | The world pan's streaks turned vertical, for the shift |
| Host | `src/features/deckTower/DeckTowerPage.tsx` → `home`, `homeUp`, `towerHeld`, `cardsScrollRef`, `pullHome`, `pinnedPull`, `homeShifting`, `homeStageShown`, `altitudeAt`, `homeAltitudeY`, `bankingHeld`, `openDictionaryFromHome`, `homeWorld` | Mounts the stage, hides the chrome, holds td's events, owns the scroller |
| Destination | `src/features/dictionary/DictionaryPage.tsx` → `readHomeBack`, `backToTower` | The back arrow shown only when the page was opened from home (§ Dictionary) |
| Hold | `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider` `held` | The banking run waits for the home screen to go (§ What waits) |
| Hold | `src/stickers/stickerSceneLock.ts` → `useLockStickerScene` (called by DeckTowerPage with `homeUp`) | The sticker scene never starts on the home (§ What waits) |

## When it shows

**Only with a saved Mastered count above 0** (owner, 2026-12-07). The home stands on the
learner's Mastered tower, and on the launch it reads the count **saved on the device**, never
the server's (§ The saved count). So the launch decides at td's mount, with nothing to wait for
(`DeckTowerPage` → `launchDue`, `homeLaunchCount`, `homeOnLaunch`):

- **Saved and above 0**: the home shows, its tower at the saved height, unless it is cooling
  down (§ The launch cooldown).
- **Saved as 0, or nothing saved on this device yet** (first launch, a new account or language
  on this device, storage cleared): **no home**, the launch lands straight on td (owner:
  "just don't show the home page until we have it"). The next launch has a saved count.
- The cover does **not** wait for the Mastered count, nor (since 2026-12-14) for td's
  `launchReady`: a launch onto the home holds the cover for nothing, and the weather and the
  deck count load behind the home (LAUNCH_SCREEN.md § When it opens, § Behind the home).

**The pull home** is off only while the home's count (`homeTowerCount`, below) is **known to be
0** (`DeckTowerPage` → `homeReachable`, gating `useHomePull` `enabled`). An unknown count (a
failed read, which `useHomeMasteredCount` does not retry) keeps the pull, the home then standing
empty: reading a failure as none locked the home away until a reload (seen 2026-12-07, a dev
backend restarting mid-load). The `homeSkip` → `useHomeEntrance` `skip` path remains for a
home whose count turns out to be 0 while it is up; on the launch's home it cannot fire, since
the saved count (> 0) holds until the learner leaves.

### The launch cooldown

`src/utils/homeShownAt.ts` → `HOME_COOLDOWN_MS`, `homeCoolingDown`, `saveHomeShownAt`; read by
`homeLaunch.ts` → `homeShowsFor`; written by `DeckTowerPage` → `markHomeShown`. Owner,
2026-12-19: the home came up too often, because a phone drops a backgrounded web app from memory
and the next open is then a cold start.

- A launch that opened on the home starts a **6-hour** cooldown. A cold start inside it lands
  straight on the tower, under the time-of-day cover (LAUNCH_SCREEN.md § The time-of-day sky).
- Counted from the last launch that **showed** the home. A launch that skipped it, and a pull
  home, do not restart the clock. The pull home works during the cooldown.
- Stored per user in `localStorage` (`deckTower.homeShownAt.<userId>`, epoch ms). A missing,
  corrupt or future stamp means no cooldown.
- `index.html` → `#boot-sky-script` repeats the rule for the pre-paint; `bootSkyPrepaint.test.ts`
  keeps the two in step.

### The saved count

`src/utils/savedMasteredCount.ts` → `readSavedHomeMasteredCount`, `saveHomeMasteredCount`;
written by `src/features/deckTower/home/useHomeMasteredCount.ts`; read by `DeckTowerPage` (`homeLaunchCount`,
`homeTowerCount`). Owner, 2026-12-07: the count does not have to be exact.

- **Stored** in `localStorage` under `deckTower.savedMasteredCountAllLanguages.<userId>`: the
  **core**-bar Mastered count summed over **all languages** (owner, 2026-12-08), so keyed by
  user only — a language switch does not change the home's tower. (The per-language key
  `deckTower.savedMasteredCount.<userId>.<language>` it replaced is no longer read; a device
  that only has the old key skips the home on its first launch after the change.)
- **Refreshed by every successful server read** of `useHomeMasteredCount` (td's mount), so it is at most one session behind.
- **The home's tower** (`homeTowerCount`) is the **saved** count until the learner first leaves
  the launch's home (`homeLeftOnce`), even after the server's answer is in, so the tower never
  jumps under the learner. From then on (every return home) it is the
  live count, falling back to the saved one while the live one is unknown.

**Behind the launch screen.** The launch screen ([LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md)) is the
app shell's boot cover on every cold start; td mounts under it already on the home stage.
A launch that will open on the home (known at boot from the cached user and the saved count)
gets the **home's sky**: the home's space and stars (its colour painted by `index.html` before
the bundle), with the app's loader after 800 ms, fading as td mounts (LAUNCH_SCREEN.md § The
home's sky). While the cover is up the stage is inert (`HomeStage` `busy` includes
`launchUp`), so a swipe under the fading cover cannot start Enter. A signed-out launch on `/` goes to `/login` under the cover; the first td mount
after the sign-in still finds the home due, so the learner lands on it.

The app **opens** on it at most once per launch (one JS session: a cold start or a reload),
outside the cooldown (§ The launch cooldown), and only when the launch itself landed on `/`. A launch that deep-links elsewhere (`/dictionary`, a cdp) never shows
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

The launch's cover fades onto the **top of the Mastered deck a third up from the screen's
bottom**, sky above it, and the camera pans **down** the tower to the platform's resting line
(owner, 2026-12-07; until then it opened on a full screen of empty sky).

- **Only over a tall tower** (owner, 2026-12-07): the pan plays only when the main-world
  all-languages core Mastered count is over `LANDING_MIN_CARDS` (150), the owner's rough estimate of where the
  tower's top starts to leave a generic phone's screen at rest. At or under it (or with no
  count) the stage waits at rest under the cover and lands the moment the cover starts to fade:
  no hold, no pan; the title and footer row fade in as usual. Read live (`panWanted`), since
  the count can arrive after the stage mounts.
- **The first frame.** While landing, the stage's scroller holds one extra screen of space
  (`home-stage__landing-space`) above the scene, so there is room for the first frame over a
  short tower. The scroller starts at `landingStartTop`: the scrollTop that puts the deck's top
  (`HomeScene` → `homeSceneHeadroom` below the scene's top edge; the bare slab's top with no
  cards) `LANDING_DECK_TOP_SHARE` (2/3) down the stage. It is re-placed on every resize until
  the pan starts (the tower may still grow in under the launch cover), and clamped to the
  scroller's range.
- **The pan** starts once the cover starts to fade (`landingGo`). It scrolls the stage
  scroller from the first frame down to its bottom on its own speed profile (`landingTimeline`; owner, 2026-12-07:
  start at no velocity, accelerate to a top speed, slow back down at the platform). It first
  holds still for `LANDING_HOLD_MS` (750 ms; owner: "delay the acceleration a little bit"),
  then runs a speed profile: constant acceleration from rest over the first `LANDING_ACCEL_SHARE` (30%) of the
  distance, a cruise at `LANDING_SPEED` (1.5 px/ms, faster when needed to fit
  `LANDING_MAX_MS`, ~2.8 s, hold not included), then a slow-down to rest over the last
  `LANDING_SETTLE_SHARE` (60%), shaped `LANDING_SETTLE_SHAPE` = `"smooth"`: the speed falls
  along a smoothstep, so the braking builds up from nothing after the cruise and eases off
  into rest (owner, 2026-12-08: the slow-down "needs to be more gradual", then "more"; it was 35% at
  constant deceleration, which braked at full strength the instant the cruise ended). Enter's descent keeps its own short ease-in (`descentTimeline`);
  both are built on `easedTimeline`.
- **On the compositor** (owner, 2026-12-07: the earlier `scrollTop`-per-`requestAnimationFrame`
  pan was laggy). The scroller is set to the first frame and stays there; the scene box
  (`home-stage__scene-box`) is slid up by a **Web Animation on its `transform`**, the profile
  sampled into keyframes every `LANDING_KEYFRAME_MS` (16) with linear easing between, so the
  browser plays it off the main thread and td, the launch cover and React cannot stall it. The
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
- The backdrop does not move with the pan: it is the home's space throughout.

## It is a stage of td, not a route

`HomeStage` is an absolutely-positioned layer over td's scroller and header (`z-index: 4`),
with its own space backdrop (`home-stage__space`, § The globe), which fades out at its bottom
onto td's `SpaceBackdrop`. td's sky never remounts, which is what lets Enter read as one camera
move: the stage (space, globe and platform) slides up off it. While the stage is up:

- **The tower is laid out but hidden** (`visibility: hidden` on the scroller), so it can be
  measured for the shift. The scroller is locked (`overflow: hidden`, `pointer-events: none`).
- **No header, no footer.** The header layer sits at opacity 0 and fades in as the descent
  starts. The footer is hidden by `useHideFooter` (shared with a study) and slides back in as
  the descent starts.
- **No world swipe** (`panBlocked`), so the world arrows and the cards cue are hidden too, and
  the pager cannot move to the cards page (`useTowerPager` `enabled`; DECK_TOWER.md § Scrolling: two pages).
- **The platform stands in the main world's colours** (`homeWorld` = `litWorld(core, light)`)
  even when td opens on another world (a reload with `towerWorld` route state). Its space
  colour is the world on screen's (`pan.palette.space`).

### What waits

td's own events would play unseen behind the stage, so they **wait for `towerHeld`
(`launchUp || homeUp`: the launch cover, then the home) to clear** and then play where the
learner can see them:

| Event | Hold |
|---|---|
| The opening grow (main's tower opening at its last height, then growing to today's count — DECK_TOWER.md § Opening at the last height) | The `resolveRecount` effect returns early while `towerHeld` and re-runs on its change |
| Cooldown releases (sky drops) | `releaseCooldowns` skips the shown tower while `towerHeld` (it is in the effect's deps) |
| The daily banking run (header flame → avatar embers) | `DailyBankingProvider held={bankingHeld}` (`launchUp ||` the home hold): held only until the learner first leaves the launch's home (`homeLeftOnce`). The run is stamped seen as it starts, so starting it unseen would lose it for the day, and a later return home must not cancel a run already playing |
| The sticker scene (docs/CALENDAR_STICKERS.md) | `useLockStickerScene(homeUp)` in `DeckTowerPage`: the home is a locked activity (owner, 2026-12-14: never a place to get a sticker), on EVERY visit, not just the launch's, and through the descent until it has landed. An owed sticker plays on the tower once the learner has entered |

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
- **The Mastered tower** (owner, 2026-12-07; all languages since 2026-12-08). The deck on the
  home platform is the learner's **core-bar Mastered cards summed over every language**, not
  just the selected one — unlike the cards page's Mastered key, which stays per-language.
  `HomeScene` `masteredCount`, fed by `DeckTowerPage` → `homeTowerCount` (the device's saved
  count until the launch's home is left, then `useHomeMasteredCount`'s live figure — § The
  saved count). Server: `GET /api/onDeck/masteredCounts/allLanguages` →
  `OnDeckVocabDAL.countCoreMasteredAllLanguages`, one sorted-cards count per vet table in
  `LANGUAGES`, Spanish included while Spanish work is paused (a read of the learner's own
  cards, already right for the day it unpauses). One plain stack: no per-language bands (owner, 2026-12-08). Drawn
  with td's own stack (`TOWER_DECKS.mastered` label and band), every card, at full height,
  standing still (`progress: 1`, no resize or sky drop). **Decorative**: no `onTap`, so no
  pointer cursor and nothing happens on a tap. With no count known (a return home with no saved
  count and a failed read), or at 0 cards, the spot stands empty. A tall deck runs far above the screen: the stage scrolls (§ Scrolling).
- **No deck plate** (owner, 2026-12-13): `HomeScene` passes no `plate`, so the floor is bare
  where td's plate stands. (A decorative MASTERED plate stood there 2026-12-07 → 12-13.)
- **No pawn** (owner, 2026-12-07): `HOME_PAWNS` is empty.
- **What it leaves off**: no "0 cards" imprint and no focus lever, no corner fixture, no
  lightning, no cloud shadows.

## The globe

`HomeGlobe` (the canvas), `globeGeometry.ts` (the maths), `globeData.ts` (the countries);
`HomeStage` → `viewport`, `skirtPx`, `home-stage__space`; `HomeScene` → `earthWorld`. Owner,
2026-12-08: the platform floats over a model of the Earth, in td's style, that spins under it;
the background is always space. It replaced the cloud bed (2026-12-07 → 12-08).

- **Size and framing** (`globeLayout`, `GLOBE_ARC_DEG`). The globe is so large that **26° of
  arc** spans the screen's width (owner: "only about a 15 degree arc", then shrunk ~20% to 18°, then
  another ~30% to 26°), about 35 world units of
  radius in td's frame. The point under the platform is the platform's centre dropped to sea
  level, `HOME_EARTH_Z` (td's own ground plane, `GROUND_Z`); the globe's centre is a radius
  straight below it. Seen through td's fixed view, its **curved horizon** sits partway up the
  screen (the limb's top at ≈ y 424 of an iPhone 16's 852, from `globeLayout`: `cy − radiusPx · squash`), with space above
  (owner: "horizon in view").
- **The camera** (`globeCamera`). td's fixed view is an orthographic projection with heights
  foreshortened (`scaleY ≈ 0.88 · scaleX`), so a sphere draws as d3-geo's orthographic disc
  squashed vertically. `HomeGlobe` draws d3's projection through a canvas transform that applies
  the squash. td's world frame is mirror-handed on screen, so the globe's rotation maps geo
  coordinates straight to the view (`globeRotation`, tested not to mirror the map:
  `src/__tests__/globeGeometry.test.ts`).
- **The spin** (`GLOBE_ORBITS`, `HomeGlobe` → `sessionOrbit`, `SPIN_PERIOD_MS`). The platform
  stays put and the globe turns under it about one great circle's pole. **The circle is one of 11
  presets, picked at random once per session** (owner, 2026-12-13: "start in one of many preset
  locations and trajectories. all of which should optimize to see more cities and countries
  within the first 15 seconds of idling"): Europe, Middle East → Europe, Macaronesia → Europe, East Asia,
  India → China, East Africa/Arabia, South-East Asia, two North Americas (one through the
  Caribbean), southern Africa, South America. They are
  GENERATED by `scripts/score-globe-orbits.ts` (run with `server/node_modules/.bin/tsx`): every start on a 4°
  grid × every heading in 15° steps, scored by the labels actually PLACED (the same greedy
  no-overlap rule, approximate label sizes, on screen above the footer, out of the horizon fade)
  for at least 1 s of the first 15 s, averaged over three phone screens with the real camera and
  rotation; the best, starts ≥ 30° apart, then hand-thinned per region. They showed ~10–20 labels (scored before the city bag split the old 68-city list — re-score pending)
  in 15 s; the previous single orbit (through Beijing, heading 95°, chosen for ~53% land) showed
  3. Only the first 15 s are optimised: after that the circle runs on wherever it goes (some
  stretch over open sea). Re-run the script when the label set or `GLOBE_ARC_DEG` changes.
  The surface flows from the horizon
  **down and to the left, `GLOBE_FLOW_SLOPE_DEG` (30°) below horizontal on screen** (owner: "one point
  travels diagonally downwards and to the left across the screen … at a 30 degree slope from
  horizontal"; measured as drawn, heights foreshortened). So the platform's heading draws up and to
  the right at 30°: `travelBasis` turns the "into the screen" direction toward screen-right until
  its image has that slope, and the orbit's pole goes to its left as seen. While the orbit heads
  north, north points up-right; past a pole the map runs the other way (a polar orbit's nature).
  One revolution every **5 minutes** (owner: "noticeable", then slowed a little from 3 to 4, then again to 5 on 2026-12-13; 1.2°/s).
  The spin's clock and orbit are shared by the session (`spinEpoch`, `pickedOrbit`): the first home starts at the orbit's start, and
  a return home finds the globe turned on, not reset. Held still under reduced motion.
- **A flat map** (owner, 2026-12-09: "let's do away with the entire raised countries thing.
  let's just draw a flat map"). Every country lies at sea level, filled with the land's top tone
  in one fill. This replaced raised slabs at 3 popularity tiers (a hand-curated tourism/fame
  table, `globeFame.ts`, with walls and a rim light above each step; before that, a DSatur
  colouring of the border graph). Painter's order: glow, sea, land, Antarctica's ice, lakes,
  rivers, outlines, limb shading, labels.
- **Colours** (owner: "green land and blue ocean", picked in the globe colour lab; iso/palette.ts): `ISO.land` (`grnSky` top; its right
  wall tone, `shadeHex` 0.15, is the outline — the same flagged divergence as every wall tone), `ISO.ocean`
  (`bluMk`, flat), and `ISO.globeGlow` (`bluM`). All are washed for the hour, like the platform.
  There is **no moving day/night line**: the hour reads through the wash, as on td.
- **The glow** (`GLOW_PX` 80, `GLOW_OPACITY` 0.4; owner: "a fading light instead of something
  that looks like an atmosphere", then "make the light fade lighter and extend out twice as far"). A radial gradient from `ISO.globeGlow` at the horizon to clear
  `GLOW_PX` out, drawn in d3 space so the squash bends it round the limb. **A divergence**: the
  iso framework has no gradients.
- **Outlines** (`OUTLINE_PX` 1.25; owner: "a small outline too to help distinguish them", then
  "even more pronounced" (1 → 2), then "thin the border lines" (2 → 1.25)). Every country is stroked in the land's right-wall tone
  after the fill, coasts and borders alike; a shared border is stroked by both countries, on the
  same pixels. Outlines are built from the rings (`HomeGlobe` → `draw`) in **screen** px and
  stroked without the squash, so a border keeps one width whichever way it runs. They are drawn
  only between vertices in front of the horizon (the land's clipped edge along the limb carries
  no outline).
  **A divergence**: the iso framework draws no outlines (IsoSolid's outline option was removed).
- **Surface detail** (owner, 2026-12-13: "polar ice (along with biome tints) and limb shading.
  and lakes and big rivers"; `HomeGlobe` → `draw`, `RIVER_PX`, `LIMB_DEPTH_PX`, `LIMB_OPACITY`,
  `LIMB_FADE`; `globeData.ts` → `buildSurface`). Flat, like the land, except the limb shading:
  - **Polar ice**: **Antarctica** is `ISO.globeIce` (`white`) over its own country shape (world-atlas
    id `010`, `GlobeData.antarctica`). Nothing else is tinted: biome tints (RESOLVE Ecoregions
    forest/grass/desert/ice) were tried and **removed** the same day (owner: "too boxy and too
    noisy", then, at three rounded classes, "i dont like the new colors"); the build script's git
    history has them.
  - **Lakes**: the 44 lakes over ~4,000 km² (salt lakes out), filled in the sea's colour and outlined
    like a coast. **Rivers**: Natural Earth's great rivers (scalerank ≤ 2, ~50), stroked
    `RIVER_PX` (1.25) in the sea's colour in screen px, under the outlines.
  - **Limb shading**: a smooth `ink` fade over the last `LIMB_DEPTH_PX` (40) inside the horizon,
    over sea and land alike: clear at its inner edge, eased (`LIMB_FADE`) up to `LIMB_OPACITY`
    (= `SHADOW_GLAZE_OPACITY`) at the horizon. **A divergence**: a radial gradient (owner,
    2026-12-13: "smoothen out the limb shading", replacing two flat steps), the second after the
    glow. Built once per layout like the glow, and filled over only its ring, so a frame pays one
    fill for it.
  - **The asset** (`src/features/deckTower/home/globe-surface.json`, ~40 KB raw) is GENERATED by
    `scripts/build-globe-surface.sh`: lakes and rivers simplified to 25% with spherical weights;
    the script fails if any lake measures over a hemisphere (a ring wound the wrong way, which d3
    reads as "everything but this polygon"). It loads alongside the countries; a failed surface
    load leaves the plain map (`surface: null`).
  - **Deferred**: night city lights and day sea glints (docs/DEFERRED_WORK.md item 70).
- **Labels** (owner, 2026-12-13: "major cities and major countries labels" — English, major only,
  cities first as "tiny iso tags", then as red pins; `globeLabels.ts` → `buildLabelSprites`, `drawLabels`; `globeData.ts` →
  `buildLabels`; `HomeGlobe` → `labelDecisions`):
  - **The set** (`src/features/deckTower/home/globe-labels.json`, ~13 KB, bundled into the lazy
    globe chunk, not fetched; generated by the build script), each city carrying its country:
    - **Always-shown cities** (`cities`, 31): Natural Earth 50m places of scalerank 0, plus a
      rank-1 city over 9 M people (owner: "all the really major cities should be shown all the time").
    - **The bag** (`bag`, ~267): the other rank-1 and rank-2 cities, plus a capital for every
      country not yet covered (owner: "at least one city from every country in that bag";
      `CAPITAL_FIX`, `NO_CITY` in the script). Each session `globeCityBag.ts` → `drawCityBag`
      shuffles it and keeps a city only if it is ≥ `CITY_BAG_MIN_SEP_DEG` (4°) from every
      always-shown city and ≥ `CITY_BAG_BAG_SEP_DEG` (7°) from every bag city kept before it
      (owner: "selected to be shown randomly (but also make sure to not make any area too
      dense)"; the bag-to-bag spacing was raised from 4° to 6° on "the cities are a little too
      dense", then to 7° on "a little less dense please": ~138 → ~90 bag pins a session). The draw happens in `buildLabels`, once per
      session (`loadGlobeData` caches it).
    - **Island cities** (`islands`, 28, hand-picked `ISLAND_CITIES`): the bigger Pacific and
      Atlantic/Caribbean island cities (owner: "since there is nothing there anyways").
    - **Countries** (44): 110m admin-0, LABELRANK ≤ 2, plus LABELRANK 3 over 40 M people, at
      Natural Earth's label point.
    Placement order: always-shown cities → drawn bag cities → countries → island cities (islands
    last, so they only fill empty ocean; the draw ignores them).
    **Contested spots** (owner, 2026-12-13: "close proximity cities (even if theyre major) can
    sometimes show the other, smaller city if they are fighting for a spot"): ~43 bag cities lie
    within 4° of an always-shown city (Dhaka by Kolkata, Shenzhen by Hong Kong, Brussels by
    Paris, …). Before the draw, `globeCityBag.ts` → `contestAlwaysCities` lets each always-shown
    city with such rivals yield, with `CONTESTED_YIELD_CHANCE` (⅓), to one of them at random; the
    rival is pinned with the major city's priority. A rival that is also within 4° of a second
    always-shown city is skipped, so Philadelphia (New York and Washington) never shows and
    Brussels and Amsterdam rarely do (~2% of sessions); the rest show in ~8–35% of sessions
    (`scripts/analyze-globe-city-bag.ts` § 1, which runs the real draw 2000 times).
    `scripts/score-globe-orbits.ts` scores the presets on the always-shown, country and island
    labels only (the bag varies per session).
  - **City pin** (owner, 2026-12-13: "3D labels that hover above the city and point down to it"
    … "the red pin trope" … "the push pins. the red circle with a line", replacing a keycap-like
    tag; then "redder … make the stem a simple line"): a red PUSH PIN stuck in the city, upright on
    screen — a flat red ball head (`ISO.pinHead` = `COLORS.notificationRed`, washed; the balloon's
    `redMk` read pink) with one soft glint up-left (the red mixed `PIN_GLINT_WHITE` toward
    `COLORS.white`), on a plain 1.25 px `ink` line whose end is on the city, and an
    ink glaze where the point meets the ground. The name floats beside the head on a flat
    `ISO.paper` label (no wall; the rounded edge's rim light), in the plate print
    (`TOWER_PLATE_PRINT`: UI sans, bold, upper-case, 0.08em) at `SIZE.micro` — the city, and under it its
    country in the same print with its ink at 50% (owner, 2026-12-13: "add the country to the
    city tag" … "can the countries be on the second line?"; `GlobeLabel.country`. A city-state
    repeats its name — MACAU / MACAU, SINGAPORE / SINGAPORE — rather than dropping the line:
    owner, 2026-12-13, "let it repeat"; the head is level with the city line) — its glaze shadow
    cast down-right. Sizes: `PIN_HEAD_R_PX` (5), `PIN_NEEDLE_PX` (11).
  - **Country name**: tracked capitals (0.22em) in the info-type face (`FONTS.label`), semibold,
    `SIZE.caption`, `ISO.ink` at 50% — printed flat on the land, no plate.
  - **Placement** (`drawLabels`, `LabelSpin`, `LabelDecisions`): labels stay UPRIGHT on screen
    (not squashed or rotated with the surface). **Whether a label shows is decided once, when it
    comes onto the screen, and kept until it leaves** (owner, 2026-12-13: "if it's shown, it
    should stay shown. we need to determine if we want to show it before rendering it" — the
    earlier per-frame greedy pass faded labels in and out as they slid across). The decision
    looks ahead along the spin (0.5° steps, up to 100°, while the newcomer stays on screen): it
    shows only if it never collides with a label already shown. Collide = boxes overlap (plus a
    4 px gap), or two city pins closer than `CITY_PIN_SPACING_PX` (160 px; owner, 2026-12-13:
    "still way too many cities being shown at once"). So shown labels never overlap, and a
    rejected label stays hidden for its whole pass, never popping in mid-screen. Newcomers in
    the same frame are decided in priority order (every city before any country, each by rank);
    after that the label already shown keeps its spot, whatever its rank. On a still globe
    (reduced motion) there is no look-ahead.
    The pixel spacing is what sets the on-screen density: the bag's separations are in degrees,
    which foreshorten to a few dozen px near the horizon, and the always-shown and island cities
    are not thinned against each other. Measured through `drawLabels` (every preset, 390 px
    screen): cities on screen avg 1.4 / p90 2 / max 4 (no spacing, per-frame placement: 3.8 / 7 / 11).
    Decisions live in a ref, so a new hour's wash does not re-decide them; a new layout (resize)
    does. The only fade left is toward the horizon (`HORIZON_FADE`), where a label rises over
    the edge of the globe.
  - **Cost**: every label is prerendered once (per wash, device-pixel ratio and font load) into its
    own small canvas; a frame copies at most the handful on screen. Text is tracked glyph by
    glyph (canvas `letterSpacing` is missing from older WebKit). The sprites are rebuilt once
    `document.fonts.load` resolves for `LABEL_FONTS`, so they never keep a fallback face.
- **Colour combos** are explored in a separate artifact (the "Globe colour lab"), not in the app.
- **The data** (`loadGlobeData`). Natural Earth 1:50m admin-0 countries from `world-atlas`,
  **simplified to 25% of their vertices** (`src/features/deckTower/home/countries-50m-s25.json`,
  ~97 KB gzipped; owner: "50m", then "I like s12" after comparing 50%/25%/12%; then, 2026-12-09,
  "can we go to s25 now then", after s12 read as sharp and rounding it off at load (Chaikin
  corner-cutting) read as "too smooth … unnatural"). A generated
  file: `toposimplify -S 0.25` (topojson-simplify, spherical weights, no filter; the command is
  in `globeData.ts`'s header). Not mapshaper, whose planar simplify flipped rings on the ±180°
  line (Wrangel Island turned the whole sea green) and dropped Antarctica. Served as a **static asset** (Vite `?url`)
  and fetched + `JSON.parse`d. `topojson-client` is a dynamic import, and `HomeGlobe` (with
  `d3-geo`) is `React.lazy`, so none of it is in the main bundle. The data is loaded once per session; a
  failed load leaves the sea alone and retries on the next mount. Countries are split into their
  polygons, each with a bounding cap. **Collapsed rings are dropped** (`isCollapsed`, under
  `COLLAPSED_SR` 1e-9 sr): the simplify squashes ~670 of the 1,616 polygons (small islands) to
  zero area, and d3-geo cannot tell such a ring's inside from its outside, so it sometimes clips
  one as covering the whole view, emitting the full clip rectangle that blanks out the rest of
  the land under the nonzero fill (owner: "weird clipping … to a lot of ocean"). **942
  polygons** remain. Only polygons whose cap can reach the canvas are drawn
  (`mayShow`).
- **Canvas, not svg**: ~900 moving polygons redrawn every frame would churn the DOM. The canvas is at most 2× DPR
  (`MAX_DPR`). It sits in the scene box under the svg (z-index 0 vs the svg's 1), top on the
  screen's top at rest and anchored to the box's bottom, so it **scrolls with the platform**
  (climbing a tall tower leaves the globe below).
- **Space** (`home-stage__space`): a stage-level layer behind the scroller (still while the
  scene scrolls) in td's space colour (`space` = SpaceBackdrop's `palette.space`, the world's
  night sky under the weather) with td's `StarField`. No weather, no aurora, no shooting stars
  (owner: "drop weather").
- **The skirt** (`SKIRT_SHARE` 0.25 of the screen's height). Space and the globe run on below the
  screen and **fade out** there (a CSS mask on the space layer, `destination-out` on the canvas),
  so Enter's shift, which slides the stage up over td's sky, shows them thin away (the camera
  dropping out of space) rather than ending on a hard line. The scroller reaches `skirtPx` below
  the screen, with a `home-stage__skirt` spacer under the scene box, so the platform stays on its
  line when pinned to the bottom. The shift travels the screen plus the skirt (`HomeStage`'s
  `transform`: `shiftY × (100% + skirtPx)`), so a stage parked at −1 hides the skirt too.
  ⚠️ These two gradients are the home's only ones; the iso style otherwise has none.
- **Its shadow**: the platform's own ground shadow (IsoPlatform `ground`, see-through) falls on
  the globe. `HomeScene` passes the platform a world whose `ground` is `HOME_EARTH_Z` in the
  washed land colour (`earthWorld`).

## Scrolling

`HomeStage` → `home-stage__scroller`, since 2026-12-07 (owner: "allow the home screen to
scroll" rather than cap or shrink a tall Mastered tower). Laid out as td's scroller is: a flex
column whose scene box is pushed to the bottom (`marginTop: auto`) and stands on the footer
slab's line (`mb: SLAB_FOOTER_TOTAL_HEIGHT`), so a short tower leaves space above it and a tall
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
- The space backdrop stays still while this scrolls; the globe scrolls with the platform.
- Lit for the hour: the main world through `litWorld`, and the scene and globe take `light.wash`.
- **No weather** (owner, 2026-12-08): no rain, snow or fog on the platform, no particles in space.
- **Unlocks (future).** Not built. When the first one lands, it needs a slot in
  `DeckTowerPlatform`'s obstacle layers (its `layers` / `roam.obstacles` pairing). The one existing minutes→unlocks curve,
  the Night Market's `unlocksForMinutes`, was removed with that feature on 2026-11-09 (archived —
  [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)). This is an open decision, not a plan.

## Swiping the platform away

Owner, 2026-12-13: "make the home screen tower and platform able to be swiped away either left
or right … make the trajectory follow the globe's surface"; "it should just be dismissed. it'll
be back on the next home page load"; follow the finger "with the sensitivity we have with our
other swipes"; the globe stays put.

- **The gesture** — `HomeStage` → `platformSwipe`, a `useSwipeCommit` (axis-locked, imperative
  `paint` mode) on the scroller (`data-swipe-id="home-platform"`), so the whole scroll surface
  takes it and a vertical drag still climbs the tower. The sensitivity is td's world swipe's,
  shared through `swipeFeel.ts`: it commits past `swipeCommitThreshold` (18% of the stage's
  width, min 48 px) of finger travel or on a flick, and the platform runs `DRAG_FOLLOW` (1.15) ×
  the finger. Off while the stage is `busy`, before the landing pan has landed, while a release
  is settling (`platformSettling`) and once the platform is gone.
- **The trajectory** — `globeSlide` (globeGeometry.ts): a rigid turn of the platform about the
  axis through the globe's centre ALONG THE VIEW RAY (`globeCamera` → `toward`). Any turn about
  the centre keeps the platform on the sphere; this one is the only one a flat svg can draw
  exactly: the view flattens the turn's axis to nothing and draws the plane across it at
  (`scaleX`, `scaleY`), so the turned scene's drawing is one matrix, S · Rot · S⁻¹, about the
  centre's image (`transform-origin` far below the svg), exact for every point, depth included,
  and the same faces stay visible. (The first cut, 2026-12-13, turned about a horizontal axis:
  it drew the slab's depth as height, a shear that grew bad on a tall tower; owner asked for the
  fix the same day.) On screen the point under the platform runs along an ellipse concentric
  with the drawn globe and squashed like it, so it follows the globe's visible curve, dipping
  toward the horizon, and the tower leans the way it travels. The drag maps finger travel to the
  angle by `asin` (`angleFor`), so the point under the platform stays under the finger.
- **What moves** — the `home-stage__platform-slider` wrapper round HomeScene's svg: the platform,
  its Mastered tower and its ground shadow. Not the globe (it keeps its idle spin), the title or
  the footer row.
- **The release** — under the threshold it springs back over `PLATFORM_SNAP_BACK_MS` (220 ms,
  td's world swipe's snap-back); committed, it carries on round the globe until the point under
  it is `PLATFORM_GONE_ACROSS_SHARE` (1.1) screen widths across, at the release's speed
  (ease-out cubic, `PLATFORM_THROW_MIN_MS`–`PLATFORM_THROW_MAX_MS`, 220–520 ms;
  `PLATFORM_THROW_REST_MS`, 420 ms, if the finger had stopped). Both are Web Animations sampled
  every `SLIDE_KEYFRAME_MS` along the curve: a CSS transition between two matrices would cut
  across the globe in a straight line. Reduced motion: a committed swipe removes it at once.
- **Gone** — `platformGone` unmounts the scene, so the scene box collapses onto the footer line
  and there is no tower to climb. It lives in `HomeStage`'s state, and the stage unmounts once
  td takes over (DeckTowerPage → `homeStageShown`), so the platform is back the next time home
  comes up (a pull back home or a cold start). Enter still works over the empty globe.
- **Not also Enter** — `platformMoving` (from the drag's first painted frame until the platform
  rests or is gone) disarms `useEnterSwipe`'s `canArm`, so a diagonal throw that also travels up
  does not enter.
- **No wheel/trackpad** — like td's world swipe, it is pointer-only; a horizontal trackpad
  scroll does nothing.

Code: `src/features/deckTower/home/HomeStage.tsx` → `platformSwipe`, `throwAway`, `springBack`,
`slideTo`; `src/features/deckTower/home/globeGeometry.ts` → `globeSlide`;
`src/features/deckTower/swipeFeel.ts`. Tested: `src/__tests__/globeGeometry.test.ts` → `globeSlide`.

## The title

`HomeTitle`, centred `TITLE_TOP_PX` (56 px) under the top safe area (`HomeStage`), in the space
the hidden header leaves. It is **pinned** there (a sibling of the scroller, not inside it, so
scrolling up the tower never moves it) and drawn **in front of the deck** (`TITLE_Z_INDEX` = 2,
over HomeScene's svg at 1 and HomeGlobe at 0; owner, 2026-12-10): a tall Mastered tower passes
behind the title. So that the tower's top (its count) can still be read, the scroller opens
with a `home-stage__title-clearance` spacer (`TITLE_CLEARANCE`: the safe area + `TITLE_TOP_PX`
+ the wordmark's height + its cast + a 16 px gap): scrolled to the top, the tower stops with
its count under the title. A tower short enough not to overflow does not feel it. ⚠️ **Placeholder** until a real title asset exists: the app's name
("Globetrotter": `usePageTitle`'s `APP_NAME`, which `HomeTitle` renders and `index.html`'s `<title>` also spells) in the face td paints on its
sky (`FONTS.cjk`, bold, 64 px — "Tap to Start"'s), `COLORS.white` under the hour's wash, with a hard 4 px (1, 1) cast
shadow in `--home-ground-shadow` (`shadowTone(space)`, set by `HomeStage`). The asset replaces the component's body;
`HomeStage` places the box.

## The enter hint

**"Swipe down to enter"** over one down chevron centred under the words (`HomeEnterHint`), in
the **bottom-right corner**: the rest of the footer row, right of the Dictionary key
(`HomeButtons`, `flex: 1`, centred). Owner, 2026-12-07: back where it first stood
(2026-11-09); from 2026-11-10 it stood mid-screen on td's "Tap to Start" line, which a tall
Mastered tower would cover. It scrolls with the scene, so climbing the tower takes it off
the bottom of the screen (§ Scrolling).

- **Look.** A cue in td's sky-cue family (`CardsCue`): `FONTS.cjk` bold, **white**
  under the hour's wash like the title (`HomeStage` → `skyWhite`; owner, 2026-12-08). It stands
  on the globe, whose green land is light, so words and chevron throw one hard 2 px (1, 1) cast
  shadow (`HINT_CAST_PX`, a zero-blur `drop-shadow` filter on the float) in translucent ink
  (`HINT_CAST_SHADOW` = `COLORS.modalScrim`, ink at 45% — ⚠️ a scrim token borrowed for a
  shadow; the framework has no shadow token). The MUI chevron turned down (`ExpandMore`) and the shared sky-cue
  float (`skyCueFloat` → `FLOAT_MS`, `floatPhaseDelay`), drifting down 4 px (the way the swipe
  goes). One step up from the world labels: **`SIZE.title` (22 px)**, chevron 44 px (owner,
  2026-11-11; kept on the move back to the corner). Words + chevron are a little taller than
  the row's 60 px key and overflow it evenly, centred on the key's middle line.
- It is a `<button>`, so a tap or the keyboard also enters, but the swipe is the way in it
  advertises (§ Enter).

## The buttons

One row (`HomeButtons`) in the hidden footer slab's footprint: the Dictionary key at the
row's **left end** (bottom-left corner), a third of the row wide (`KEY_WIDTH`; glyph over
label, like the footer's tabs), then a `CAST_PX + 6` gap clearing its cast shadow, then the
enter hint in the rest of the row (§ The enter hint).

The key is a **floating plate** (owner, 2026-12-13; `src/theme/floatingPlate.ts` →
`floatingPlateSx`), the skin of td's menu row: 60 px tall, the card radius
(`CARD_SURFACE_RADIUS`), in the hidden footer slab's footprint (`HomeStage`: its 16 px side
insets, standing on `SLAB_FOOTER_BOTTOM`, its top on the slab's top line). A thin face with the
app's 1 px `COLORS.border` outline as an inset ring, a 1 px diagonal wall, and a hard ink cast
shadow **detached** below it (`plateCastPx()`), so the globe shows between plate and shadow.
The snap press (`keycapPressSx`) slides the plate down the (1, 1) diagonal toward its shadow,
as the menu row's keys do. No hairline rounded edge (floatingPlate.ts's exception). The label
is in the tower's type (`TOWER_TYPE_SX`), like the menu row's. The cast shadow is translucent
ink, so it darkens the globe's land or sea alike, and it deepens with the hour's
`nightShare` (`DeckTowerPage` → `light.nightShare` → `HomeStage` → `HomeButtons`).
(2026-12-07 → 12-13 it was a thick keycap cut like td's cards-page filter keys —
`towerKeyShadow`, a 5 px wall.)

| Key | Face / wall | Glyph |
|---|---|---|
| Dictionary (left) | `COLORS.cardFace` (the card stock of the slab footer) / floatingPlate.ts's shade of it | `translate` (the Dictionary tab's) |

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
one core Mastered card in any language — § When it shows). Owner rule (2026-11-09): **momentum stops at
the top of the deck, and another swipe triggers it.** A fling up the tower that coasts into the
top stops there (the scroll's own edge; a coast into it does not bounce) however fast it was. So a pull
counts only when the gesture **started** with the scroller already at the top
(`scrollTop` ≤ `TOP_EPS_PX`, 2 px):

| Input | Armed by | Commits |
|---|---|---|
| Touch | a one-finger touch that starts at the top | on **release**, if the finger travelled down `PULL_PX` (80 px), or `FLICK_MIN_PX` (28 px) at `FLICK_SPEED` (0.6 px/ms), and the scroller is still at the top. A shorter pull springs back on td's rubber band. A second finger disarms it |
| Wheel / trackpad | a wheel **gesture** that starts at the top. Gestures are read by the shared `src/utils/wheelInput.ts` → `createWheelGestureReader`, the same reading as td's page boundaries (docs/DECK_TOWER.md § "Scrolling: two pages"): a new one starts on a quiet 240 ms gap, a change of direction, or a speed that rises again after slowing (a finger back on the trackpad while momentum still streams) | at once, after `WHEEL_PULL_PX` (120 px) of upward travel. Any downward delta disarms it. A trackpad's momentum tail is not a new gesture, so a fling that coasts into the top stops there; the next swipe does it, even one made before the momentum dies away. Tested: `src/__tests__/wheelGesture.test.ts` |
| Notched mouse wheel (`isNotchedWheel`: Firefox line mode, or a legacy `wheelDeltaY` that is a multiple of 120 and not a trackpad's `-3 × deltaY`) | the first notch that finds the scroller at the top, **even mid-stream** (a mouse wheel has no momentum) | after `WHEEL_NOTCH_PULL` (3) notches counted from that one: the learner just keeps spinning past the top (owner, 2026-12-07). Trackpads keep the fresh-gesture rule above. Tested: `src/__tests__/homePullWheel.test.ts` |

Not while anything else moves the camera (`enabled: !panBlocked && !cardViewUp`: a pan, a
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
