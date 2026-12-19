# Launch Screen (the boot cover)

> ↑ Part of [DECK_TOWER.md](./DECK_TOWER.md) (a sub-document: its sky is td's sky, worked out
> with td's light and weather code). Since 2026-11-14 it is the **app shell's boot cover**,
> not a stage of td: [LOGIN_REWORK.md](./LOGIN_REWORK.md) § 1.

The full-screen cover the app opens behind on **every cold start**, before auth has
resolved: **the sky td is about to show**, its **stars** when it is night, and the app's
**loader** over it. Once the page underneath is ready it fades out (160 ms) onto td, `/login`,
or the page a deep link opened. On td, the sky then fades from the cover's colour to the live
one if the weather turned out different (§ The sky fade).

Why: td's look depends on things that arrive late, the weather (`GET /api/weather` sets
main's sky hue) and the deck counts (the tower's height). Without a cover the sky visibly
jumped colour a moment after opening.

**No API call draws it.** The cover's sky is worked out on the device from the clock, the
timezone and localStorage (§ The sky cover). Only td's own HOLD on the cover waits on the
network (§ When it opens), and the cover gives up on that after `MAX_WAIT_MS`.

## Status

Built 2026-11-11 as a stage of td; moved to the app shell 2026-11-14 (every cold start,
before auth). Client only: no route, no migration, no server change. Until **2026-12-14** a
cold start not bound for the home played a placeholder animation, a pawn dropping onto a mini
platform with a circle opening out of it (`LaunchScreen.tsx`, `BootLaunchScreen.tsx`,
`launchDrop.ts`). It was removed with every other pawn jump and fall (owner: "rid of all pawn
jumping and falling across the app"; "rework the cold start screen to be the sky with the
correct time of day but with whatever weather was last registered … If it's night time it needs
to show the stars too like the home screen loading screen. they should share code"). The
home's quiet cover (`QuietBootCover.tsx`) was generalised into the one cover for every launch,
`SkyBootCover`. The login screen keeps the old scene's platform and pawn, standing still
(§ Leaving the login screen).

## Layers

| Layer | File → symbol | Role |
|---|---|---|
| Shared state | `src/hooks/useBootCover.ts` → `BootCoverContext`, `useBootCover`, `useHoldBootCover`, `useBootScene` | The gate: phase, holds, and when the cover may open (§ When it opens); hands the login screen its scene |
| Shared view (app shell) | `src/components/bootCover/BootCover.tsx` → `BootCoverProvider`, `BootCoverSlot`, `BootRouteMounted` | Owns the phase; the slot Layout mounts in both shells; the per-route "page mounted" signal |
| Shared view (app shell) | `src/components/bootCover/SkyBootCover.tsx` → `SkyBootCover` | The cover: a `ground` colour, an optional `sky` layer (the stars), the loader; the fade out (§ The sky cover) |
| Composition root | `src/App.tsx` → `LAUNCH_OPENS_ON_HOME`, `BOOT_SKY`, `renderBootCover`, `renderBootScene`, `renderRoute` | Picks the launch's sky once at boot, hands the cover (with td's `StarField`) to the provider, lazily loads the login scene, puts `BootRouteMounted` in every route's Suspense |
| Page logic | `src/features/deckTower/launch/bootSky.ts` → `bootSky`, `BootSky` | The sky of a launch not bound for the home: time of day + remembered weather → colour + stars |
| Page logic | `src/features/deckTower/weatherMemory.ts` → `writeLastWeather`, `readLastWeather`, `readWeatherOverride`, `writeWeatherOverride` | The weather the device last saw (per user), and the tester pin, in localStorage |
| Page logic | `src/features/deckTower/useTowerWeather.ts` | Saves every real weather answer (`writeLastWeather`) |
| Shared hooks (storage readers) | `src/hooks/useWeatherEffectsSetting.ts` → `readWeatherEffectsEnabled`; `src/timeOfDay/useDayClock.ts` → `readTimeOfDayOverride`; `src/hooks/useTestingFeatures.ts` → `readTestingFeaturesSwitch`; `src/utils/cachedUser.ts` → `readCachedUser` | The per-device settings `bootSky` reads outside React |
| Shared constants | `src/components/bootCover/bootCoverGround.ts` → `HOME_COVER_GROUND`, `BOOT_COVER_GROUND`, `BOOT_SKY_ATTR`, `clearBootSky` | The home launch's sky colour and its pre-paint; the login screen's day sky |
| Composition root | `src/features/deckTower/home/homeLaunch.ts` → `launchOpensOnHome`, `homeShowsFor`, `launchedOnTd`; `index.html` → `#boot-sky-script`, `#boot-sky-style` | Whether this launch opens on the home; the pre-paint before the bundle (§ The home's sky) |
| Shared view | `src/features/deckTower/StarField.tsx` | The stars (also td's space and the home's) |
| Page view | `src/features/deckTower/launch/BootSceneStill.tsx` → `BootSceneStill`; `LaunchSceneStill.tsx` → `LaunchSceneStill`; `launchScene.ts` → `LAUNCH_PROJ`, `FEET_AT_SCREEN_Y`; `launchLook.ts` → `launchLook` | The login screen's still platform + pawn, its own lazy chunk (§ Leaving the login screen) |
| Shared view | `src/features/deckTower/SpaceBackdrop.tsx` → `snapSky`, `SKY_FADE_MS` | td's sky follows the truth at once under the cover, and fades after (§ The sky fade) |
| API | `src/api/weather.ts` → `fetchWeatherShared` | One weather request shared by the prefetch and td's first read (§ Weather prefetch) |
| Shared hook | `src/hooks/useWeatherPrefetch.ts` → `useWeatherPrefetch`; `src/App.tsx` → `AppPrefetch` | Starts the weather request as soon as the user is known |
| API + shared hook | `src/api/masteredCounts.ts` → `prefetchMasteredCounts`, `takeMasteredCountsPrefetch`; `src/hooks/useMasteredCountsPrefetch.ts` → `useMasteredCountsPrefetch` | Starts the Mastered count read as soon as the user is known, on a launch on `/` (§ Mastered count prefetch) |
| Composition root | `src/routes/registry.ts` → `preloadDeckTower`, `loadDeckTower`; `src/App.tsx` (module level) | Downloads td's chunk at boot on a launch on `/` (§ td chunk preload) |
| td | `src/features/deckTower/DeckTowerPage.tsx` → `launchReady`, `useHoldBootCover`, `launchUp`, `launchCovering` | Holds the cover until td is ready, holds td's events while it is up, snaps the sky while td is hidden |
| Hold | `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider` `held` | The banking run waits for the cover to go (§ What waits) |
| Shared state | `src/AuthContext.tsx` → the cold-start restore effect, `sessionEpoch`; `src/utils/tokenRefresh.ts` → `restoreSession`; `src/utils/cachedUser.ts` → `readCachedUser`, `writeCachedUser`, `clearCachedUser` | Auth settles at once on a cached user, the session restored in one background round trip (§ Auth on a cold start) |

## When it shows

On **every cold start** (one JS session: a cold start or a reload), deep links included
(owner, 2026-11-13). `BootCoverProvider` starts in phase `covering`. Navigation within a
session never brings it back: once `done`, `useHoldBootCover` and `BootRouteMounted` are
no-ops. (Until 2026-11-14 it showed only when the launch landed on `/`, via `launchDue.ts`,
which was deleted.)

### When it opens

`BootCoverProvider` → `ready` requires all three (src/hooks/useBootCover.ts):

1. **Auth has settled** (`useAuth().isLoading` false): at once when the device has a cached
   user (§ Auth on a cold start), else once the silent refresh has restored the session or
   failed.
2. **The current path's page has mounted.** `BootRouteMounted` sits beside every page inside
   its Suspense boundary (and inside `ProtectedRoute`), so it commits only once the lazy chunk
   has loaded and auth has let the page render. It records the pathname, and `ready` compares
   it to the current one, so a redirect under the cover (`/` → `/login`) waits for the
   destination's chunk instead of opening onto a blank frame.
3. **No page holds it.** td holds it while `!launchReady` (below), **except on a launch that
   opens on the home stage** (`homeOnLaunch`, [HOME_SCREEN.md](./HOME_SCREEN.md)), which holds
   nothing: the home stands on the device's saved count, the clock and bundled assets, and
   hides the tower and its weather (owner, 2026-12-14). Holds are layout effects, so td's first
   hold lands in the same commit as its mount signal.

So a signed-in launch onto the home, on a device that has a cached user and a saved count,
opens with **no API call on its critical path**: only the static files (the main bundle, td's
chunk, the globe). A launch straight onto the tower waits for td's hold, the weather and the
counts, at most `MAX_WAIT_MS`.

`SkyBootCover` keeps its own ceiling: it opens anyway **`MAX_WAIT_MS` (4 s)** after mount, so a
slow page never leaves the learner staring at the sky; td then shows its usual loading states
(and its weather fades in when it lands). There is no floor: the cover goes as soon as `ready`
holds.

### Where it is drawn

`BootCoverSlot` is mounted by `Layout` in **both** shells: absolutely over `MobileDemoFrame`
(the phone card on desktop) at `BOOT_COVER_Z` (200, above the footer pill's 100), or fixed
over the window in the plain shell. `/login` and `/register` moved into the frame for this
(`src/routes/routeMeta.ts`): the main signed-out path, `/` → `/login`, then stays in one shell
and the cover is never remounted. A signed-out deep link into a plain-shell page does switch
shells under the cover, which remounts it (accepted, it is rare; the cover has no animation
to restart). The slot
hides the footer pill (`useHideFooter`), which slides in once the cover has gone.

### Leaving the login screen

The login screen draws the old launch scene **at rest**: a mini platform a fifth of the way up
the screen with the pawn standing on it, on main's day sky in clear weather (`BOOT_COVER_GROUND`,
`launchLook`; `LaunchSceneStill`, reached through `useBootScene` → `App.tsx` →
`renderBootScene` → `BootSceneStill`, a lazy chunk, because the scene is drawn with the iso
kit). It no longer continues the cover: since 2026-12-14 the cover is the time-of-day sky, so
the login screen simply appears with its fade. After a sign-in it leaves with a **circle that
closes** onto the **centre of the platform's floor** (owner, 2026-11-14): the destination
mounts underneath at once, and the whole login screen shrinks into it.

- `LaunchSceneStill` puts a zero-size marker at the floor's centre (the pawn's feet,
  `FEET_AT_SCREEN_Y`) and hands it out as `BootSceneRenderProps.platformCentreRef`.
- `src/pages/LoginPage.tsx` measures that marker and calls `src/hooks/usePageSlide.ts` →
  `runCircleExit`: the app's circle exit, `CIRCLE_MOTION` (520 ms) with the shrink easing.
- Only a sign-in made on the page gets the circle (`formShown`). A session that was already
  live when `/login` was reached redirects at once with `<Navigate>`.
- Reduced motion, or the scene's chunk not loaded yet (no marker): a plain redirect. While the
  chunk loads, the form fills the whole box (`renderBootScene`'s Suspense fallback).
- ⚠️ td's footer pill (z 100) sits above the shrinking clone (z 50), so it shows over the
  closing circle as td mounts.
- ⚠️ Open question: the login screen keeps the fixed day sky, so on a night launch onto
  `/login` the cover's night sky fades onto a day screen.

## The sky cover

`SkyBootCover` (`src/components/bootCover/`) is one component for every launch. It draws:

- a plain **ground**: the sky colour, from `App.tsx` → `BOOT_SKY`;
- the **stars** over it when `BOOT_SKY.stars > 0`: td's `StarField` at that opacity, passed in
  by `renderBootCover` as the cover's `sky` (`src/components/` may not import td).
  `StarField` imports `iso/palette` directly, not the `iso` barrel, so drawing it in the main
  chunk does not pull in the iso kit;
- the app's **loader** (`PawnLoader`, "Loading"; owner, 2026-12-14), so a slow launch reads
  as loading rather than an empty sky. Its usual 800 ms show delay keeps a fast launch from
  flashing it, but counted from **navigation start** (`delayFromMs={0}`), so the main bundle's
  download counts. It is removed the moment the cover starts to leave (it portals to the phone
  frame, above the cover, so it would not fade with it).

As soon as `ready` holds (§ When it opens), or `MAX_WAIT_MS` (4 s) has passed: `onOpen`, a
`FADE_MS` (160 ms) opacity fade, `onDone`. No circle, no animation. Everything is in the main
chunk, so the sky is painted from its first frame.

`BOOT_SKY` is decided **once at boot** (module level), from one of two sources:

### The home's sky (a launch onto the home)

When `homeLaunch.ts` → `launchOpensOnHome` says so (the document loaded on `/`, the device holds
a cached user, § Auth on a cold start, that user's saved Mastered count is above 0, and no launch
showed the home in the last 6 hours, HOME_SCREEN.md § The launch cooldown:
`homeShowsFor`, the same rule td applies at mount for `homeOnLaunch`):

- **Ground:** `HOME_COVER_GROUND` (`#16395f`), main's night sky under clear weather, the colour
  the home's landing pan opens on. It is derived from `skyClear` by td's `NIGHT_SKY` turn rather
  than a `COLORS` token, and kept as a literal because computing it in `index.html` is not
  possible. `launchLook.test.ts` keeps it equal to `phaseSky(…core, "night")`.
- **Stars:** full (`1`). The home's space draws the same star tiles from the same top-left, so
  only the scene arrives at the hand-off.
- **The pre-paint**, before any JS: `index.html`'s inline `#boot-sky-script` makes the same call
  (path `/`, a version-1 `auth.cachedUser` entry, a saved all-languages count above 0, no home
  shown in the last 6 hours) and sets
  `data-boot-sky="home"` on `<html>`; `#boot-sky-style` then paints `HOME_COVER_GROUND`. **Only
  the phone's screen turns sky** (owner, 2026-12-14): under MUI's `md` breakpoint (below 900 px,
  where `MobileDemoFrame` is full-bleed) it paints `html` and `body`; at 900 px and up it paints
  only a fixed `html::before` box in the desktop phone card's geometry
  (`src/components/phoneGeometry.ts`: 402 × 874, radius 44, 24 px from the top, height
  `calc(100dvh − 48px)` clamped to 500–874, as `MobileDemoFrame`'s `desktopSx`), so the window
  around the card stays the page's own ground. The bundle's frame paints over the box. Keep the
  two in step if the frame's desktop geometry changes. So the phone screen is the sky's colour,
  not white, while the main chunk downloads. `BootCoverProvider` removes the attribute when the cover's phase reaches `done`
  (`bootCoverGround.ts` → `BOOT_SKY_ATTR`, `clearBootSky`). The script cannot import, so
  `src/components/bootCover/__tests__/bootSkyPrepaint.test.ts` runs it against the storage the
  modules read and fails if it disagrees with `homeShowsFor`/`readCachedUser`, or if its colour
  drifts. A change to any of the three storage keys, the cooldown or the cached-user version must be made in
  `index.html` too.
- Net: a signed-in launch onto the home is **API-free and animation-free**.

### The time-of-day sky (every other launch)

Onto the tower, `/login`, a deep link: `bootSky.ts` → `bootSky()` works out **main's sky as td
is about to draw it**, with no API call:

- **Time of day**: `timeOfDayAt(now, deviceLocation())`, td's own clock (`useDayClock`), from
  the device's clock and timezone; or a feature tester's pinned phase (`readTimeOfDayOverride`).
- **Weather**: a tester's pinned weather (`weatherMemory.ts` → `readWeatherOverride` →
  `pinnedWeather`); otherwise, with the per-device Weather effects setting on
  (`readWeatherEffectsEnabled`), **the last weather this device saw for the cached user**
  (`readLastWeather`); otherwise clear.
- **Colour and stars**: `towerLight(time).skyOf({ sky: weatherDaySky(weather) })` and
  `towerLight(time).groundStars` (0 by day, 0.55 at night, blended through twilight): the same
  numbers td's `SpaceBackdrop` starts from, so the fade onto td shows no jump when the weather
  has not changed.
- The tester gate is td's `useTestingFeatures()` (the account's `isFeatureTester` AND the
  device switch), read from the cached user, so a stale pin on a shared device never colours a
  learner's launch.
- Read once: the cover lasts a second or two, so a twilight moving under it does not matter.

**The remembered weather.** `useTowerWeather` saves every real answer (a null "no weather"
answer included) with `writeLastWeather(userId, weather)` under the localStorage key
`deckTower.lastWeather` (`{ v: 1, userId, weather }`). `readLastWeather` returns it only for the
same user and only if it parses (a `kind` string and a numeric `wmoCode`), else nothing (clear).
It has no age limit: a week-old answer still colours the cover, and td's own first answer then
fades the sky to the truth. td itself does **not** start from the remembered weather; it still
waits for its first answer under the cover.

**Main-chunk cost.** `bootSky` runs in the main chunk, so it and what it imports are leaf
imports only, never the `iso` barrel: `deckTower/timeOfDay.ts` and `weatherSky.ts` import leaf
modules for it, and `worldsUnderWeather` lives in `towerWorlds.ts`. It adds ~9.6 kB gzip to the
main chunk (mostly `src/timeOfDay/tzCoordinates.ts`, the timezone → coordinates table), paid by
every launch. There is no `index.html` pre-paint for these launches (the script cannot compute
the time-of-day sky), so the page is white until the main chunk runs.

## Inside the slot

`SkyBootCover` fills the slot (`position: absolute; inset: 0`). It is **not** portaled to
`<body>`: on desktop the app is the phone-shaped `MobileDemoFrame`, and a fixed cover would
paint the whole browser window. It swallows touches (`touch-action: none`).

### What waits

While the cover is up (`useBootCover().up`, read by td as `launchUp`):

| Thing | Hold |
|---|---|
| The footer | `BootCoverSlot` → `useHideFooter` (and td's own `useHideFooter(study.active \|\| launchUp)`): away, and it slides in once the cover has gone |
| The scroller | `overflow: hidden`, `touch-action: none`, `pointer-events: none` |
| The world swipe, the move to the cards page, the rubber bands | `panBlocked`; `useTowerPager` `enabled`; `endsEnabled` |
| The opening grow (DECK_TOWER.md § Opening at the last height) | The `resolveRecount` effect returns early and re-runs when `launchUp` clears |
| Cooldown releases | `releaseCooldowns` skips the shown tower |
| The daily banking run | `DailyBankingProvider held={launchUp}`: it is stamped seen as it starts, so starting it unseen would lose it for the day |

## The sky fade

`SpaceBackdrop` (also documented in DECK_TOWER.md § Weather):

- **Under the closed cover**: the page passes `snapSky` from mount until the exit starts
  (`DeckTowerPage` → `launchCovering`, cleared by the cover's `onOpen`). td is hidden, so
  every sky change is taken at once, and the cover fades onto the true time of day plus the
  weather if it has arrived (owner, 2026-11-11). If the weather was not in yet (the cover
  timed out at `MAX_WAIT_MS`), td shows clear weather, and the weather fades in over 10 s
  when it lands. Clearing `snapSky` does not start a fade by itself.
- **Any change of `palette.sky` or `palette.space`** that is not a pan (the weather arriving or
  changing, the clock's samples moving through a twilight) fades from the colours on screen
  (`skyShown`, a `SkyPair`) to the new ones over **`SKY_FADE_MS` (10 s)**, sky and space on one
  clock (space is the night sky under the weather, DECK_TOWER.md § Sky → space), smoothstepped in sRGB
  (`mixHex`, like the twilight blend). Owner, 2026-11-11: "fade over much longer".
- **`snapSky`** (`pan.busy`, the closed cover above, or the render carrying a weather tester pin tap — `DeckTowerPage` → `weatherPinTapped`): a world pan's per-frame blend, or a tapped pin's sky, is followed at once. It also
  cancels a fade in progress, so a pan started mid-fade jumps to the pan's blend.
- A fade repaints on a slow frame (`SKY_FADE_FRAME_MS`, 50 ms), since `apply` measures layout.
- ⚠️ **Only the backdrop and the footer's cast shadow fade.** Everything else that reads
  the sky takes the new colour at once: the iso scene's ground plane (`litWorld` → `ground`),
  `MobileTabScreen` `surfaceColor`, the cards page's `sky`, and the theme-colour meta tag.
  Fading those too would re-render the whole scene every step. The platform's shadow on the
  sky still follows the fade, because it is drawn **see-through** (`IsoPlatform` →
  `IsoShadow` `seeThrough`: translucent black tuned from `ground.color`), so it darkens
  whatever sky is on screen. Until 2026-11-15 it was an opaque fill in the new sky's shade,
  which showed as a wrong-coloured patch for the whole ten seconds.

### Behind the home

When the cover fades onto the home before the weather and counts are in:

- **The home's space** is the night sky under the weather (`pan.palette.space`), so the
  weather's arrival changes it. `HomeStage` `spaceFadeMs` eases it over `SKY_FADE_MS` (a CSS
  `background-color` transition) once the cover has opened, and 0 while it is still closed.
  The home's `--home-ground-shadow` tone still steps at once.
- **td's own sky** fades as always (§ The sky fade); it is hidden by the home until Enter.
- **"Loading your cards"** (`DeckTowerPage` → `loadingLabel`) waits on `towerHeld` (the cover
  OR the home), so it never paints over the home; an Enter before the count lands shows it on
  the tower.

## Auth on a cold start

The access token is held in memory only, so every cold start has to restore the session from
the httpOnly refresh cookie. Two things keep that off the cover's critical path
(TOKEN_EXPIRATION_IMPLEMENTATION.md § `src/AuthContext.tsx`):

- **One round trip.** `POST /api/auth/refresh` returns `{ user, token }`
  (`UserController.refresh`); `restoreSession` hands both to AuthContext, so there is no
  `GET /api/auth/me` after it. The refresh body carries the timezone, so `POST /api/auth/onLogin`
  is skipped too (`markTimezoneSent`).
- **Optimistic.** A device that has signed in before holds the last user in localStorage
  (`auth.cachedUser`, `src/utils/cachedUser.ts`). AuthContext adopts it at mount and ends
  `isLoading` at once; the restore runs in the background and replaces it. A failed restore
  clears the cache and sends the learner to `/login` with the session-expired notice, so a
  session that died while the app was closed shows the app briefly before the login screen.
  td's own requests made before the restore lands 401 if the access cookie has lapsed, and the
  fetch interceptor waits on the same shared rotation and retries them.

A first launch on a device (or after a logout, which clears the cache) still waits on the
refresh.

## Weather prefetch

`useWeatherPrefetch` (mounted app-wide by `App.tsx` → `AppPrefetch`, inside `AuthProvider`)
starts `GET /api/weather` as soon as `user?.id` is known and the per-device Weather effects
setting is on. On a cold start that overlaps the request with td's chunk download.
`useTowerWeather`'s first read calls `fetchWeatherShared(userId)`, which returns the same
request when one for that user started under `SHARE_MS` (60 s) ago. A failed request leaves
the share at once, so the next caller retries. Later refreshes (every 30 min) call
`fetchWeather` directly.

## Mastered count prefetch

Starts td's first per-language Mastered count read (the cards page's Mastered key) while td's chunk
is still downloading. The cover does **not** wait for this count: the launch's home stands on
the device's saved count instead (HOME_SCREEN.md § The saved count), which is a different
figure (all languages summed) refreshed by its own read, `useHomeMasteredCount`.

- `useMasteredCountsPrefetch(launchedOnTd())` (in `AppPrefetch`) calls
  `prefetchMasteredCounts(userId)` as soon as `user?.id` is known, on a launch that landed on
  `/` only.
- **One-shot**: `useMasteredCounts`'s first read (`refreshKey` 0 — td's cards page,
  `useCardLibrary`, mounted with td) **takes** it (`takeMasteredCountsPrefetch`, which clears
  it); every other read goes to the server, so a later reader (another world's cards page, a
  refresh) never gets the launch's answer. Unlike the weather's
  60 s share, because a Mastered count changes as the learner studies.
- Keyed by the user id, dropped after `PREFETCH_MAX_AGE_MS` (30 s) untaken, and dropped at
  once on failure (the reader then fetches for itself).

## td chunk preload

`ProtectedRoute` renders nothing until auth has settled, so on a cold start td's code-split
chunk would start downloading only after the silent refresh. `App.tsx` calls
`preloadDeckTower()` at module load when `launchedOnTd()`, so the chunk downloads under the
cover alongside the refresh. The `/` route's `lazy` uses the same `loadDeckTower`
loader and finds the module already loaded. It also starts the home globe's lazy chunk
(`HomeGlobe`) and its static atlas (`globeData` → `loadGlobeData`, cached), since a launch onto
the home no longer holds the cover long enough for them to arrive behind it. A failed preload is dropped; the route's own
import retries and surfaces the error. A signed-out launch on `/` preloads too (the learner
lands on td after the sign-in).
