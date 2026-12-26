# Deck Tower

The Deck Tower (td) is the app's landing page at `/`. It draws the learner's **Learning**
deck — every card that is off cooldown right now, in all four utcm bands — as a stack of
flashcards standing on an isometric platform, in the art style of Nintendo/Paladin's
*Good Job!*. It is the footer's first tab, **Flashcards** (footer order: Flashcards · Lessons · Dictionary ·
Menu). The floor plate in front of the tower is a decorative LEARNING label: until
2026-12-13 tapping it switched the tower to a **Mastered** deck through a trap-door
transition; that switch was deleted (mastered cards are reached through the cards page's
Mastered filter key, § The cards page). The focus lever's shrink and grow come from one library of
tower shrinks and grows (§ Tower resizes). When the account has the reading or
writing goal on, a **world** for each lies beside the main one — swipe left or right to
dash there (§ Worlds). Tapping a Learning tower **studies it in place**: the camera dives
onto the top card and the flp is laid over it, without leaving the page (§ Studying the
tower) — this is the app's only flp. One page down from the platform is the
**cards page**: the world's whole card library, searchable and filterable, whose title row
takes over as the page header (§ Scrolling: two pages; § The cards page; data and components in
[CARD_LIBRARY.md](./CARD_LIBRARY.md)).

The drawing comes from the iso art framework,
[ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md). This doc covers only the page.

Sub-document: [TOWER_SNOW.md](./TOWER_SNOW.md): snow settling on the platform (floor, Learning
tower, lever, corner fixtures) on page entry, kept per device until a study, a sky drop, a
lever pull or a fixture tap clears it (the floor's melts after 6 h on a dry visit); the plate buried under
the floor's snow; the pawn wading and its channel; flakes falling in front of the platform.

Sub-document: [HINT_PAWN.md](./HINT_PAWN.md): the flp's **hint pawn**, a pawn on a tiny
platform in the world's colour, in the session's bottom-left corner, which speaks the front
card's hint (main and reading: a wrong-streak study tip after 3 misses in a row; writing
has no card hint since 2026-11-22). Arrives on a session's first hint, can be swiped
away for the rest of the td visit (`useHintPawnVisit`), and has a per-device switch in Settings.

Sub-document: [LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md): the **launch screen**, the app
shell's boot cover on every cold start (since 2026-11-14, [LOGIN_REWORK.md](./LOGIN_REWORK.md)
§ 1). A full-screen sky, worked out on the device with no API call: main's sky at the
device's time of day under the last weather the device saw (or, on a launch onto the home,
the home's night space), its stars at night, and the app's loader; it fades onto the
launch's page. On td, td holds it closed until the weather and the shown deck's count are in (`useHoldBootCover`), except on a launch that opens on the home screen, which holds nothing (LAUNCH_SCREEN.md § When it opens). While it is
up the footer is away, the scroller is locked, and td's opening grow, cooldown drops and
banking run wait. On a cold start that lands on td with a saved count, it fades onto the **home screen**.

Sub-document: [HOME_SCREEN.md](./HOME_SCREEN.md): the **home screen**, a stage of td standing
ABOVE the tower (td's own platform and pawn on td's sky, a title, a Dictionary key, "Swipe down
to enter"). The launch's cover (the home's space and stars) fades onto it on a cold start on `/`, at most once every 6 hours (HOME_SCREEN.md § The launch cooldown); a swipe down takes the
camera to the tower, and a fresh pull past the deck's top goes back up to it. Archived
2026-11-11, revived 2026-12-07 behind the launch screen (launch → home → td).

Sub-document: [FOCUS_MODE.md](./FOCUS_MODE.md) — the **focus lever** in each platform's
left floor corner on screen (`IsoLever`, `useFocusLever`, `useLeverMotion`; layout
`TOWER_LAYOUT.leverAt`, whose hatch is the pawns' second obstacle). It shows on the Learning
deck once the world holds 80 off-cooldown cards (or focus is on), and switches the world to a
daily cap of 30, or 15 on the writing world (`FOCUS_DAILY_CARDS[world]`). While focus is on, the world's ready counts — and so its Learning tower —
cover only today's remaining focus set.

Sub-document: [STUDY_GROUPS.md](./STUDY_GROUPS.md): **study groups**, live rooms of up to
6 learners whose card flips and swipes are mirrored in the space above the flp card. Only the circle
is built, with fake members for feature testers; the room server is design.

Parent: [UX_AND_NAVIGATION.md](./UX_AND_NAVIGATION.md) (sub-documents table).

## Status

- The route row is in `src/routes/routeMeta.ts` (`/`: `access: "any"`,
  `shell: "frame"`, `chrome: "tab"`, `footerTab: "deck"`). The
  component is in `src/routes/registry.ts`. The tab is the `deck` row of `TABS` in
  `src/components/MobileFooter.tsx`. acp (`/discover/sort/:language`) is footerless
  since 2026-12-14: its way out is the flp's gold exit plate (NodePage `backPlate`). A saved card's detail has no route: it is td's card view (§ "The card
  view"; the routed cdp `/flashcards/card/:id` was deleted 2026-11-23).
- There is no Settings gear on td: Settings is a tab of the `AccountSheet` the avatar
  raises (the `/settings` route remains).
- The page renders in a non-scrolling `MobileTabScreen` (title "Deck"). It wears the
  floating **slab** footer (§ Footer) — the app's only footer since 2026-11-16; the
  scene stands above the slab and the sky runs on under it.

## Layers

| Layer | File | Role |
|---|---|---|
| Page | `src/features/deckTower/DeckTowerPage.tsx` → `DeckTowerPage` | Picks the shown worlds, reads their counts, fits the viewBox to the world on screen (`scene` memo), runs one build-up per world (always at full height now) and the corner fixtures' grow-in, handles the world swipe and the scroll height shared across worlds, inside `MobileTabScreen` — whose header has no title (§ No title) and is lifted above the scroller (`wrapHeader`) so its controls are tappable |
| Shared logic | `src/hooks/useScrollEdgeBand.ts` → `useScrollEdgeBand`, `ScrollEdgeBand.takeOver` | What each end of td's two page scrollers does — the drawn rubber band (tower top, cards bottom) or the page boundary the pager follows (tower bottom, cards top) — and the home's top (§ Scrolling: two pages) |
| Shared utility | `src/utils/wheelInput.ts` → `createWheelGestureReader`, `isNotchedWheel`, `wheelPushPx` | What a wheel stream means — where one gesture ends and the next begins, when it has turned into momentum, mouse wheel vs trackpad — read the same way by the ends and the pull home. Tested: `src/__tests__/wheelGesture.test.ts` |
| Page view | `src/features/deckTower/DeckTowerPlatform.tsx` → `DeckTowerPlatform`, `STARTLE_AT_CARDS` | The platform in one world's colours, with its tower, pawn(s) (depth-sorted, `pawnDepthRanks`), floor plate |
| Page constants | `src/features/deckTower/towerPlatforms.ts` → `TOWER_LAYOUT`, `TowerPlatformLayout`, `FLOOR_Z`, `GROUND_Z` | The platform and the layout on it (the same in every world) |
| Page constants | `src/features/deckTower/towerWorlds.ts` → `TOWER_WORLDS`, `WORLD_ORDER`, `TowerWorld` | The worlds: name, sky, night sky, platform tone, floor and ground surfaces (§ Worlds) |
| Page logic | `src/features/deckTower/useWorldPan.ts` → `useWorldPan`, `WorldPanView` | The camera dash between worlds: which world is drawn, the scene's slide, speed-line strength, the blending palette (§ Worlds → The pan) |
| Page | `src/features/deckTower/SpeedLines.tsx` → `SpeedLines`; `src/features/deckTower/WorldDots.tsx` → `WorldDots` | The dash's streaks; the bottom-centre world dots (which world is on screen; a tap pans there) |
| Page logic | `src/features/deckTower/useBuildProgress.ts` → `useBuildProgress`, `buildTimeline` | A tower's build-up, 0 → 1 (or straight to 1 when `animate` is false — every caller passes false since 2026-11-09, so no tower builds up) |
| Page | `src/features/deckTower/DeckTowerAvatar.tsx` → `DeckTowerAvatar` (skin: `src/minutePoints/dailyBanking/BankingAvatarButton.tsx` → `BankingAvatarButton` over `src/components/HeaderAvatarButton.tsx` → `HeaderAvatarButton`, whose only skin is a floating plate — `src/theme/floatingPlate.ts` → `floatingPlateSx`, td's menu-row skin, on the blue MID face — the size of the AccountSheet's avatar square (`ACCOUNT_AVATAR_PX` 48, `ACCOUNT_AVATAR_RADIUS_PX` 15, shared with `src/pages/account/AccountPane.tsx`), its cast shadow darkened by `TowerLight.nightShare`) | The learner's profile picture at the header row's left edge (`headerLeadingContent`, where the title was; moved from the far-right corner 2026-12-22); a tap raises the `AccountSheet` (`src/pages/AccountSheet.tsx`). It is the daily banking run's ember destination (§ Daily banking) |
| Page | `src/features/deckTower/GuestBanner.tsx` → `GuestBanner` (button: `src/components/guest/CreateAccountButton.tsx`) | A GUEST account's permanent notice under the header row, in the header layer (`header-controls`), with a gold Create account button to `/login`; renders nothing for an account ([GUEST_MODE.md](./GUEST_MODE.md) § 5) |
| Page | `src/features/deckTower/TowerMenuRow.tsx` → `TowerMenuRow`, `TowerMenuItem`; `DeckTowerPage` → `menuItems`, `towerExit` | The menu row under the header: equal wide keycaps across the screen (Add Cards, Word Map, Community) (§ The menu row) |
| Page | `src/features/deckTower/TowerMenuToggle.tsx` → `TowerMenuToggle`; `useTowerMenuShown.ts`; `towerMenuShared.ts` | The header's menu toggle, a bare glyph at the screen's horizontal centre: tucks the menu row into itself and shoots it back out; carries hidden keys' notification dots (§ The menu row) |
| Page | `src/minutePoints/dailyBanking/DailyBankingContext.tsx` → `DailyBankingProvider`, `DailyBankingOptOut`; `BankingEmbers.tsx` → `BankingEmbers`; `src/features/deckTower/BankingAlwaysPlayToggle.tsx` → `BankingAlwaysPlayToggle` | The once-per-streak-day banking run in td's header, and its feature-tester chip row (§ Daily banking) |
| Page logic | `src/features/deckTower/timeOfDay.ts` → `towerLight`, `litWorld`, `phaseSky`, `NIGHT_SKY`, `PHASE_STARS`; `src/timeOfDay/wash.ts` → `PHASE_LIGHT`, `phaseWash`; `useTimeOfDay.ts` → `useTimeOfDay`; the shared clock `src/timeOfDay/` → `dayPhase.ts` (`timeOfDayAt`), `sunTimes.ts` (`deviceLocation`, `sunDay`), `tzCoordinates.ts` (`TZ_COORDINATES`, generated by `scripts/generate-tz-coordinates.mjs`), `useDayClock.ts` (`useDayClock`, `TimeOfDayOverride`) | The time of day: day / night blended across the learner's real sunrise and sunset, each world's sky at that hour, and the wash over everything drawn on it (§ Time of day) |
| Page | `src/features/deckTower/TimeOfDayToggle.tsx` → `TimeOfDayToggle`; `TesterCycleChip.tsx` → `TesterCycleChip`; `TesterChipRow.tsx` → `TesterChipRow`, `TesterChipOption`; `TesterSharedRow.tsx` → `TesterSharedRow`, `useTesterInline`; `testerChipStyle.ts` → `testerChipSx`, `TESTER_ROW_SX`, `TESTER_GROUP_SX` | The feature-tester cycle chip that pins a phase (§ Time of day → "Tester toggle"); `TesterCycleChip` is the one-chip multi-state toggle most tester settings use, `TesterChipRow` the one-chip-per-state row only Weather still uses; `TesterSharedRow` puts short groups on one row (§ Feature-tester rows) |
| Page logic | `src/features/deckTower/towerWeather.ts` → `weatherEffect`, `isEffectless`, `weatherCloudCount`, `PARTLY_CLOUDY_CLOUDS`, `pinnedWeather`, `WEATHER_PINS`, `WEATHER_FAMILY_DEFAULT_PIN`, `parseWeatherOverride`, `WeatherOverride`; `useTowerWeather.ts` → `useTowerWeather`; setting: `src/hooks/useWeatherEffectsSetting.ts` → `useWeatherEffectsSetting`, `useWeatherEffectsEnabled` | The learner's real weather over the sky: the particles to draw, how many clouds fly (partly cloudy only), the fetch, the per-device Settings switch and its location flow (§ Weather) |
| Page | `src/features/deckTower/TowerFogSpill.tsx` → `TowerFogSpill` | The fog carried on over the cards page's top, past the platform line (§ Weather → "The fog spills onto the cards page") |
| Page | `src/features/deckTower/WeatherLayer.tsx` → `WeatherLayer`; `WeatherToggle.tsx` → `WeatherToggle`; `LightningStrikeChips.tsx`; `useLightningFlashes.ts`; `towerLightning.ts` | Rain / snow / the lightning flash inside SpaceBackdrop (fog is `iso/IsoFog.tsx`, over the platform; snow in front of the platform and settled snow are [TOWER_SNOW.md](./TOWER_SNOW.md)); the feature-tester chip rows that pin one WMO look (family + variant); the lightning clock and its platform strikes, with their tester chips (§ Weather) |
| Server | `server/routes/weatherRoutes.ts`, `server/controllers/WeatherController.ts` → `getWeather`, `server/services/WeatherService.ts` → `WeatherService`; `server/contracts/weatherCodes.ts` → `weatherFromWmoCode` (shared with the tester pins); `server/utils/geohashCenter.ts` → `geohashCenter`; `ArenaDAL.getGeoCell`; contract `server/contracts/wire.ts` → `WeatherKind`, `WeatherNow`, `WeatherResponse` | `GET /api/weather`: the stored geoCell's current weather from Open-Meteo, cached per cell (§ Weather → "Server") |
| Page | `src/features/deckTower/ForcedBreakPicker.tsx` → `ForcedBreakPicker` | The feature-tester "Game:" cycle chip that pins a world's breaks to one game, opening the visit on one (§ Forced game breaks) |
| Page | `src/features/deckTower/SpaceBackdrop.tsx` → `SpaceBackdrop`, `SpaceBand` | The screen-space sky behind the scene, in the world's colour, which darkens into starry space as a tall tower is climbed (§ Sky → space) |
| Page | `src/features/deckTower/StarField.tsx` → `StarField`, `STAR_LAYERS`, `starLayerTransform` | The tiled star field, inside SpaceBackdrop; also acp's night sky (docs/SORT_CARDS_REQUIREMENTS.md § 4.9) |
| Page | `src/features/deckTower/ShootingStars.tsx` → `ShootingStars`; `ShootingStarChip.tsx` → `ShootingStarChip` | Night's occasional meteor bursts, inside SpaceBackdrop (§ Time of day → "Shooting stars"); also acp's night sky. The chip is the feature-tester trigger (§ Feature-tester rows) |
| Page logic | `src/features/deckTower/towerAurora.ts` → `useTowerAurora`, `auroraStrength`, `useAuroraGlowWash`, `auroraCanRoll`, `auroraShowing`, `AURORA_WORLD`, `AURORA_CHANCE`, `AURORA_COLORS`, `AURORA_GLOW`, `AURORA_BAND`; `useTowerWeather.ts` → `settled`; `useWorldPan.ts` → `WorldPalette.aurora`; `DeckTowerPage` → `aurora`, `auroraOf`, `auroraUp`, `observedWeatherFx`, `dayLight`, `light` | The reading world's rare aurora: the once-per-visit 1% roll, its strength per world (night's share, blended through a pan), and its glow over the scene's wash (§ Time of day → "Aurora") |
| Page | `src/features/deckTower/AuroraLayer.tsx` → `AuroraLayer`; `AuroraToggle.tsx` → `AuroraToggle`; `SpaceBackdrop` → `AURORA_FADE_TO` | The aurora's canvas curtains inside SpaceBackdrop, and the feature-tester Auto · On · Off chip row (§ Time of day → "Aurora") |
| Page | `src/features/deckTower/TapToStartHint.tsx` → `TapToStartHint`; `DeckTowerPage` → `startable`, `onStackTap`, `hintFit`, `TAP_HINT_FIT_CARDS` | The white "Tap to Start" + arrow painted on the sky, and the Learning stack's tap, which starts a study (§ Tap to Start) |
| Page logic | `src/features/deckTower/useTowerStudy.ts` → `useTowerStudy`, `slideCover`, `sessions` / `TowerStudySession` (the parked sessions), `PARKED_LOOP_FRESH_MS`; `towerCamera.ts` → `studyCameraView`, `easeDive`, `STUDY_CAMERA_HEIGHT`; `DeckTowerPage` → `onStackTap`, `climbedOut`, `sceneProj`, `StudySession` | Studying the tower in place: each visited world's flp session kept mounted (parked), the dive onto the top card, the count card sliding off and back on, the camera while studying, a spawn's sky drop, the climb back out and the reconcile (§ Studying the tower) |
| Page view | `src/features/deckTower/TowerCoverCard.tsx` → `TowerCoverCard`, `TowerCover` | The count card as its own layer over the session while it slides off the deck and back on (§ Studying the tower → "The count card") |
| Feature contract | `src/features/flashcards/FlashcardsLearnPage/flpTowerHost.ts` → `FlpTowerHost`; `FlashcardsLearnPage` `tower` prop; `TowerStudyHeader.tsx` | The flp running inside the tower page (§ Studying the tower → "The session") |
| Page logic | `useTowerStudy` → `platformOpacity`; `DeckTowerPlatform` `fadeOpacity` / `keepDeck` (IsoPlatform `fadeStyle` / `fadeChildren`) | The platform fading away under the cards on every dive (§ Studying the tower → "The platform fades") |
| Page view | `src/features/deckTower/TowerCardsPage.tsx` → `TowerCardsPage`, `TowerFilterKeys.tsx` → `TowerFilterKeys` (data: `src/features/flashcards/useCardLibrary.ts` → `useCardLibrary`, `toggleCardsFilter`, `activeCollection` — [CARD_LIBRARY.md](./CARD_LIBRARY.md); card: `src/components/MiniVocabCardGrid.tsx` `cardStock` → `MiniVocabCard` `stock`, the stock from `src/components/miniCardStock.ts` → `TOWER_CARD_STOCKS`, `sortCardStockSx`, `cardStockShadow`; the keycap from `src/components/FilterKeycaps.tsx`) | The cards page under the platform: the world's library with the Learning / Mastered filter keys, search + sort, the sticky title row, and the bottom padding that clears the up plate, which `DeckTowerPage` renders over it (§ The cards page) |
| Page logic | `src/features/deckTower/towerPager.ts` → `useTowerPager`, `pageCommits`, `settleMsFor`; `towerScroll.ts` → `platformScrollTop`, `heightAbovePlatform`, `towerSceneOf`, `TOWER_SECTION_CLASS`, `TOWER_SCENE_CLASS` | The two pages (tower and cards) and the pager moving between them, the header riding with the tower page (§ Scrolling: two pages); the platform LINE every tower-scroll calculation is measured from |
| Page logic | `server/contracts/flpReadiness.ts` → `flpUpcomingReady`, `FLP_UPCOMING_HORIZON_MS`; `src/hooks/useFlpReadyCounts.ts` → `pendingReleases`, `applyReleases`; `DeckTowerPage` → `releaseCooldowns`, `rereadOnReturn` | Cards coming off cooldown while the page is up, each dropped onto the tower as it does (§ Cooldown releases) |
| Page logic | `src/features/deckTower/towerHeightStore.ts` → `readTowerHeight`, `writeTowerHeight`; `DeckTowerPage` → `openedAtHeightFor`, `coreSettledCount` | Main's Learning tower opening at the height it last stood at (§ Opening at the last height) |
| Framework | `src/features/deckTower/iso/` | Every object, shadow and colour (see [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md)) |
| Page constants | `src/features/deckTower/towerDecks.ts` → `TOWER_DECKS`, `TowerDeckId`; `DeckTowerPage` → `LEARNING_PLATE`, `TOWER_PAWNS` | The two decks' names and bands: Learning on td's tower and its plate, Mastered on the home screen's tower; both on the cards page's filter keys |
| Page logic | `src/features/deckTower/towerModes.ts` → `TOWER_MODES`, `bandTotal`; `DeckTowerPage` → `learningCount` | The Learning deck's study mode — Mix only (§ Study mode) |
| Page logic | `src/features/deckTower/towerResizes.ts` → `TOWER_SHRINKS`, `TOWER_GROWS`, `CARD_SWEEP`, `GHOST_COLLAPSE`, `SKY_DROP`, `IMPACT_MS`; `useTowerResize.ts` → `useTowerResize`; `DeckTowerPage` → `startResize`, `resolveRecount` | The library of in-place tower shrinks and grows, and the per-world player the focus lever uses (§ Tower resizes) |
| Page logic | `src/features/deckTower/usePopUpMotion.ts` → `usePopUpMotion`, `useTween` | The floor fixture's rise / sink tweens (the focus lever's `useLeverMotion` builds on it) (§ Floor fixtures) |
| Data | `src/hooks/useFlpReadyCounts.ts` (once per bar: core, reading, writing; `GET /api/onDeck/flpReadyCounts`) + `src/features/flashcards/builtinCollections.ts` → `builtinCollectionCount` | Each world's figure, read through its own bar: the bar's cards that are OFF COOLDOWN (`flpReadyCountsByBand`, the flp's own readiness rule; the response is `{ counts, upcoming, focusOn }`), in all four utcm bands (`TOWER_MODES.mix.bands` summed by `bandTotal`). (td read `useMasteredCounts` for a Mastered tower too until 2026-12-13.) Two different **Learning** counts are on td on purpose: the tower's Learning deck is off-cooldown cards in all four bands, while the cards page's Learning filter key (and the Add Cards key's low test, § The menu row) counts cooling cards too and leaves out Mastered (`builtinCollectionCount({ kind: "learn-now" })`). Fetched on open; a card coming off cooldown while the page is up joins the tower as its own sky drop (§ Cooldown releases). The reading and writing figures are fetched even with the goal off (the same choice `useMasteredCounts` makes). The writing world's tower counts off-cooldown deck CHARACTERS (the writing deck, single characters of the learner's sorted words — WRITING_PRACTICE_REWORK.md § 3d), while its cards page's Mastered key counts sorted WORDS whose averaged writing bar is Mastered — different units, on purpose (owner, 2026-11-22) |

## The scene

The platform geometry lives in `towerPlatforms.ts` and the worlds' colours in
`towerWorlds.ts`; `DeckTowerPage` holds the sky bands and the framing;
`DeckTowerPlatform` draws the platform.

| Constant | What |
|---|---|
| `PLATFORM`, `PLATFORM_THICKNESS` (`towerPlatforms.ts`) | The platform: an 11×11 slab, corner radius 1.05 (0.9 until 2026-12-07), 1.5 thick, `floating` (a slow bob, see [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § Levitation). The same in every world |
| `GROUND_Z` (`towerPlatforms.ts`), `TowerWorld.ground` | The sky's plane, 1.6 below the slab's underside, which receives the platform's shadow (its colour is the world's sky) |
| `FLOOR_Z` (`towerPlatforms.ts`), `TowerWorld.floor` | The platform's top (z = 0). The stack and the pawns stand on it (its colour is the world's platform top) |
| `TowerPlatformLayout.card` | A portrait 4.8 × ~6.93 (`CARD_W` × `CARD_D`) footprint, centred on the platform. `CARD_D` is derived from the flp card's proportions (`FLP_CARD_ASPECT`, 295 : 426, `src/features/flashcards/constants.ts`) because the study camera lands the top card exactly on the flp card (§ Studying the tower); it was 6.6 until 2026-10-24. Its corner radius, `CARD_W × FLP_CARD_CORNER_RATIO` (= 0.45), is shared with the flp card the same way — the flp sets it as a width-proportional `--card-radius` (`FlashCardSection` → `flpCardRadiusCss`; docs/SHELF_REDESIGN.md D14) |
| `TowerPlatformLayout.pawnAt`, `.roam` | Where the pawn starts (front right of the tower), and where it wanders: the floor inside the rim, around the tower (the floor label is not an obstacle: the pawn steps up onto it — `DeckTowerPlatform` → `pawnSteps`, `IsoPawn` `steps`). The obstacles are listed back-to-front; `DeckTowerPlatform` keeps `pawnDepthRanks` in state and slots each pawn into the keyed children just before the first obstacle it stands behind (`depthRankAmong` — not a count of those it is in front of, which put a pawn on the tower's back-left in front of the tower because it was past the lever, then at the back-right corner), so it walks behind the tower rather than over it. The order follows the camera (`backToFront`): on the study dive, once the camera is over a face of the tower, what stands past that face — the lever, a pawn — goes behind the tower, whose top now hides the floor round its foot (ISO_ART_FRAMEWORK.md § IsoPawn → "Depth sorting") |
| `STARTLE_AT_CARDS` (`DeckTowerPlatform.tsx`) | 50. When the build-up puts this many cards on a tower, its pawn is startled: it looks up, leaps away from the tower and a `!` pops over its head, stares up for a few seconds, then goes back to wandering (`IsoPawn` `startled`, `startledBy={layout.card}`). Decks under 50 never trigger it, and neither does a tower that is already at 50+ when the pawn first sees it: arriving in such a world (the remounted pawn was not watching it grow) or loading the page with one (the count reads 0 while it loads, so `DeckTowerPlatform`'s `towerCountKnown` holds `startled` at `null` until it lands, and `usePawnMotion` takes the first known value as a baseline, not a rise). Only a grow past 50 counts: a resize's sky drop landing |
| <a id="tapping-a-pawn"></a>**Tapping a pawn**: `IsoPawn` `tappable`, `onTap`, `headRef` (`DeckTowerPlatform` → `renderPawn`, `onPawnTap`, `headRefFor`); `src/features/deckTower/pawnOuch/` → `usePawnOuch`, `PawnOuchOverlay`, `PawnOuchBubble`, `ouchLines.ts` → `OUCH_LINES` | The pawn flinches on the spot and says one of the flp hint pawn's "ouch" lines, the same bag and the same rules (owner, 2026-12-14: "share the same dialogue options as the flp pawn"; HINT_PAWN.md § "Tap reactions"). The bubble is HTML, portaled to the phone frame (`dialogContainer`, z 90) by `PawnOuchOverlay`, which reads the head circle's screen box each frame (`headRef`) so it follows the pawn. One bubble at a time across the worlds' pawns (`ouchPawn`); a tap mid edge hop or mid startle leap is ignored (`"none"`); the bubble is hushed while the platform fades for a study. Until 2026-12-14 a tap popped a `!` and threw the pawn into a jump, and a tap over the tower's top threw it onto the deck (the **summit**); both were removed with every pawn jump and fall (ISO_ART_FRAMEWORK.md § IsoPawn → "Tap") |
| `CLOUD_BAND_CARDS` | Clouds (`IsoCloud`, `useCloudDrifts`) are **weather, not altitude**: they fly only under **partly cloudy** (WMO 2; `towerWeather.ts` → `weatherCloudCount`; § Weather), in every world, whatever the card count. Rain, snow, storm, fog and **overcast** draw no clouds, by design (overcast's grey sky is the cloud sheet). They drift slowly (about a minute per crossing) past the tower's four sides, their bases at the height of cards 150–200 (card k's underside is (k − 1) · `CARD_THICKNESS` up). Up to `PARTLY_CLOUDY_CLOUDS` (4) may be in the sky at once, whatever the cloud cover, with 4–14 s gaps between drifts. Every cloud traverses in from off screen; none spawns mid-sky when cloudy weather starts (the one exception is a weather tester pin tap, § Weather → "Tester toggle"), and the slots' first drifts are staggered by ordinary 4–14 s gaps, so the band fills one cloud at a time (cloudy is the commonest weather, so it stays unobtrusive). A deck that stops inside the band lowers its top to `SKY_CEILING_ABOVE_TOP` (3 units) over its settled top (`skyBand`), so they drift by the tower and not empty sky; a deck under 150 keeps the whole band, above the framed scene and so out of sight. Back-side clouds are drawn first (before the stack, which hides them) and front-side clouds last, after the pawn's depth-sorted layers. They sit inside `IsoPlatform`, so they ride its 0.35-unit bob. Within each side they are sorted with `sortCloudsBackToFront`. Under reduced motion they still show, parked and still. **The red balloon:** each drift has a 1-in-100 chance (`BALLOON_CHANCE`) of being a red balloon instead (`IsoBalloon`; ISO_ART_FRAMEWORK.md § IsoBalloon). It takes the cloud's slot and path but flies lower, its body's bottom at cards 110–140 (`BALLOON_BAND_CARDS`, lowered by `skyBand` like the clouds'). Feature testers can send one across on demand (`BalloonSpawnChip`, § Feature-tester rows). Each cloud casts a glaze shadow on the floor and the ground just off the point below it (`IsoCloudShadow`, drawn by `SkyTraffic.tsx` → `SkyTrafficCloudShadows` through `DeckTowerPlatform`'s `cloudShadows` prop; ISO_ART_FRAMEWORK.md § IsoCloud → Shadow). Clouds and wind are scheduled and drawn by `SkyTraffic.tsx` (`SkyTrafficSource` runs both schedulers and publishes into a small store, `skyTrafficStore.ts`; the memoised `SkyTrafficLayer side="behind"|"front"` subscribes and draws one side), so a crossing starting or ending re-renders only those two layers, never the page |
| `WIND_BAND_CARDS`, `WIND_GUSTS_MAX` | Wind gusts (`IsoWind`, `useWindGusts`) sweep past the tower's four sides with their baselines at the height of cards 350–400, in the empty sky between the clouds and space. A gust is two or three straight white streaks, the main one ending in a curl. It draws on head-first, then erases tail-first, over about 1.5–2.3 s. Up to 2 play at once, with 1–4 s gaps. Wind starts when the 350th card is on the tower (a sky drop counts from its impact), so a deck under 350 never has wind; a deck short of 400 lowers the band's top the same way as the clouds' (`skyBand`). Back-side gusts are drawn after the back-side clouds, front-side gusts before the front-side clouds. Under reduced motion there is no wind |
| `SPACE_BAND_CARDS` | 450–650. Over this height band the sky darkens into space and stars fade in (§ Sky → space) |
| `TowerPlatformLayout.notebook`, `.notebookRoam` | The Writing Notebook's paper stack (writing world only, § The notebook stack): a 1.2 × 1.55 portrait footprint in the floor's RIGHT corner on screen (high x, low y — the lever's corner mirrored), 1.45 units off the tower's right face so the pawn still passes between them. `notebookRoam` is `roam` with the stack appended as obstacle 2; `DeckTowerPlatform` uses it only on a platform that draws the stack |
| `TowerPlatformLayout.labelPlate` | The deck's floor plate in front of the stack (a decorative label, `role="img"`) |
| `TOWER_DECKS` (`towerDecks.ts`) | Each deck's name (on the plate) and its `band` (the plate's fill), the same in every world (td's tower is always Learning; Mastered stands on the home screen's tower and paints the cards page's Mastered key): `RAMP[LEARNING_HUE].mid` (`yelM`) for Learning, `RAMP[MASTERY_BAR_HUES.core].mid` (`bluM`) for Mastered — the `mid` tier, because the pale `surface` tier washes out. The cards themselves are plain card stock in both decks |
| `FALL_CLEARANCE` | Extra world units a falling tower drops past the screen's bottom edge (the scene memo's `fallDistance`) |

There is no carpet (the kit's `IsoCarpet` was deleted on 2026-11-08).

The stack's `count` is the shown deck's figure on that world's bar (Learning on open).
The clouds, wind and sky → space follow the tower of the world on screen; none
start while the camera dashes between worlds (the ones already out finish crossing). The deck's name
(`TOWER_DECKS[…].label`) is printed twice: across the top card's coloured head band
(`TOWER_DECKS[…].band`, DeckTowerPlatform `stack.label` / `stack.bandColor`, carried by the
study cover card too — TowerCoverCard `deck`; restored 2026-10-24 after a short stretch as
bare card stock), and on the label plate, an `IsoFloorLabel` on the floor in front of the stack (centred on the card but narrower — `LABEL_PLATE_W` in towerPlatforms.ts,
between its front-left face and the platform edge), raised slightly off the floor as a thin
slab (`IsoFloorLabel` `raised` 1, `DeckTowerPlatform` → `PLATE_RAISED`). It is decorative
(`role="img"`, no taps): until 2026-12-13 it was a push button that switched the tower to a
Mastered deck. It is part of the floor: it is passed to `IsoPlatform` as a floor decal,
outside the pawn's depth sort, and the pawn steps up onto it (`IsoPawn` `steps`). The floor
plate keeps the deck named when a tall tower's top card is scrolled off screen.

**Fixed scale, scroll instead of zoom.** Cards keep a fixed thickness, so a big deck is
far taller than the screen. The page never zooms out to fit it:

- **Width sets the scale.** The viewBox is as wide as the platform (plus padding) and
  the svg is always the full width, so the scale depends only on the platform. The
  viewBox is centred on the platform's own centre; the shadow is ignored, because it
  slides off down-right with the light and would push the platform left of centre.
- **Height follows the tower on screen.** The viewBox runs from the settled tower's top
  in the world on screen (plus `TOP_HEADROOM`, 9 units, so the top card clears the header
  and title) down to the platform shadow's lowest point plus `BOTTOM_MARGIN` (1.2 units, ≈24 viewBox px — raised from 0.4 on 2026-11-04 to leave sky for the bottom cues).
  The svg takes that aspect ratio (`style.aspectRatio`). It is fitted to the settled
  tower, so nothing reflows mid-animation: it refits once, when the bar's counts
  arrive (until then it fits as 0 cards), and on arriving in another world. The memo is
  keyed on that tower's count — the TALLER of a resize's two heights while one plays.
- **Cards' imprint.** The floor under the stack always carries an imprint of its cards,
  printed "0 cards" (`IsoCardImprint`, a floor decal before the plate; see
  [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § IsoCardImprint). The stack covers it; an
  empty deck or a collapse to 0 shows it already there. It is not a shadow, so it has no light offset. It is hidden while the deck's
  count is still loading (that reads as 0): `DeckTowerPlatform` `showImprint`, set by
  `DeckTowerPage` from `towerCounts`. Code: `DeckTowerPlatform.tsx` →
  `DeckTowerPlatform` (`decals`).
- **Build-up pace (dormant).** No tower builds up any more: since 2026-10-24 main opens at
  its last height (§ Opening at the last height), so every `useBuildProgress` caller passes
  `animate` false. The timeline is kept for now:
  `buildTimeline` (driven by `useBuildProgress`) has two phases:
  - **Cruise:** a steady `BUILD_CARDS_PER_SECOND` (40), so every deck rises at the same
    speed and the duration scales with the deck.
  - **Settle:** the last `BUILD_DECEL_CARDS` (60) cards decelerate on a power-
    `BUILD_DECEL_POWER` (3, cubic) ease-out to a stop — it brakes hard, then crawls over
    the last few cards. It is timed to start at the cruising speed (settle time =
    power × cards ÷ speed = 4.5 s), so there is no lurch where the phases meet. A deck
    smaller than 60 decelerates the whole way.

  581 cards take about 17.5 s. The build-up is skipped under `prefers-reduced-motion`.
- **Scrolling.** The svg sits in `deck-tower-page__scroller`, the page's one vertical
  scroll surface (`touch-action: pan-y`). It runs from the **top of the screen**, over
  the header, to the screen's **bottom** edge, so a tall tower climbs over the header and
  off the top of the screen. Its last `SLAB_FOOTER_TOTAL_HEIGHT` (the slab footer's
  footprint, § Footer) are a spacer under the footer (`deck-tower-page__footer-spacer`, measured into px as `footerPx` /
  `footerSpacerPx`, since the height is a `calc` with the safe area), so a tower scrolled
  to the bottom rests its platform on the slab's top. The band is **not clipped** (it was,
  by a `footerBand` `clip-path`, until 2026-10-27): the slab floats, so a tall tower
  scrolling down passes behind it and shows in the gaps beside and below it. Scroll maths that means "what the learner
  sees" uses the view above the spacer (`startResize` → `viewH`). This works because the stage is
  deliberately *unpositioned*: the scroller's containing block is `MobileTabScreen`'s
  full-screen `ScreenRoot`, which also lets it escape the clipping of the
  overflow-hidden (but unpositioned) `ScrollArea`. The cost: the header's controls
  are covered and not tappable on this page. Its scrollbar is hidden (`scrollbarWidth: none` +
  `::-webkit-scrollbar`), the same pattern as `GamesBelt`. The scene is pinned to the bottom with
  `marginTop: auto`, so a short tower sits on the footer with sky above it. (Not
  `justify-content: flex-end`, which would push overflow past the top, where a scroll
  container cannot reach.) The scene and the footer spacer sit in a **tower section**
  (`TOWER_SECTION_CLASS`, at least a screen tall — the `marginTop: auto` pin works inside
  it), which is the whole of this scroller's content: it is page 0 of td's pager, and the
  **cards page** is page 1, its own scroller (§ Scrolling: two pages). The scroll's end is the
  **platform line** (`towerScroll.ts` → `platformScrollTop`, the scrollTop that rests the tower
  section's bottom on the screen's). The page opens on it. A refit within a world (its count
  arriving) re-snaps to it; arriving in another world keeps the height of the
  world left (§ Worlds → "Scroll height").
- **No title.** The page header draws no title (owner, 2026-12-22: `MobileTabScreen`
  `title=""`, for which `PageHeader` renders no title node); its row carries only the menu
  toggle, the flame and the avatar (on the left, `headerLeadingContent`). Until then it showed the world on screen's
  `TowerWorld.title` ("Flashcards", "Reading" or "Writing") in white. The header is lifted above the
  scroller (`wrapHeader`, `z-index: 2` over the scroller's 1), so the
  minute-points flame and the profile picture (`DeckTowerAvatar`) are tappable; the trade-off is that a drag starting
  on the header strip does not scroll the tower. A tall tower scrolls up behind it.
- **Status-bar band.** The scroller runs up under the clock, where iOS Safari draws its
  own scroll-edge effect, tinted with `theme-color`. Left at the paper default, it showed
  as a white fade over the sky and the top of a tall tower. The page claims the shown
  world's sky (`useThemeColor(light.skyOf(…))`, `src/hooks/useThemeColor.ts`), so the
  tint matches the sky. It follows the world and the time of day, not the sky → space
  darkening, so high up a tall tower the band can still read lighter than space.
  That covers a Safari TAB only. In the **home-screen app** the fade (an overlay that remains) takes its tint from
  `body`'s background, so on mobile `body` follows the same claim through `--surface-ground`
  (`ThemeContext.tsx` → `MuiCssBaseline`; `useThemeColor.ts` → `applyTopClaim`; device probes, 2026-10-30, [IOS_STATUS_BAR_BUG.md](./IOS_STATUS_BAR_BUG.md)
  round 8). The claim also sets `documentElement`'s `color-scheme` to `dark` on night skies
  (`useThemeColor.ts` → `schemeFor`). That was an earlier attempt at this fade and did not
  affect it; its effect on the clock glyphs is untested.
- **Shadow.** It is fitted (above), so the platform's shadow ends above the footer
  spacer rather than running under the slab.

## Footer

The page wears the **slab** footer, the floating nav bar from the Tower Style design
(`.sx-flp .ft`, frames T1–T4). It began as td's own footer, spread to the Dictionary,
the vet cdp, acp and Lessons (Oct–Nov 2026, without a cast shadow or wash), and on
**2026-11-16 became the app's only footer**: the flat `bar` the other routes wore
(Reader, Arena, the flagged-off Community / Study Challenge pages) was deleted along
with routeMeta's `footerStyle` field. The Menu tab's popover
(`src/components/menuPopover/MenuPopover.tsx`, docs/NAVIGATION.md § 3) is cut from the
same card stock as the slab. Every slab colour is written `footerVar(<key>, <card colour>)`
(`src/theme/footerChrome.ts`): unset on the Light theme, so the slab is the card stock below
on every page; the **Dark theme** sets them (the design's night slate) on every
page — dormant since 2026-12-14: the Settings theme picker was removed and Dark delisted
from `ThemeContext` → `availableThemes`, so every device runs Light; the Dark paths stay in code
for a one-line revert. The footer **never follows the time of day** (it read the Tier 2 clock until 2026-11-15
and turned slate at night over the Dictionary).

- **Every footer route.** Any routeMeta row with a `footerTab` shows the slab. Leaving
  for a footerless route, it slides out (the presenter keeps the last tab lit while it
  goes) by `SLAB_FOOTER_HIDDEN_OFFSET` — its footprint plus its cast shadow.
- **Shape** (`SlabFooter` in `src/components/MobileFooter.tsx`). A slab 64px tall, 16px in
  from each side and `SLAB_FOOTER_BOTTOM` (`max(26px, safe-area inset)`) off the bottom,
  radius `CARD_SURFACE_RADIUS` (15, the app's card radius — it was 22 until 2026-11-08), one equal column per tab with 6px padding (`SlabFooterFace` →
  `grid-auto-flow: column` + `grid-auto-columns: 1fr`, so the slab rebalances if a tab is
  ever flagged off). It does not bob (the design's `lev`
  float was left out on purpose).
- **Flashcard colours.** It is cut from the same stock as the tower's cards (`ISO.card`):
  `COLORS.cardFace` top, standing on a 6px lip in `COLORS.cardWall` (the card's shaded
  right wall — the token was added for this and `ISO.card.right` / `ISO.leverBase.right`
  now read it). The lip is **diagonal** (since 2026-11-08, `slabLipShadow`): the face's
  outline stepped 1px along (1, 1), so the wall shows below *and* to the right, like td's
  filter keys and the mini cards' card stock (`src/components/miniCardStock.ts` → `panelWall`), and the face's
  perimeter has the same hairline **rounded edge** (`src/theme/roundedEdge.ts`: a 0.5px fillet
  half-way between the face and wall colours, a 1px rim light on the top-left edge — mixed
  with CSS `color-mix` so the Dark theme's slate carries through). The active tab is marked by ONE sliding selector (`SlabFooterSelector`) rather than a per-tab background: a FLAT rounded rectangle in `COLORS.cardBeige` (the card's face panel, `ISO.cardPanel`) with a 1px outline in `footerVar("outline", COLORS.border)`, radius 11 (`SLAB_KEY_RADIUS`: the concentric 15 − 6px padding = 9, plus 2). It sits absolutely in the face's padding box, one `1fr` column wide, and moves by `translateX(index × 100%)` with a 280ms transform transition (`SLAB_SELECTOR_SLIDE`; none under `prefers-reduced-motion`), so switching between two slab routes slides it from the old cell to the new one — the footer is mounted once by `FooterPresenter`, so it survives the navigation. The slide starts **on the tap, not when the page arrives**: React Router v7 runs navigations as React transitions, so while a lazy route chunk loads or the page mounts, the location (and `activePage`) still reads the old tab. A tap therefore records the tab it is heading to (`pendingTab`, an urgent state update tagged with the current `location.key`), and the selector and tab ink follow `displayedTab` = that record while the location is unchanged, else `activePage`. Menu records nothing (it opens the popover). It has no side face or rounded edge: until 2026-11-10 it was a keycap with a 3px inset diagonal `cardWall` lip, which was dropped for the app's plain selected-rectangle look. Tabs, left to right, are a filled Material Symbol (`stacks` Deck,
  `school` Lessons, `translate` Dictionary, `apps` Menu; 22px, weight 500) over an 11px/600 label, `textSecondary` idle and
  `onSurface` active.
- **Not lit by the wash** (since 2026-10-30). From 2026-10-25 the slab's face was drawn
  through the study layer's SVG `feColorMatrix` wash filter (`--footer-slab-filter`); that
  filter was cut app-wide because WebKit rasterises an SVG `url()` filter on HTML on the
  CPU, re-filtering on every repaint (§ Studying the tower → "Tap responsiveness"). The
  slab keeps its two layers — `SlabFooter` (outer: position + the cast shadow on the sky)
  and `SlabFooterFace` (inner: card colours, lip, tabs) — and is drawn in the card stock
  as is, at every hour.
- **Cast shadow.** A `10px 10px` hard shadow (`SLAB_CAST_PX` = the 6px lip + a 4px reach, along the lip's (1, 1) diagonal — the filter keys' and card stock's rule; it was the design's steeper `10px 16px` until 2026-11-08), as dark as
  the sky darkened one iso step (`shadeHex(sky, 0.1)`) but painted as a TRANSLUCENT black of
  that depth (`translucentShadow`), so it darkens whatever passes under the slab — the cards
  page included — rather than covering it with a sky-coloured patch. The sky changes every
  scroll frame as a tall tower climbs into space, and the footer is rendered outside the
  page, so the colour travels as a CSS custom property on the document root
  (`--footer-slab-cast-shadow`): `SpaceBackdrop`'s `apply` writes it with
  `setFooterCastShadow` (`src/components/footerCastShadow.ts`) and clears it on unmount.
  Unset, the slab casts nothing.
- **Layout around it.** `SLAB_FOOTER_TOTAL_HEIGHT` (screen edge → slab top; the cast shadow
  is excluded and may fall over the scene) is the scroller's bottom spacer and the bottom cue row's floor (`WorldDots`, `CardsCue`). The backdrop and `SpeedLines` run
  to the screen's bottom. A study still hides the footer with `useHideFooter`.

Code: `src/components/MobileFooter.tsx` → `SlabFooter`, `SlabFooterFace`, `SlabFooterSelector`, `SlabFooterItem`,
`SLAB_FOOTER_*`; `src/components/footerCastShadow.ts`; `src/components/FooterPresenter.tsx`
→ `HIDDEN_OFFSET`; `src/routes/routeMeta.ts` → `footerTab`; `src/features/deckTower/SpaceBackdrop.tsx` → `apply`;
`src/features/deckTower/DeckTowerPage.tsx` → `footerSpacerRef`; `src/theme/colors.ts` →
`cardWall`.

## Worlds

`towerWorlds.ts`, `useWorldPan.ts`, `SpeedLines.tsx`, `WorldDots.tsx`,
`DeckTowerPage.tsx`.

| World | Id (`MasteryWorldId`) | Title | Sky (day) | Platform | Lever knob | Shown when |
|---|---|---|---|---|---|---|
| Main | `core` | Flashcards | `bluMk` (clear; turned by the weather) | `gld` | `redMk` | Always |
| Reading | `reading` | Reading | `grnSky` | `pnk` | `redMk` | `users.readingGoal` |
| Writing | `writing` | Writing | `pnkSky` | `bluCorn` | `redMk` | `users.writingGoal` |

The lever knob turns `grnMk` in every world while that world's focus mode is on
(`TowerWorld.leverKnobFocus`; [FOCUS_MODE.md](./FOCUS_MODE.md) § 5).

Side by side, left to right (`WORLD_ORDER`): **reading ← main → writing**. One world is on
screen at a time: the same platform and layout (`TOWER_LAYOUT`) in that world's colours.
A world whose goal is off is skipped, and if it goes off while it is on screen the page falls back to main.

- **Coming back to the same world.** The page opens on the world its route state names
  (`{ towerWorld }`, `DeckTowerPage` → `readTowerWorldState`). A launched page's arrow pushes
  `/` with that state (`NOTEBOOK_EXIT`, `towerExit(world)`). A browser-owned Back — the iOS/Android
  edge swipe, the browser back button, Android system back — is a `POP` to td's own earlier
  entry instead, so td keeps that entry naming the world on screen: `useRememberTowerWorld`
  writes the chosen world (`pan.world`) into `history.state.usr.towerWorld` with
  `window.history.replaceState` (not a router navigation) whenever it changes. Any back path
  therefore reopens on the world it was left from (BACK_NAVIGATION.md § 2.1 Rule 1). The
  swipe cannot play the arrow's circle close; the destination just appears.

- **Colours.** Each world has its own sky and platform hue (table above, all from the
  framework — the DAY look; night is reading's and writing's own `nightSky` or main's derived turn, § Time of day); they are NOT the bars' `MASTERY_BAR_HUES` (writing's sky is cherry-blossom pink, not its
  bar's purple). Reading's `grnSky` and `pnk` and writing's `pnkSky` and `bluCorn` are single-tier tokens added for this page
  (`colors.ts` § "Sky green, pinks and cornflower"), outside the design's ramp. Main's sky is `skyClear` (`#7EC6FF`) in
  clear weather; on the page and on acp the weather turns it toward violet (`weatherSky.ts`, § Weather). (A softer `bluSky`,
  `#83C7F0`, replaced it for part of 2026-11-04 and was deleted the same day.) Space is each world's own NIGHT sky under the weather shown (`phaseSky(world, "night")`,
  DeckTowerPage → `spaceSkies`; owner, 2026-12-07 — until then one shared `SPACE`, `shadeHex(bluMk, 0.55)`, for every world): § Sky → space. `platformTone` gives a platform the gold platform's shading. No platform is yellow (it
  would hide the `yelM` LEARNING plate). The decks' plates are the same in every world —
  Mastered is always blue (`bluM`) — so writing's cornflower platform (`bluCorn`, `#A5C5FC`, 82% L)
  carries it as a much lighter blue (88% L).
- **Getting there.** A horizontal swipe on the scene (`useSwipeCommit` on the scroller,
  axis-locked so a vertical drag still climbs the tower): LEFT brings the right-hand
  world in, RIGHT the left-hand one. It commits past `WORLD_SWIPE_FRACTION` (18%) of the
  stage width (min `WORLD_SWIPE_MIN_PX`, 48 px) of FINGER travel, or on a flick (`swipeFeel.ts`
  → `swipeCommitThreshold`, shared with the home screen's platform swipe). While held,
  the scene runs slightly ahead of the finger (`DRAG_FOLLOW`, 1.15, so the scene has moved
  about 21% of the stage at the commit point; only `DRAG_FOLLOW_EDGE`, 0.12, toward an edge
  with no world) on the svg's CSS `translate`, separate from the pan's `transform`, and springs
  back if it does not commit. Or tap a world dot (below). Swipe and dot taps are off while
  a pan runs. (The named edge arrows, `WorldIndicator` — "‹ Reading",
  "Writing ›" in the bottom corners — were removed 2026-12-13 in favour of the dots.)
- **The world dots** (`WorldDots.tsx` → `WorldDots`). ONE small map of the pager's places,
  for both pages: a top row with one dot per world on show (`shownWorlds`, left to right),
  and one dot UNDER the current world's for its cards page below the platform (§ The cards
  page). 8 px circles; "you are here" is a 20 px pill in full `skyInk` — on the current
  world's dot on the tower, on the cards dot on the cards page — and every other dot is that
  ink at 45% opacity (⚠️ an opacity tint, not a framework token). Each mark spreads
  `ROUND_CORNERS` (`src/theme/corners.ts`) so the app-wide superellipse `corner-shape` does
  not square the circles off. Rendered only with two or more worlds.
  - **Where it rests.** Two empty zero-height ANCHOR boxes mark the map's top on each page:
    `deck-tower-page__world-dots-anchor--tower` in the tower section, `WORLD_DOTS_FOOTER_GAP_PX`
    (2 px) over the footer slab (so it scrolls with the platform, down out of view as a tall
    tower is climbed; the world row falls inside the platform's cast shadow on a phone —
    owner's call, 2026-12-13); and `…--cards` in the cards scroller beside `TowerCardsPage`,
    centred on its title row, right of "Cards" (`TITLE_ROW_CONTENT_PX`), so
    scrolling the grid carries it away — it does not stick with the title row (owner,
    2026-12-13). Beside, not inside, `TowerCardsPage`, because that page slides with a pan and
    is keyed by world.
  - **The move between pages.** The map itself lives in the pager's VIEWPORT
    (`pagerViewportRef`, outside the moving track) and is placed every frame (`place`, DOM
    writes only): with the pager's progress t = −offset / page height (`towerPager` →
    `subscribe`), its y is the two anchors' screen y's blended by t, and the pill MORPHS
    rather than moves: the current world's pill shrinks back into an ordinary dot while the
    cards dot grows into the pill, simultaneously, both by t (owner, 2026-12-13): width
    20 ↔ 8 px and opacity full ↔ 45% on ONE element each (`morph`). Nothing fades in
    under them — the current world's own idle dot is hidden for the whole morph (an idle
    dot showing through a half-faded pill drew a visible edge). On the settled cards page
    the world row's "here" mark is hidden and that idle dot shown instead (identical
    pixels), so a world change there slides only the cards row's pill. So a slow
    drag plays the one map and its morph 1:1 with the finger (there are never two sets on
    screen), and a glide plays them through the glide. It is re-placed on the pager's
    frames, on either scroller's scroll (in the scroll event itself), on a resize, and
    after every render.
  - **The world slide.** Fixed-width columns (`COL_PX`, 28), one per world; each world's
    idle dot is drawn in place, and the world row's "here" overlay and the cards dot are one
    layer each that translates to the current world's column (`SLIDE_MS`, 320 ms), so a world
    change slides the pill across rather than jumping — sideways it moves; only the page
    change morphs. The slide is a CSS transition on the layer's transform; the morph writes
    the overlays' width/opacity per frame, so the transition never lags the drag. Instant
    under reduced motion.
  - **Taps.** Every dot is a boxless tap target (an exception to the outline rule, like the
    other sky cues) that goes to its place: another world's dot pans straight there, any
    distance, from either page (`DeckTowerPage` → `goTo`) — the non-swipe way across now
    that the edge arrows are gone; the cards dot glides down (`goToCards`); on the cards page
    the current world's dot glides back up (`goToTower`). "Here" is read from the settled
    `pager.page`. Taps are off whenever `panBlocked`; the map fades out during a study.
- **The pan** (`useWorldPan`, ~0.8 s; instant under reduced motion). Its timings are
  `DASH_MOTION` (`src/utils/pageTransition.ts`) and its streaks `speedLineField`
  (`src/utils/speedLineField.ts`), shared with the route **dash** that opens Add
  Cards from the menu row's Add Cards key (§ The menu row) — which plays the same easings on
  a shorter clock (`PAGE_DASH_MOTION`, ~0.5 s) — so the two read as one move:
  1. `OUT_MS` (260): the scene whips off the far side (ease-in) as the speed lines gather.
     A swipe carries straight into this (`PanCarry`): the release hands over the scene's
     dragged offset and the finger's release speed (`useSwipeCommit`'s `SwipeRelease`, both
     × `DRAG_FOLLOW`), and the scene leaves from there at that speed, still accelerating
     (`outPlan` → `carriedOutPlan`: the phase is shortened to the distance left, and never decelerates; a drag
     that took the scene fully off screen skips it). The
     drag's `translate` is dropped the same frame the pan's `transform` takes the offset
     over; only a release that does not move to a world springs back. A finger that stopped
     before lifting (`RELEASE_STALE_MS`, 60 ms) carries no speed, only its offset.
  2. `CRUISE_MS` (260): empty sky racing past (`SpeedLines` at full strength: 16 flat white
     streaks racing opposite to the camera) while the sky blends into the new world's
     colour (sky and space both, smoothstep). The drawn world switches at the start of this
     phase, while no scene is on screen.
  3. `IN_MS` (300): the new world's scene slides in from the near side (ease-out) and the
     streaks die away.
  The camera travels toward the destination, so going right (main → writing) the scene
  leaves to the left.
- **Arriving.** The platform is keyed by world, so it mounts fresh with its pawn standing.
  Every world's tower is kept built whether on screen or not, at full height
  (`useBuildProgress` `animate` false). Main's
  tower opens at its last height (§ Opening at the last height); the skill worlds' do not.
- **Scroll height.** One altitude shared by all worlds: the camera pans sideways, so
  arriving opens at the height the learner last scrolled to (`climb`, px above the
  platform line, `heightAbovePlatform`; the svg's height differs per world, so a
  `scrollTop` would not carry over). A
  shorter tower clips it at its top, but `climb` keeps the height asked for (the page's
  own scroll sets are ignored when recorded, `placedScrollTop`), so panning on to a taller
  world climbs back to it. A refit within a world (counts arriving) resets it
  to the platform. The cards page is its own page (§ Scrolling: two pages): an arrival
  keeps the pager on it, and its scroller (not keyed by world) keeps the learner's place in
  the next world's cards. Not persisted: a page open starts on the tower, on the platform.
- **Its own deck.** Every world's tower is that world's bar's Learning deck (off cooldown),
  named on the plate and the top card.
- **Sky travellers everywhere.** Clouds, wind and space appear in every world, at the
  same card heights, around that world's tower. Clouds follow the weather (only under
  `cloudy`, in any world). Wind and space are earned in EVERY world: wind blows only once
  the tower reaches the wind band (`cardsOnTower >= WIND_BAND_CARDS.from`, `windActive`;
  until 2026-11-08 reading and writing had wind whatever their count). Reading's and
  writing's bands are still measured against a sky at least `SKILL_WORLD_SKY_CARDS` (the
  wind band's top, 400 cards) high (`alwaysHasSky`), so a band is never lowered to a short
  tower — today that matters only for their clouds, which keep their card heights. The
  scene (and the scroll) is still framed to the tower's own top + `TOP_HEADROOM`, like
  main's, so a cloud band above a short tower flies above the screen, out of sight.
  Space is earned too, so a short skill tower never reaches it. While the reading world's
  aurora shows, its clouds are off (§ Time of day → "Aurora").

(Until 2026-10-19 the reading and writing towers stood on their own platforms behind the
main one, up-left and up-right, reached by a diagonal camera pan; that layout was replaced
by the swipeable worlds.)

## Study mode

`towerModes.ts` (`TOWER_MODES`, `bandTotal`), `DeckTowerPage.tsx` (`learningCount`).

The Learning tower always stands in **Mix**: all four utcm bands, off-cooldown cards only
— the flp's Study Mix, the only loop the flp deals (the flp has no Review / Challenge
modes; `server/contracts/studyMode.ts` is the world axis only). `TOWER_MODES` is still
keyed by mode (`mix` only) so `TOWER_MODES.mix.bands` reads as what it is.

Until 2026-10-22 a **Mix / Review switch** (`IsoModeSwitch`, in its own hatch at the floor's
right corner on screen) flipped each world's Learning tower to Review (Comfortable +
Mastered), shrinking or growing it through § Tower resizes. It was dropped, and the
component was deleted on 2026-11-08. The floor corner it
stood in is open floor the pawn may roam, except on the writing world, where the notebook's
paper stack stands there (§ The notebook stack).

## Floor fixtures

`DeckTowerPage.tsx` (`leverArgs`), `usePopUpMotion.ts`, `DeckTowerPlatform.tsx`
(`leverTappable`).

The focus lever ([FOCUS_MODE.md](./FOCUS_MODE.md) § 5) is the platform's one floor fixture:
it stands in a hatch, and its rise / sink tweens are `usePopUpMotion`'s. (Until 2026-12-13 a
deck swap could also drop it from the sky behind the incoming pawn; the swap is gone.)

- **Arriving at the page** (the Deck Tower remounts on every return to `/`), a lever the
  first counts say should stand is put up standing, with no hatch rise: the rise is kept for
  the deck growing past the threshold while the learner is on the page (`useFocusLever` →
  `firstLoad`).
- **While the tower is studied** it stays where it stands and fades away with the platform
  (§ Studying the tower → "The platform fades").

## The notebook stack

`DeckTowerPage.tsx` (`notebook` prop, `NOTEBOOK_EXIT`, `readTowerWorldState`),
`DeckTowerPlatform.tsx` (`notebook`, `roam`), `towerPlatforms.ts` (`notebook`,
`notebookRoam`), `iso/IsoPaperStack.tsx`, `useWorldPan.ts` (`initialWorld`),
`features/flashcards/writingNotebook/notebookEntry.ts` → `useNotebookTotal`,
`NOTEBOOK_PATH`.

The **writing** world's platform has a small stack of notebook paper (`IsoPaperStack`) in the
floor's right corner. It is the Writing Notebook's only entry point
([WRITING_NOTEBOOK.md](./WRITING_NOTEBOOK.md) § Entry point).

- **Height.** It has `1 + ⌊total / 20⌋` sheets (`notebookSheets`,
  `NOTEBOOK_POINTS_PER_SHEET`), where total is the notebook's belt total
  (`GET /api/writingNotebook/summary` → `totalCount`, the sum of every sheet's counter). So it
  starts as a single sheet, and is a button before anything is written, and gains a sheet per
  20 points. It is **uncapped**: a sheet is `PAPER_SHEET_THICKNESS` (0.06 units, ~1px), half a
  card, so 2,000 points (101 sheets) is about 6 units tall. The total is fetched once per visit, so writing in the notebook grows the
  stack on the next visit to the tower.
- **Shown when.** Only on the writing world, and only once the total has loaded: `useNotebookTotal` stays undefined (no stack) with the `writingNotebook`
  flag off, for a non-Chinese account, while the request is in flight, and on a failed
  request.
- **Tap.** It opens `/flashcards/writing/notebook` with the **circle transition**
  ([LEAF_NODE_PAGES.md](./LEAF_NODE_PAGES.md) § The circle transition): the notebook grows
  out of the stack's centre on screen (`DeckTowerPlatform` → `openNotebook`, the
  `.iso-paper-stack` element's rect), and Back closes it onto the same point
  (`state.circleFrom` → `WritingNotebookPage` → `LeafPage` `exitCircleTo`). The launch
  carries `state.exitTo = NOTEBOOK_EXIT`. The notebook's Back then returns to `/` with
  `state.towerWorld = "writing"`, which `useWorldPan` takes as its initial world, so the
  page reopens on writing, not main (a Back without `exitTo` also lands on `/`'s writing
  world). Taps are ignored while a pan,
  resize or study is running (`busy`). The tap target is the stack's hull grown by 0.4
  units, because one sheet is only ~1px thick.
- **Animations: none of its own.** It stands flat (`fixtureProgress` 0) while the tower's
  count loads and at full height once it has (or has failed — § Loading feedback); there is
  no grow-in since the deck swap went (2026-12-13: its `useFixtureGrow` played only after a
  swap). It fades with the platform during a study. Focus-lever
  resizes do not touch it, because they change the card count, not the notebook total.
- **Shadow.** It casts its own `IsoShadow` (classed `iso-paper-stack__shadow`).
- **In the scene.** It is the pawn's third obstacle (the pawn walks round it), it pierces
  the fog, and rain lands on it (the fog piercers and rain solids include it, at its
  built-up height).
- **Not excluded from lightning.** `towerLightning.ts` → `STRIKE_SOLIDS` lists only the
  tower, so a strike can scorch the floor under the stack (the stack then hides the burn
  mark). The lever's corner is not excluded either.

## The menu row

`src/features/deckTower/TowerMenuRow.tsx` → `TowerMenuRow`, `TowerMenuItem`;
`DeckTowerPage.tsx` (`menuItems`, `towerExit`, `addCardsNotify`, the `wrapHeader` header
layer); `src/hooks/useDiscoverNavigation.ts` → `sortPath`;
`src/hooks/useCategoryCounts.ts`; `server/contracts/wire.ts` → `LEARN_NOW_LOW_THRESHOLD`;
`server/contracts/featureFlags.ts` (`community`); `src/routes/routeMeta.ts` (`/community`,
`/word-map`); `src/components/comingSoon/ComingSoonBubble.tsx` → `ComingSoonBubble`,
`useComingSoonBubble.ts` → `useComingSoonBubble`.

td's menu: one row of equal **wide keycaps** across the top of the screen, just under the
header, one per destination. Since 2026-11-27 it is the only entry to Add Cards (acp) from
td, and since 2026-12-07 the only entry to Community (it took the slot of Arena, which
went back to the Menu popover). The row replaced, on 2026-12-07, the floating **menu tray** (a
column of square keys in the top-right corner with a pull tab that slid it off screen,
2026-11-27 → 12-07), which in turn replaced the main world's in-scene sort platform
(`IsoSortPlatform`, 2026-11-11 → 11-27) and the Menu popover's Arena row.

- **Keys, left to right.** **Add Cards** (labelled "Sort Cards" until 2026-12-10) (`style` icon, `org`; it wore `grn`, the old sort bin's
  colour, until 2026-12-14, when it swapped hues with Community) opens acp. **Word Map** (`map`, `blu`), the map of all words, is
  **not built**: a tap hangs a "Coming soon!" bubble under the key (`comingSoon` on its
  `TowerMenuItem`, below). Until 2026-12-10 it opened `/word-map`, a placeholder page
  (`WordMapPage`), which is now unreachable. **Community**
  (`groups`, the icon it wore as a Menu row; `grn` since 2026-12-14, `org` before) opens `/community`. Community
  is shown only while the `community` flag is on, so the key is that feature's whole
  client-side entry gate (FEATURE_FLAGS.md); with it off, the other two keys share the
  width. (Arena held this slot 2026-11-27 → 12-07.)
- **Look — a thin plate floating over the sky** (`src/theme/floatingPlate.ts` →
  `floatingPlateSx`, the constants named below; `TowerMenuRow` → `menuKeySx`; owner,
  2026-12-08). Shared since 2026-12-10 with the Community page's keys
  (COMMUNITY_PAGE.md § Look), which stand on the same sky. Face = the hue's `mid` tier (a pastel `surface` washes
  out on the sky), the 1px `COLORS.border` outline as an inset ring, radius
  `CARD_SURFACE_RADIUS` (15). Under the face, a thin **1px diagonal wall** down-right
  (`FLOATING_PLATE_WALL_PX`) in the face shaded down 0.15 (`WALL_SHADE`, the darker wall of
  `bandMaterial`). **No hairline rounded edge**: its rim light read as a second outline on
  the face (owner, 2026-12-08; an exception to designGuidelines.md § "The rounded edge"). Then, **detached**,
  a hard unblurred ink shadow of the key's footprint **5px past the wall** (`FLOATING_PLATE_CAST_GAP_PX`;
  6px from the face, `plateCastPx()`) along the tower's (1, 1) diagonal, sky showing between
  plate and shadow. **At night** the shadow's ink darkens from 0.22 to 0.55
  (`CAST_ALPHA_DAY` → `CAST_ALPHA_NIGHT`) by `light.nightShare` (0 day → 1 night, blended
  through dusk and dawn; `DeckTowerPage` passes it), so it still reads on the navy sky. The
  press is the keycap's snap press (`theme/keycapPress.ts`): held, the whole plate (wall
  included — its thickness never squashes) travels **3px** down the diagonal
  (`FLOATING_PLATE_PRESS_TRAVEL_PX`) toward its shadow, which stays put on the sky, leaving a 2px sliver
  of shadow past the wall. The shadow moves with the travel: a held key always stops 2px short
  of it (owner, 2026-12-08: wall 2px → 1px, travel 6px → 3px, the shadow 8px → 5px past the wall). History: 2026-12-07 it was briefly td's diagonal 2-side keycap,
  then a flat key on `SHADOW.float`, then a flat key on a 4px ink base with no wall; on
  2026-12-08 a 2px base that turned `RAMP[hue].mark` at night was tried and read as keycaps
  on the night sky. A 22px filled glyph sits **over** a
  14px bold label in the tower's type (`TOWER_TYPE_SX`), like the footer's tabs; a label
  too long for a narrow phone is trimmed with an ellipsis. **Not** washed for the time of
  day: it is HTML chrome, like the header's avatar.
- **Size and spacing.** The keys share the row equally (`flex: 1`), 16px in from each
  screen edge (`ROW_GUTTER_PX`) and 10px apart (`KEY_GAP_PX`), the Friends bento's gutter
  and gap, 6px under the header (`TOP_GAP_PX`).
  Each key keeps the **aspect ratio of the Friends tab's 3-up action tiles**
  (`FollowActionTiles`, the `compact` BentoTile: 74px tall, a third of a 390px phone's
  bento row wide, ≈ 1.52 : 1 — `FRIENDS_TILE_ASPECT`), so it scales with the phone's width.
- **Tucking: the header's menu toggle** (`src/features/deckTower/TowerMenuToggle.tsx` →
  `TowerMenuToggle`; `useTowerMenuShown.ts` → `useTowerMenuShown`; `towerMenuShared.ts` →
  `towerMenuTuckMs`, `NOTIFY_DOT_SX`; the flight constants in `src/theme/tuckFlight.ts`, shared with Sentence Tiles' judge-limit popup; `TowerMenuRow` § TUCKING;
  owner, 2026-12-08). A **bare glyph** — no circle, no outline (owner, 2026-12-08; an
  exception to CLAUDE.md § Buttons & cards) — in td's sky ink (`skyInk`), at the
  **exact horizontal centre of the screen** on the header's row. Sized (owner, 2026-12-22)
  to the avatar plate: a 48px glyph (`ACCOUNT_AVATAR_PX`; the grid draws 32px of it) in a
  48px tap target.
  It is passed as PageHeader `rightContent` (MobileTabScreen `headerExtraActions`) but placed
  `position: absolute; left: 50%; translateX(-50%)` against the full-width header layer, with
  no `top`, so the right slot's `align-items: center` still centres it on the row
  (`TowerMenuToggle` § PLACEMENT); it takes no room, so the flame and avatar do not move.
  Glyph `apps` while the row is tucked and `close` while it is out (cross-fading with a
  quarter turn). A tap **tucks** the row: each
  key shrinks (to `TUCK_SCALE` 0.15) and **shoots into** the toggle's centre — a slight
  wind-up, then an accelerating 300ms dive (`TUCK_MS`), fading only in its last 40% — the
  key nearest the toggle first, the rest 50ms apart (`FLIGHT_STAGGER_MS`). The toggle
  **gulps** (swells to 1.14) as the last one lands (`towerMenuTuckMs`). A second tap
  **shoots them back out** of it (440ms, overshooting into place, `SHOOT_OUT_MS`) while the
  toggle recoils. The flights are Web Animations, measured when each starts (slot centre →
  toggle centre), so they always aim at where the toggle is now, and a re-tap mid-flight
  turns the keys around from where they are. The row's box never collapses: each key
  keeps its **slot** (`tower-menu-row__slot` → `__fly` → `__hop` → key), so nothing below
  moves. Tucked keys take no pointer, leave the tab order and are `aria-hidden`. Reduced
  motion: the row simply appears and disappears. **Remembered per device**:
  `deckTower.menuShown` in localStorage (`"0"` tucked, `"1"` out), shown when unset. (The
  old tray's `deckTower.menuTray.collapsed` key is not read; a stale value is harmless.)
  The toggle renders only while `menuItems` is non-empty.
- **Notifications are numbered and pass through the toggle.** A key's `notifyCount` draws the
  app's numbered `NotificationBadge` (`src/components/NotificationBadge.tsx`; a plain red dot
  until 2026-12-22) on its corner — Add Cards passes 1 while short of cards due today. While
  the row is tucked, the toggle wears the SUM of the keys' counts (`menuNotifyCount` in
  `DeckTowerPage`), popping up as the last key lands and shrinking with its last number;
  out, each badge is back on its key and off the toggle.
- **The account avatar's badge** (`DeckTowerAvatar` → `BankingAvatarButton` →
  `HeaderAvatarButton` `notifyCount`) is the sum of the AccountSheet's tab counts — today the
  Follow tab's new followers ([FOLLOW_FEATURE.md](./FOLLOW_FEATURE.md) § "New-follower
  notifications").
- **Where it lives.** In flow inside the header layer (`wrapHeader`), after the header and
  any feature-tester rows (testers see it lower down). So it fades and unmounts with the
  header on a study's dive, hides with it under the card view, and leaves with the tower
  page as the cards page rises (the pager moves the whole header layer — § Scrolling: two
  pages). Its row box is `pointer-events: none`, and so is
  the header layer's own box (only the header and tester rows, in
  `deck-tower-page__header-controls`, and the row's keys turn events back on, all gated by
  `headerInteractive`). A drag that starts in a gap between keys still scrolls the tower.
  It shows on **every** world.
- **Notifications.** Any item can set `notify` (`TowerMenuItem`): its key wears a plain red
  dot on its top-right corner (12px, `COLORS.notificationRed` ringed 2px in white,
  overhanging the corner by 4px; it rides the key's face, so it sinks with the press). It is
  a flag, not a count.
- **Short of cards: Add Cards' dot.** Add Cards' `notify` is `addCardsNotify`
  (`DeckTowerPage`): the **core** world's cards due today are under `DUE_TODAY_TARGET` (25)
  — the same rule that puts acp's "Sort at least N new cards…" goal line on its sky
  ([SORT_CARDS_REQUIREMENTS.md](./SORT_CARDS_REQUIREMENTS.md) § 5.4), read through the same
  hook (`src/features/discover/useDueTodayCount.ts` → `useDueTodayCount`,
  `isShortOfDueToday`). "Due today" = every off-cooldown core card in all four bands plus the
  cooling cards released before the next 04:00, focus mode ignored. Core only, on every
  world. Re-read each time the core ready counts settle (`readyCounts.core.version`), so it
  follows a session's marks; an unread or failed count shows no dot. Unlike acp's line it is
  not gated on the `sortRatePrompt` soft intro. (Until 2026-12-14 the key instead **hopped**
  while core Learning was under `LEARN_NOW_LOW_THRESHOLD`, and the dot was a standing test
  value; the hop was dropped for the dot.)
- **Add Cards tap.** It opens `/discover/sort/:language` (via `DeckTowerPage` → `dashTo`) with the **dash transition**
  ([LEAF_NODE_PAGES.md](./LEAF_NODE_PAGES.md) § The dash transition): the world pan's camera
  dash, travelling RIGHT, in this world's washed `ISO.wind` streaks (`light.wash`). The
  launch carries `state.exitTo = towerExit(worldId)` (`/` with `towerWorld` = the world it
  was opened from) and `state.dash` (`{ lineColor }`), so acp's Back — the bottom-right gold exit plate (NodePage `backPlate`; acp has no
  footer or header arrow since 2026-12-14) — dashes LEFT back onto that world
  (`AddCardsPage` → `leave`, `dashBack`; NodePage `exitDash`). Without `exitTo` (a deep link, or a reload that lost
  the state), acp's Back slides to `/`'s main world.
- **Community tap.** Since 2026-12-07, Add Cards' exact launch (`dashTo("/community")`): the
  dash in, `state.exitTo = towerExit(worldId)` and `state.dash`, so CommunityPage's Back
  (`CommunityPage` → `leave`) and the Flashcards footer tab dash back onto the world it was
  opened from. Without the state, its Back is a history Back (`navigateBackOr`).
  `/community` lights the Flashcards footer tab (`routeMeta.ts`).
- **Word Map tap — "Coming soon!".** No navigation (owner, 2026-12-10). The key's
  `comingSoon` flag makes `TowerMenuRow` raise `ComingSoonBubble` (the app's white hint-bubble
  surface, `HintBubbleSurface` with a top tail) hanging under the key: it grows in, holds
  `COMING_SOON_HOLD_MS` (1.4 s), fades, and a re-tap replays it (`useComingSoonBubble`).
  The footer's Lessons tab does the same, above the tab.
- **Busy.** Taps on the keys are ignored while a pan, resize or study is running.

## Corner fixture labels

`DeckTowerPlatform.tsx` (`FIXTURE_PRINT`, `fixturePrint`, `renderFixturePrint`, `floorDecalsShaded`, `decals`), `towerPlatforms.ts`
(`notebookLabelAt`, `labelUnder`), `iso/IsoFloorPrint.tsx`,
`src/softIntro/softIntroRegistry.ts` (`towerNotebookLabel`).

The corner fixture (the notebook stack, the only one since the sort platform became the menu
tray's Add Cards key on 2026-11-27) is named on the floor in front of it — "WRITING /
NOTEBOOK" with a "→" hung after row 2 — as a soft introduction
([SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md)): the print shows until its si graduates
(70 visits and 14 days on this device), then the fixture stands alone. The machinery is
still written for several fixtures (`FIXTURE_PRINT`, `labelUnder`, `cornerButton`,
`roamWithCornerFixture`), so a new corner fixture slots in.

- **Look.** Two lines printed flat into the floor (`IsoFloorPrint`, bold, letter-spaced, 0.7
  units), turned a quarter-turn so they read along world −y (`run="-y"` —
  up-right on screen, toward the fixture) and set flush to their end (`align="right"`). Row 2
  ends with a "→" that, reading in the run's direction, points straight at the fixture. It
  hangs past row 2's end, outside the edge (`IsoFloorPrint` `tail`), so the last letters
  line up (WRITING's G with NOTEBOOK's K).
  In white (`COLORS.white`, washed for the time of day). No plate, not raised: the pawn walks over it. The pawn's shadow DARKENS it
  rather than covering it: the print is passed again in its shaded ink (`shadowTone` of the
  washed white) in the pawn's `decals`, alongside the shaded plate (`DeckTowerPlatform` →
  `renderFixturePrint`, `floorDecalsShaded`; ISO_ART_FRAMEWORK.md § IsoPawn "Shadow on decals").
- **Where.** On the floor in front of the fixture's front-left face (+y) — the way the deck
  plate sits in front of the tower — with the arrow's tip anchored `FIXTURE_LABEL_GAP` off
  that face (`anchor="end"`, `labelUnder`), so the print runs out toward the viewer from there.
  Across the run the block is centred on the fixture's x, capped so its second line stays
  inside the rim (`FIXTURE_LABEL_MAX_X`).
- **Shown when.** Exactly when its fixture is drawn (§ The notebook stack rules), and only in the intro state. It fades in on the fixture's grow-in
  (`progress`) and fades with the platform
  during a study (it is a floor decal).
- **Visits.** One `useSoftIntro` per fixture in `DeckTowerPlatform`, `enabled` only while
  its fixture is passed in, so another world cannot graduate it. The platform remounts per world, and the 30-minute dedupe keeps pans from counting
  up. Testers force either style from Settings → "Soft introductions"
  ([SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md) § 5).

## Tower resizes

`towerResizes.ts` (the library), `useTowerResize.ts` (the player), `DeckTowerPage.tsx`
(`startResize`, `resolveRecount`, the camera effect, `keepClimbFor`), `DeckTowerPlatform.tsx`
(draws them), `useFocusLever.tsx` (`onRecount`), `src/hooks/useFlpReadyCounts.ts` (`version`).

Every action that changes a standing tower's height in place plays an animation from one
library (a study session's count changes play nothing, § Studying the tower; a shrink from the learner's own marks plays nothing, below): a **shrink** from `TOWER_SHRINKS`, a **grow** from `TOWER_GROWS`, picked at random
(`pickTowerShrink` / `pickTowerGrow`). Each
list has one entry today: `CARD_SWEEP` and `SKY_DROP`. `GHOST_COLLAPSE` is still defined in
the library but out of rotation. Callers:

| Action | Shrink | Grow |
|---|---|---|
| Focus lever ([FOCUS_MODE.md](./FOCUS_MODE.md) § 5) | focus on (the pile → today's set, ≤ 30; Writing ≤ 15) | focus off (today's set → the pile), with a launch out of the lever first |
| Climbing out of a study (§ Studying the tower) | none — the tower just stands at the lower figure | cards came back off cooldown mid-session |
| Opening the page, main only (§ Opening at the last height) | none — the tower just stands at the lower figure | cards came off cooldown since the last visit |
| Back from Add Cards, main only (§ Back from Add Cards) | none | the cards sorted into Unfamiliar / Target / Comfortable (+ any cooldown releases meanwhile), after the return dash lands |

- **Marks are not a removal.** Cards leaving the tower because they were marked correct, on
  a card or in a game, are the learner's progress, so no shrink animation plays for
  them: only the focus lever's shrink shows it. The two hold with `quietShrink`
  (`useTowerResize` → `hold`, `holdQuietShrink`), and `resolveRecount` `release`s a lower
  figure instead of calling `startResize`.

- **Planning and playing.** The page plans a resize (`startResize(fromCards, toCards)`): it
  sets `keepClimbFor` to the frame it will refit to, and for a grow that `usesCamera` it
  plans the camera move and how far above the landing the sky starts. The library entry
  turns that into a `TowerResizePlan` (`kind` names the animation). One `useTowerResize`
  per world plays it, and DeckTowerPlatform draws it by `kind`. A new animation is an entry
  in a list, a `kind`, a branch in the player's clock and a branch in the renderer.
- **The old height holds.** While a resize plays, the settled tower stands at `fromCards`
  (`heldCards`),
  and the scene is fitted to the taller of the two heights, so nothing redraws the count
  mid-animation. At the end the new count takes over.
- **Busy.** While one plays (or holds), the lever, the menu row, a tap on the
  tower and the pull back to home are off (`useTowerResize` → `busy`).
- **What a resize locks.** World changes (swipe, world dots) and the move to the cards page
  (the pull past the tower's bottom, the cards cue) read `locksNavigation` instead: `busy`
  minus an **unbidden** sky drop, one the learner did not ask for. The caller marks it
  (`startResize(…, { unbidden: true })` → `play(…, { unbidden })`): a cooldown release
  (§ Cooldown releases), and a quiet hold that resolves to a grow (`resolveRecount`, with
  `unbidden: !holdFromLever`: opening at the last height, back from Add Cards, a game or
  another tab, climbing out of a study). Everything the learner started still locks: the
  focus lever's launch and drop, every shrink and every hold
  (owner, 2026-12-13: "resize can lock, I just want to unlock sky drop since it can happen
  nonconsensually").
  - **Leaving mid-drop.** Each world has its own `useTowerResize`, so the drop plays on,
    unseen, in the world left behind; coming back before it ends shows the rest (the scene
    is still fitted to `toCards`). Its **camera move** is not replayed: the camera effect
    keeps one run record (`cameraRun`, named by world + key, since each world counts its
    own keys), a world change abandons an unfinished run (`cameraAbandoned`), and an
    abandoned move never restarts — the arrival's kept altitude stands instead. A re-run in
    the same world (React StrictMode) resumes the run from its own start.
  - **Under the cards page** the drop simply plays on (the tower scroller is its own
    page); going back up mid-drop shows the rest.
- **The focus lever's hold.** The lever's new figure comes from the server some time after
  the popup's Yes. Just before the re-read, `useFocusLever` calls `onRecount`, and the page
  `hold`s the tower at the height it stands at, tagged with the counts' fetch `version`
  (`useFlpReadyCounts`, bumped whenever a fetch settles — success or failure). When the
  version moves (`resolveRecount`), the held tower shrinks or grows to the re-read figure.
  An unchanged figure (or a failed re-read) plays nothing; a world no longer on screen, or
  no longer on Learning, just lets the hold go.
- **Instant** under reduced motion, or when the counts do not change: the count just changes.

**Shrink: card sweep (`CARD_SWEEP`, the focus lever's since 2026-12-07).** Why: the ghost
collapse made half the deck fade away in place, which read as cards being DELETED. Focus mode
only sets them aside for the day, so the sweep shows them being stored in the lever.
`planCardSweep(fromCards, fromCards − toCards)` (`iso/cardSweep.ts`) picks the cards that go
at random (never the top card), and the platform draws it in two parts:

1. **Slide** (IsoCardSweep): every removed card slides out of the tower toward the screen's
   bottom-right (world +x), clear of its right face, a little staggered, over about 0.6 s.
   The top card's figure counts down as they leave (`sweptShowingAt`).
2. **Settle + sweep**, together after a short beat: the kept runs drop into the gaps under
   gravity (IsoCardRuns, the ghost collapse's own fall and landing hops; the floor shadow
   leaves and returns as it does there), while the slid-out cards fly to the lever **one at a
   time, from the top down, `FLY_STAGGER_MS` (55 ms) apart, uncapped**. Each flies in a straight line
   into the lever, picking up speed, and shrinks the card to nothing as it
   reaches the lever's base (`LEVER_INTAKE_Z`).
3. **Flinch:** every arrival (`useTowerResize` → `sweep.landed`, `sweptLandedAt`) restarts
   the lever's flinch (IsoLever `flinch`): a squash onto its base and a jolt of the stick.

**Real faces in flight.** The cards in the air print the actual cards that were set aside —
icon, headword, pinyin, English — and every other card stays bare. The faces come with the
lever's switch (`POST /api/focus` → `setAside`, [FOCUS_MODE.md](./FOCUS_MODE.md) § 6): the
lever's `onRecount` hands them to the hold (`useTowerResize` → `hold` `faces`, `holdFaces`),
`resolveRecount` → `startResize` → `play(plan, faces)`, and they ride the view as
`sweep.faces` / `launch.faces` to DeckTowerPlatform, which turns them into `IsoCardWord`s
(icon URL via `cardIcons/cardIconLayout.ts` → `iconImageUrl`). Which cards are in flight:
[ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § IsoCardSweep → "Faces". Every other shrink
or grow has no faces (bare cards). The faces are assigned in order, not matched to the
column position a card leaves from (the tower's cards have no identity).

The swept cards draw in their own layer over everything standing on the floor
(DeckTowerPlatform → `deck-tower-page__layer--sweep`), because they fly in front of the
tower, the pawn and the lever. The resize is busy until the last card lands, so a big pile
holds the lever and swipes for longer (300 cards ≈ 18 s). Full mechanics:
[ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § IsoCardSweep.

**Shrink, out of rotation: ghost collapse (`GHOST_COLLAPSE`).** `planCardCollapse(fromCards, fromCards − toCards)` picks the
cards that go at random (`IsoCardRuns`): they ghost out a few at a time over about
a second, each leaving a light wireframe of its cards behind that holds a beat and then
fades too (in the same order), while the top card's figure counts down to the new
total. Once the last wireframe has gone the gaps hold open a beat, then every floating run
drops into place under gravity, the lower ones landing first. If the bottom card is one of
the ghosts, the tower's floor shadow fades with it and darkens back in as the lowest run
lands on the floor, from the impact (it stays gone when every card ghosts).

Either shrink keeps the scene fitted to the taller tower until it ends, then refits to the
shorter one keeping the altitude (`keepClimbFor`), so the camera does not jump.

**Grow: sky drop (`SKY_DROP`).** The page plans against the taller frame it is about to
refit to (`fitScene`, pure):

0. **Launch** (the focus lever's grow only — focus off): the card sweep in reverse. Every card
   coming back (`toCards − fromCards`) shoots out of the lever, one every `FLY_STAGGER_MS`
   (55 ms), **uncapped**: each grows from nothing at the lever's
   base to full size over `FLY_MS` (760) on a curve (the time-reverse of the curve the sweep used to fly on), ending in the
   sky above the tower, `LAUNCH_CLEARANCE` (7 units) over the view's top edge as it stands
   before the camera moves (`planCardLaunch`, `skyZ`). The lever flinches at each departure
   (`useTowerResize` → `launch.launched` → IsoLever `flinch`). After a `LAUNCH_HOLD_MS` (240)
   beat with the last card gone, the camera move and the drop below play as usual. How it is
   chosen: the lever's `onRecount` holds with `fromLever` (`useTowerResize` → `holdFromLever`),
   and `resolveRecount` passes `launchFromLever` to `startResize`, which plans
   `TowerGrowStart.launch`. Every other grow has no launch (`plan.launch` null). The cards draw
   in the sweep's layer (IsoCardLaunch, [ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § IsoCardLaunch).
   Like the sweep it keeps the tower busy for its whole length (1,670 cards ≈ 93 s), and its
   cards in flight print the real faces of the cards coming back (see "Real faces in flight").

1. **Camera** (`CAMERA_BASE_MS` 260 + 0.5 ms/px, ≤ `CAMERA_MAX_MS` 900; 0 if already
   there): the scene refits to the taller frame keeping the altitude, then the scroller eases
   so the landing point — the standing tower's top — sits `LANDING_ON_SCREEN` (62%) down the
   screen. Written straight to `scrollTop` and marked as the page's own (`placedScrollTop`).
2. **Drop:** a tower of the new cards (`IsoCardStack` with its top card printing the new
   total, `figure`) falls from with its underside `DROP_CLEARANCE` (1 unit) above the
   screen's top edge — at least `DROP_MIN_LIFT` (8) above the landing — under
   the `skyDrop` fall type's own parameters (`src/theme/gravity.ts` → `fallParams("skyDrop")`: gravity 110 units/s², start speed 0, jerk 0 by default), as a CSS animation timed by `fallMs` on the plan's own `TowerDrop.fallEase` (`fallEasing`). A seam is drawn under its bottom card,
   where it meets the standing tower's top card. When the standing tower had no cards it lands
   on the bare floor instead: its floor shadow is drawn there, still, and fades in from the
   impact (`shadowLandTiming`) — not before, or it would cover the "0 cards" imprint while
   the tower is still in the air.
3. **Impact** (`IMPACT_MS` 760): the whole loaded platform sinks `IMPACT_SINK` (0.55
   units) and springs back past rest before settling (on top of its bob), and a ring of
   smoke puffs bursts round the join — the back half under the dropped tower, the front half
   over it. The tower counts as the new total from this frame (`dropLanded`, timed from
   the frame the drop mounted, since its CSS fall starts on that paint), so a total crossing
   `STARTLE_AT_CARDS` startles the pawn on the impact, and a band the tower now reaches
   (wind) switches on with it.

At the end the two stacks are replaced by one `IsoCardStack` of the new count, which draws
the same picture.

## Time of day

→ **Partly built:** [TOWER_WEATHER_SKY.md](./TOWER_WEATHER_SKY.md) — dawn and sunset are cut
app-wide (built 2026-11-04) and main's day-sky hue follows the weather (built); main's sky
lightness following the sun's elevation is NOT built. Everything below describes today's code.

`timeOfDay.ts`, `useTimeOfDay.ts`, `TimeOfDayToggle.tsx`, `DeckTowerPage.tsx`; the wash
itself is the iso framework's ([ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § "Ambient wash").

**The CLOCK is shared (2026-10-29)** — `src/timeOfDay/`: `dayPhase.ts` → `timeOfDayAt`,
`DayPhase`, `TimeOfDay`, `phaseShare`; `sunTimes.ts` → `deviceLocation`, `sunDay`;
`tzCoordinates.ts` → `TZ_COORDINATES`; `useDayClock.ts` → `useDayClock`, `TimeOfDayOverride`
(sampling + the feature-tester override, a module store so every reader sees a pin at
once). The tower's `timeOfDay.ts` keeps only what a phase LOOKS like over the tower and
re-exports the clock's types; `useTimeOfDay` wraps `useDayClock`. Other readers: the Dictionary
page's tier-2 look (`src/timeOfDay/tier2Look.ts`) and the acp
(`features/discover/sortTimeOfDay.ts`). The eip was a reader until 2026-11-05; it now follows
the Settings theme instead ([EIP_SHEET_GESTURES.md](./EIP_SHEET_GESTURES.md) § "Light / dark theme").

Every world follows the learner's clock through two phases, **day** and **night**
(`DayPhase`). Day is each world's own sky token (the Worlds table). Night is the world's own
`nightSky` where it has one (reading, writing), else derived from its day sky (main). Dawn and sunset were phases of
their own (pink / orange skies, tints on every tier-2 reader) until they were cut app-wide
on 2026-11-04 ([TOWER_WEATHER_SKY.md](./TOWER_WEATHER_SKY.md) § 1); the day ↔ night blend
is now the only twilight.

- **Where and when.** The location is the device's IANA timezone (`Intl`) looked up in
  `TZ_COORDINATES` (each zone's principal city, legacy aliases included); a zone missing
  from it falls back to longitude = UTC offset × 15° at latitude 35°N (`deviceLocation`).
  No permission prompt, no server call. A wide zone collapses to one city — accepted.
  `sunDay` computes that day's sunrise and sunset (NOAA sunrise equation, ±a few minutes).
- **Keyframes** (`timeOfDayAt`), `TWILIGHT_MS` (30 min, cut from 1 h on 2026-10-28) either side of
  each event: night until sunrise − 30 min → blend → day from sunrise + 30 min; day until
  sunset − 30 min → blend → night from sunset + 30 min. So each twilight is one hour-long
  linear day ↔ night blend, half-way at the sun event (yesterday's, today's and tomorrow's
  keyframes are all built, so a night is always bracketed). A day too short for any plain
  day blends up to day at its midday and straight back; a polar day / night holds day / night.
- **Who honours twilight.** The tower and the pages on its sky (acp, Community, the Dictionary's
  ground — `useSkyGroundLook`) blend. The Tier 2 pages (Lessons, the Reader — `useTier2Look`) and
  the Dictionary's slabs do not (since 2026-11-15): they snap to the majority phase
  (`src/timeOfDay/dayPhase.ts` → `snappedPhase`) and flip at the sun event itself.
- **Sampling** (`useTimeOfDay`). Once a minute and on `visibilitychange` → visible; a sample
  with the same look (blend within 0.005) keeps the old `TowerLight`, so nothing re-renders.
- **Skies** (`phaseSky`, `NIGHT_SKY`, `TowerWorld.nightSky`). Day is the token itself. Night
  is the world's own `nightSky` (OKLCH, `towerWorlds.ts` → `READING_NIGHT_SKY`,
  `WRITING_NIGHT_SKY`; chosen 2026-11-08 in an OKLCH explorer) or, for a world without one,
  the day token in OKLCH with its hue turned 35% toward 270° along the shortest arc, at
  L 0.34, C 0.08 (`NIGHT_SKY`). Main has no `nightSky` on purpose: its day sky follows the
  weather, so its night must be derived from whatever the day sky is.

  | Phase | Main (skyClear + weather) | Reading (grnSky) | Writing (pnkSky) |
  |---|---|---|---|
  | Day | `#7EC6FF` clear, turned by the weather (`weatherSky.ts`) | `#78E292` | `#FFD8EA` cherry blossom |
  | Night | `#0D3A5F` (the `NIGHT_SKY` turn) | `#004C37` aurora teal — `nightSky` L 0.36 C 0.095 h 172 (red channel clipped: just outside sRGB) | `#372053` velvet violet — `nightSky` L 0.30 C 0.09 h 302 |

  The per-world `TowerWorld.skyRecipes` overrides were removed with dawn and sunset (every
  override was a dawn or sunset recipe). `nightSky` (2026-11-08) is a different thing: a
  fixed night colour, not a recipe.

  Night IS space (§ Sky → space), so climbing a tall tower at night does not change the
  sky's colour. ⚠️ Derived colours, outside the colour framework.
- **The wash** (`src/timeOfDay/wash.ts` → `PHASE_LIGHT`, `phaseWash`; `towerLight` → `wash`). Everything drawn ON the sky is lit:
  platform, floor, cards, plates, pawns, lever, clouds, wind, smoke, and the page's own
  white ink — the header title (`headerTitleColor`), the world dots and cards cue (`WorldDots` / `CardsCue`
  `color`), the speed lines (`SpeedLines` `color`) and Tap to Start. **Only night washes**: 7% toward `bluMk` (cut from 14% on
  2026-10-28 — it read too blue), dimmed 4% (OKLCH lightness; cut from 22% on 2026-10-25 —
  it read too dark). `src/timeOfDay/wash.ts` → `NIGHT_WASH_ENABLED = false` switches the wash off
  (night unlit, no filter) without touching the sky, stars or shooting stars. Day is the
  identity, so the wash only appears blending into and out of night. The sky is never washed — it is the light. The
  page hands the wash to `IsoScene` (`wash`), to `TowerCoverCard` (which must match the
  scene's top card), and lights each world with `litWorld` (sky, ground plane, platform
  tone, floor, lever ball). **The flp session (§ Studying the tower) and the slab footer are
  NOT washed**, and no DOM game panel is. Until 2026-10-30 the study layer took the wash
  as an SVG `feColorMatrix` `url()` filter (`washColorMatrix`); it was cut because WebKit
  rasterises that filter on the CPU and re-ran it on every repaint inside the session,
  which made the flp's taps lag at night (§ Studying the tower → "Tap responsiveness").
  **The wash fades with the dive** (`DeckTowerPage` → `sceneWash`, `WASH_FADE_STEPS`): the
  scene and `TowerCoverCard` take `blendWash(light.wash, NO_WASH, e)` on the dive's eased
  position `e` (stepped to 1/24 of the dive, since each new wash re-washes `IsoScene`'s
  palette), so the wash is gone by the time the camera lands on the count card, stays off
  while the camera is down (the count card sliding off and back on is unwashed, matching the
  flp card under it), and returns on the climb. By day `light.wash` is `NO_WASH` and this is
  the identity. The page's sky ink (title, arrows, speed lines) keeps `light.wash` — it has
  faded out by then anyway.
- **Stars** (`PHASE_STARS` → `SpaceBackdrop` `groundStars`): 0.55 opacity from the ground at
  night, 0 by day (blended across each twilight); the climb's own fade-in wins wherever it is stronger.
- **Shooting stars** (`towerLight` → `shootingStars` → `SpaceBackdrop` → `ShootingStars`).
  While night's share of the blend is ≥ 50%, a roll every 5 s (`ROLL_INTERVAL_MS`) fires
  a burst of 1–3 meteors with 1% probability (`BURST_CHANCE`), so a burst comes about once
  every 8 min of night. The first roll waits one tick.
  A burst's meteors are 180–650 ms apart and **always fall down-left** (18–38° below
  horizontal), spawning in the right 35–95% and upper half of the backdrop.
  Each is a flat `ISO.star` streak (round head, tapering 55%-opacity tail polygon, no
  gradient) that travels 150–260 px in a straight line over 0.42–0.65 s while fading in and
  out (one CSS keyframe on CSS variables), then removes itself. (A curved flight was tried
  on 2026-11-11 and rejected; meteors fly straight.) Screen space, behind the scene svg, so
  the tower occludes it. Skipped while the tab is hidden and under
  `prefers-reduced-motion`; leaving night drops any meteor mid-flight. State lives in
  `ShootingStars`, so a burst re-renders only that layer.
  *Tester trigger* (`ShootingStarChip` "☄️ Meteor", § Feature-tester rows): each tap bumps
  `DeckTowerPage` → `shootingStarRequest` → `SpaceBackdrop` → `ShootingStars`
  `burstRequest`, which fires one burst now regardless of night, a hidden tab, reduced
  motion or a showing aurora. Pair it with the Sky chip's Night (by day the white
  streaks are faint).
- **Aurora** (`towerAurora.ts`, `AuroraLayer.tsx`, `AuroraToggle.tsx`; decided 2026-11-08).
  A rare aurora over the **reading world only** (`AURORA_WORLD`). Not weather-dependent.
  - *The roll.* `useTowerAurora` rolls `AURORA_CHANCE` (1%) **once per page visit**, the
    first time during this mount of DeckTowerPage that the look is mostly night
    (`light.shootingStars`). A visit that never reaches night never rolls. The result holds
    across world swipes and study sessions (the flp runs in place) and ends when the page
    unmounts.
  - *Strength.* `auroraStrength` = night's share of the blend (`TowerLight.nightShare`) in
    the reading world, 0 elsewhere. It rides the pan's palette (`WorldPalette.aurora`,
    blended like the sky), so a swipe out of reading fades it with the sky's colour.
  - *Drawing* (`AuroraLayer`, inside SpaceBackdrop between `StarField` and `ShootingStars`).
    One canvas, within `AURORA_BAND`: three swaying folds of thin vertical strips, each strip a stretched copy of
    one gradient sprite running from `pnk` tips down to a `grnSky` base (`AURORA_COLORS` —
    the day sky comes back as the night's light), modulated by shimmering rays and a rolling
    envelope, added with `lighter`. No blur or filter (the reason the SVG-filter wash was
    cut). ~30 fps, idle at strength 0 or while the tab is hidden, DPR capped at 1.5, one
    still frame under `prefers-reduced-motion`. SpaceBackdrop fades it out over the whole
    climb into space (`AURORA_FADE_TO` = 1).
  - *Glow.* While the reading world's aurora is up, the scene's wash gains an sRGB mix
    `AURORA_GLOW` (5.8%) × strength toward `grnSky` (`useAuroraGlowWash`, stepped to 1/20).
    DeckTowerPage builds `light` from `dayLight` with that wash, so everything `light.wash`
    reaches (platform via `litWorld`, IsoScene, `TowerCoverCard`, the sky ink) takes the
    glow, and it fades with the dive like the wash. The sky is not glowed. With no aurora,
    `light` IS `dayLight` (same identity), so no memo is disturbed.
  - *The roll needs a clear sky* (`auroraCanRoll`): mostly night AND no known non-clear
    weather — a `clear` reading, or no reading at all (weather effects off, the default,
    or a failed fetch), so learners without weather still get it. With weather on, it
    waits for the first answer (`useTowerWeather` → `settled`). A tester's weather pin
    counts like a reading. If the first night is cloudy, the roll waits for it to clear.
  - *The only event in the sky.* While it shows (`auroraShowing`, DeckTowerPage →
    `auroraUp`), that world has no weather effects — `weatherFx` is undefined (no
    rain/snow particles, lightning flashes or strikes, fog), `rainFall` is withheld and
    `cloudsInSky` is 0 — and no shooting stars. The observed weather still reads
    (`observedWeatherFx`; main's day sky follows it), so swiping to main brings it back.
  - *Band.* It fills a band of the screen's height (`AURORA_BAND`: 5% → 60% from the top
    of the backdrop, which is the full screen): each fold's base sways near the band's
    bottom and its rays reach toward the band's top; nothing draws outside it.
  - *Tester toggle* (`AuroraToggle`): a cycle chip, "Aurora: Auto" → On → Off, beside the Sky chip (§ Feature-tester rows). Page
    state, not per-device storage: it resets when the page is left, like the aurora. On
    still shows only at night, so pair it with the Sky chip's Night.
- **A pan** blends between the two worlds as they look now (`useWorldPan`'s `paletteOf`).
- **Tester toggle.** Accounts with `users."isFeatureTester"` (migration 178) and the Settings
  testing switch on (`useTestingFeatures`, [FEATURE_TESTING.md](./FEATURE_TESTING.md)) get a cycle chip
  under the header — "Sky: Auto" → Day → Night, one step per tap (`TimeOfDayToggle` on
  `TesterCycleChip`; frosted on Auto, solid ink while pinned). A phase pins that look; Auto follows the clock. Stored per
  device (`localStorage` `deckTower.timeOfDayOverride`) and read only for feature testers,
  so a stale key on a shared device never changes a learner's sky. A pin stored before the
  2026-11-04 cut (`dawn` / `sunset`) is not a `DAY_PHASES` value and reads as Auto. It rides the header
  layer, so it fades and unmounts with the header during a study.

## Weather

The learner's **real local weather** over the sky — purely aesthetic (nothing else reads
it). Shown **only on the Deck Tower** for now (owner's choice 2026-11-04: not on the tier-2
pages, the acp or the eip). Off by default; turned on per device in Settings → Display.

**Code:** `towerWeather.ts`, `useTowerWeather.ts`, `WeatherLayer.tsx`, `WeatherToggle.tsx`,
`SpaceBackdrop.tsx` (`weather` prop, `WEATHER_FADE_TO`), `weatherSky.ts`, `DeckTowerPage.tsx` (`weatherFx`, `rainFall`, `RAIN_CEILING_CARD`, `skyWorlds`), `DeckTowerPlatform.tsx` (`fog`, `rain`, `rainCeilingY`), `iso/IsoFog.tsx`, `iso/IsoRain.tsx`; `src/hooks/useWeatherEffectsSetting.ts`;
`src/pages/settings/SettingsBody.tsx` (`settings-page__weather-row`, `WEATHER_SUBTITLE`);
`src/api/weather.ts` → `fetchWeather`, `fetchWeatherShared`; `src/hooks/useWeatherPrefetch.ts`; server files in the Layers table.

### What it looks like

`WeatherNow` (`server/contracts/wire.ts`) carries a particle family `kind`
(`WEATHER_KINDS`), a 0–1 `intensity`, and the raw `wmoCode` + `cloudCover` it was folded
from:

| Kind | Particles (`weatherEffect` → `WeatherLayer`) |
|---|---|
| `clear` | none |
| `cloudy` | no particles. **Partly cloudy** (WMO 2): 4 drifting clouds (`IsoCloud`) at cards 150–200 (`weatherCloudCount`; the `CLOUD_BAND_CARDS` row) and, 1 drift in 100, a red balloon at cards 110–140 instead. **Overcast** (WMO 3): no clouds; the sky itself turns grey (`weatherSky.ts` → `OVERCAST_SKY`). Partly cloudy is the only weather with clouds: the others are cloudy in life, but the tower draws none for them |
| `fog` | flat translucent white fog clouds — 2–4 skinny staggered pills each, bridged where they overlap by gaps with filleted (rounded, concave) ends — at three heights, rolling across the whole screen width (over the platform and the sky either side) in iso space (`iso/IsoFog.tsx`, field from `iso/fogClouds.ts` → `planFogClouds`; drawn by `DeckTowerPlatform` via its `fog` prop — not `WeatherLayer`) |
| `drizzle` | very sparse short rain streaks (2–5 per 100k px² by intensity), plus small splashes on the platform (`iso/IsoRain.tsx`) |
| `rain` | longer, faster rain streaks just denser than drizzle (5–8 per 100k px²), plus drops in front of the tower splashing on the platform and the tower's top (`iso/IsoRain.tsx`) |
| `snow` | falling, swaying flakes; flakes also fall in front of the platform and settle on it (`iso/IsoSnow.tsx`), and snow **settles on the platform's components** on page entry and stays until cleared — [TOWER_SNOW.md](./TOWER_SNOW.md) |
| `storm` | heavy rain (with `IsoRain`'s front drops and splashes) + a double-strike white flash every ~11 s ± 45%, each with a 1% chance to strike the platform (§ Lightning strikes) |
| **hail** (by WMO code, not a `kind`) | freezing drizzle / rain (56, 57, 66, 67) and thunderstorm with hail (96, 99) — `towerWeather.ts` → `HAIL_CODES`. **Pellets only, no rain**: round white pellets (4–10 per 100k px² by intensity) falling fast and straight in the sky (`WeatherLayer`), and in front of the tower **bouncing once** off the platform and the tower's top before vanishing (`iso/IsoHail.tsx`). 96/99 keep the storm's lightning. The server still folds these codes into `drizzle` / `rain` / `storm`; the client tells them apart by `wmoCode` (owner, 2026-11-29) |

- **Sky colour (main world only):** `weatherSky.ts` → `weatherDaySky` sets main's DAY sky
  hue per WMO code at the original `bluMk` lightness and full chroma — clear (and no
  weather, including the Settings switch off) is `skyClear` `#7EC6FF`, worse weather turns
  toward violet up to fog's `#9DAEFF`. Overcast is the exception: the cloudy hue lifted to
  L 0.82, a pale sky blue (`OVERCAST_SKY`, `#9AC8FF`); hail is the other, a deep saturated blue `#2495FF`
  (tuned from Messenger blue, so hail reads as its own sky). Night turns that sky as usual (`phaseSky`). Design and the full table: [TOWER_WEATHER_SKY.md](./TOWER_WEATHER_SKY.md).
  This is why `WeatherNow` keeps `wmoCode`: the particle `kind` folds codes the sky tells
  apart (partly cloudy vs overcast, hail vs drizzle / rain / storm), and hail's particles read it too. Tester pins are WMO codes too
  (`pinnedWeather`, § Tester toggle), so every sky kind can be pinned.
- **Particles** are flat `ISO.rain` / `ISO.snow` / `ISO.hail` / `ISO.fog` / `ISO.lightning` (all
  `COLORS.white`) at the layer's own opacities. Rain, snow and hail share one `<canvas>` and one
  rAF loop (no React state per frame), densities per 100k px² of sky, backing store capped
  at 2× DPR, frame step clamped to 50 ms. `prefers-reduced-motion`: no particles or flashes,
  fog holds still.
- **Fog is in the scene, not the sky.** `WeatherEffect.fog` is the fog's opacity per
  height level (0.2 + 0.12 · intensity). The page plans the field once per framing (`fogClouds`,
  `planFogClouds` over `scene.fogCover`: the scene's full width, from `FOG_ABOVE_SLAB` over the
  slab's back corner down past the scene's bottom edge onto the cards page — see the spill
  below) and hands both to `DeckTowerPlatform`
  (`fog`), which draws
  `IsoFog` over everything on the floor. The standing tower is a *piercer*: it is cut out
  of every fog level it rises above, and a tower shorter than a level sits wholly under it
  (ISO_ART_FRAMEWORK.md § IsoFog). Because the fog is a platform layer, it bobs with the
  slab, takes the study fade (`layerFade`) and leaves with the world on a pan. It does not
  use the altitude fade: it scrolls away with the platform instead.
- **The fog spills onto the cards page** (owner, 2026-12-13: for continuity, a little fog at
  the top of the cards page beats a hard line). The tower scroller clips at its bottom (the
  platform line), so the scene's fog alone stopped dead where the cards page rose. The page
  lowers the cover's bottom past the scene's bottom edge by the footer spacer plus
  `FOG_SPILL_PX` (40 px, measured in px so it reads the same on any width; `fogCover`,
  `fogSpillUnits`), and draws the same plan again at the top of the cards scroller
  (`TowerFogSpill.tsx` → `TowerFogSpill`): an svg continuing the scene's viewBox downward
  from `scene.maxY`, placed `SLAB_FOOTER_TOTAL_HEIGHT` above the cards page's top,
  `overflow: visible` so the field's ragged lower edge is never squared off. It sits behind
  the cards page's content (TowerCardsPage is raised over it), takes the cards page's slide
  and fade (`cardsPageStyle`), is one of a held swipe's movers, and scrolls away with the
  cards. The two copies line up because their roll and bob both run on the page's clock
  (ISO_ART_FRAMEWORK.md § Clock-synced loops) and their bobs pause together (`bobPaused`).
  Not mirrored: a landing drop's platform sink (the cards page is not on screen for one).
- **Rain is in BOTH places.** The sky's rain (`WeatherLayer`) is behind the svg, so the
  platform and tower hide it. `IsoRain` draws the drops that layer cannot: each one has a
  landing point on the visible floor or on the standing tower's top card. It falls in front
  of everything on the floor and splashes there with a flat iso ring and two droplets. The
  page builds `rainFall` from `weatherFx` for every kind with `rainDensity > 0`. Streak
  lean, opacity and width are the shared `RAIN_LEAN` / `RAIN_ALPHA` / `RAIN_STROKE_PX`
  (`towerWeather.ts`), so both layers read as one rain. `DeckTowerPlatform` mounts it
  (`rain` prop) after the fog and before the front sky travellers. The standing tower is its
  one solid (the same `fogPiercers`), so the floor behind the tower never gets rain. It is
  not mounted during a study, and it starts no higher than `RAIN_CEILING_CARD` (a quarter
  of the way into the space band, `scene.rainCeilingY`). That cloud base stands in for the
  altitude fade it does not take (ISO_ART_FRAMEWORK.md § IsoRain).
- **Placement:** inside SpaceBackdrop, over the stars and meteors, BEHIND the scene svg —
  the tower and cards stay crisp in front of the weather, and the flp session and footer
  are never covered. (Fog and `IsoRain` are the exceptions above, inside the scene.)
- **Altitude:** the layer fades out over the first half of the sky → space blend
  (`WEATHER_FADE_TO`, a direct style write in SpaceBackdrop's `apply`) — weather belongs to
  the sky, not to orbit.
- **Stacks with time of day:** a rainy night is still night.

### Lightning strikes

**Code:** `useLightningFlashes.ts` → `useLightningFlashes`; `towerLightning.ts` →
`STRIKE_CHANCE`, `STRIKE_HIT_RADIUS`, `MAX_BURNS`, `pickStrikePoint`, `struckPawn`,
`withStrike`, `WorldLightning`, `PlatformLightning`; `DeckTowerPage.tsx` →
`strikePlatform`, `forceStrike`, `lightningByWorld`, `pawnSpotFor`; `DeckTowerPlatform.tsx`
(`lightning` prop); `LightningStrikeChips.tsx`; `iso/IsoLightningBolt.tsx`,
`iso/IsoBurnMark.tsx`, `iso/openFloor.ts`; IsoPawn `floorSpot` / `shockId` / `crispy`
(usePawnMotion's SHOCK).

- **One clock.** `useLightningFlashes` (the page) times the storm's flashes, which used to
  be timed inside `WeatherLayer`. It hands `flashId` down through SpaceBackdrop to
  `WeatherLayer`, which now only draws the flash. Each scheduled flash rolls
  `STRIKE_CHANCE` (1%), so a strike always lands on a flash. `WeatherLayer` ignores any
  flash count it mounted with, so re-pinning the weather never replays an old flash.
- **The strike** (`strikePlatform`) hits the world on screen. It never fires during a
  study or a pan. It lands on
  **walkable, visible** floor, with room for its whole scorch (`pickStrikePoint`,
  `scorchFits`). The mark's full radius (`BURN_MARK_RADIUS`, 0.95) stays inside the pawn's
  roam area (`TOWER_LAYOUT.roam.area`, inside the rim) and clear of every roam obstacle (the
  tower's footprint, the lever's hatch) and of the floor plate. So a scorch never runs under
  an object on the ground. Floor the tower hides is skipped too (`openFloorSpot`). A jagged white
  bolt comes down onto that spot in front of everything (`IsoLightningBolt`, ~0.5 s). It
  leaves a scorch decal under everything on the floor (`IsoBurnMark`, its shape seeded by
  the strike id). A pawn's shadow is an opaque floor-tone patch, so the scorches are drawn
  again inside it (`DeckTowerPlatform.tsx` → `renderBurns`, `floorDecalsShaded` → IsoPawn
  `decals`), like the si print and the plate. Otherwise the shadow would wipe out a scorch as
  the pawn walks over it.
- **The pawn.** Each live pawn reports its ground point every frame (`floorSpot`, null while
  it is not on the floor). A strike within `STRIKE_HIT_RADIUS` (0.8) of a pawn shocks it: it
  freezes for 1 s while it flickers ink ↔ white, jitters and throws white sparks. A smoke
  puff follows, then it stands a beat and walks on. After that it is **crispy**: thin white
  smoke wisps keep curling up off its head (IsoPawn, ISO_ART_FRAMEWORK.md § IsoPawn). A
  frizzled-hair crown was dropped on 2026-11-04 (owner's call).
  By chance alone a pawn hit is rare. A storm strikes about once every ~18 min, and a pawn
  covers only a percent or two of the open floor.
- **Retention.** Everything lasts until the learner leaves the page. It is page state per
  world (`lightningByWorld`), since the platform remounts on every pan and pawn keys restart
  at 0 in each world. Burns are capped at `MAX_BURNS` (40) per world, oldest first.
  **Crispy is per pawn instance** (owner's choice 2026-11-04). It is keyed by the pawn's
  key, so the same pawn is still crispy after a pan.
- **Tester chips** (`LightningStrikeChips`, feature testers only, under the weather row,
  sharing a row with the banking chips — § Feature-tester rows):
  **⚡ Strike** forces a strike at a random spot, and **⚡ Pawn** aims at the pawn,
  falling back to a random spot while it is off the floor. An aimed strike where a whole
  scorch would not fit (the pawn beside the tower or the plate) still shocks him but leaves
  no burn (`withStrike`). Both flash the sky with the
  strike, though the flash only draws while some weather layer is mounted (any kind but
  clear and cloudy). They work in any weather.
- **Reduced motion:** no scheduled flashes, no bolt, flicker, sparks, wisps or puff. A
  tester's strike still leaves its burn, but a crispy pawn looks like any other.

### The setting

Settings → Display → **Weather effects** (`useWeatherEffectsSetting`). The Display section
now shows for every language; its two reading rows stay Chinese-only.

- **Per device** in `localStorage` `deckTower.weatherEffects` (owner's choice), one
  app-wide value behind `useSyncExternalStore`, so a flip reaches a mounted tower at once.
- **Turning it on:** `GET /api/weather`. Anything but `no-location` → on. `no-location` →
  `shareArenaLocation()` (src/api/arena.ts) asks the browser, truncates to the 5-character
  geoCell ON THE DEVICE and stores it in the same `users."geoCell"` the Arena uses
  (owner's choice: one stored location for both). Granted → on; declined → stays off with
  an explanation under the row. The browser is asked at most once per session.
- **Turning it off** only hides the effects. It does **not** clear the geoCell — the Arena
  still groups by it, and the Arena page owns that off switch.

### Server

`GET /api/weather` → `WeatherResponse`: `ok` (with `WeatherNow`), `no-location`, or
`unavailable`. `WeatherService` reads the cell (`ArenaDAL.getGeoCell`), decodes its centre
(`geohashCenter`) and asks **Open-Meteo** (`current=weather_code,cloud_cover`, free, no API
key) from the server, so the third party never sees the learner's IP and the client never
reads its cell back. WMO codes fold into kinds in `server/contracts/weatherCodes.ts` → `weatherFromWmoCode` (unknown → clear; shared with the client's tester pins).
In-process cache **per cell**: 30 min for a reading, 5 min for a failure, concurrent misses
share one request, 5,000 cells max (oldest evicted). No table, no migration.

The route is **not feature-flagged**: it only reads the geoCell, which only
`POST /api/arena/location` writes — with the `arena` flag off, nobody new can store a cell,
and turning the switch on fails with "Couldn't turn on weather right now".

The tower refetches every 30 min while mounted and when a tab returns after longer than
that (`useTowerWeather`, keyed on `user?.id`, never on `token`). Its FIRST read shares the
request the app-level prefetch started as soon as the user was known (`useWeatherPrefetch`
→ `fetchWeatherShared`; [LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md) § Weather prefetch).
The last real answer is remembered across mounts (`useTowerWeather.ts` → `lastAnswer`, per
user): td unmounts on every footer-tab switch, and a remount starts from that answer (and
counts as `settled`) rather than from "no weather", so coming back never draws a clear sky
that then fades to the real one. The mount's refetch still runs and changes the sky only if
the weather actually changed.

**The sky fades.** A change of main's sky colour (or of its space, the night version of it) that is not a world pan (the weather
arriving or changing, the clock moving through a twilight) eases over `SKY_FADE_MS` (10 s)
in `SpaceBackdrop` rather than snapping; a pan still follows the blend at once (`snapSky`),
and so does td while the launch screen fully hides it, so it fades onto the true time
of day and the weather if known (clear if not), and so does a weather tester pin tap
(§ Weather → "Tester toggle").
Only the backdrop and the footer's cast shadow fade. The iso scene's sky-derived ground tone
changes at once. [LAUNCH_SCREEN.md](./LAUNCH_SCREEN.md) § The sky fade.

### Tester toggle

Feature testers get two chip rows under the time-of-day / aurora row (`WeatherToggle`,
`TesterChipRow`):

- **Family row:** Auto · Clear · Cloudy · Fog · Drizzle · Rain · Hail · Snow · Storm. A family chip
  pins that family's default look (`towerWeather.ts` → `WEATHER_FAMILY_DEFAULT_PIN`: the
  heaviest one; Hail's is Heavy 67, the pellets without lightning). The families are the
  folded `WeatherKind`s plus **Hail** (`WeatherPinFamily`): every `HAIL_CODES` code draws
  hail pellets under the hail sky, so they share one row although the server folds them
  into drizzle / rain / storm.
- **Variant row** (only when the pinned family has more than one look): one chip per
  **distinct look the app can draw** (`towerWeather.ts` → `WEATHER_PINS`, 20 pins):

  | Family | Variants (WMO code; codes that draw identically in brackets) |
  |---|---|
  | Clear | Clear 0 [1] |
  | Cloudy | Partly 2 · Overcast 3 |
  | Fog | Fog 45 [48] |
  | Drizzle | Light 51 · Moderate 53 · Dense 55 |
  | Rain | Slight 61 [80] · Moderate 63 [81] · Heavy 65 [82] |
  | Hail | Light 56 · Moderate 66 · Dense 57 · Heavy 67 · Thunder 96 [99] |
  | Snow | Grains 77 · Slight 71 [85] · Moderate 73 · Heavy 75 [86] |
  | Storm | Thunder 95 |

  Variants run light → heavy by folded intensity, so Snow's Grains (77, intensity 0.3) comes
  first despite its high code; Hail runs by intensity across its drizzle and rain codes
  (0.3 · 0.65 · 0.8 · 1), then thunderstorm hail (1, with lightning).

Each pin is a real WMO code folded through the same `weatherFromWmoCode` the server uses
(`server/contracts/weatherCodes.ts`), so a pin draws exactly what that observation would:
particles, intensity, cloud count and sky hue (partly cloudy, overcast's grey and sleet
included). Pins carry no cloud-cover reading, which changes nothing visible: cloud cover no
longer affects the partly-cloudy cloud count.
`towerWeather.test.ts` checks that the pins cover every code Open-Meteo sends and that no
two pins look the same. A pin shows **even with the setting off**, so every effect can be
previewed without granting location. Stored per device (`deckTower.weatherOverride`, a pin
id; a bare kind stored before 2026-11-13 reads as that family's default pin), honoured only
for feature testers.

**A tap shows at once.** Real weather eases in (the sky fades over `SKY_FADE_MS`, clouds drift
in one by one), but a tester's tap is instant: `useTowerWeather` counts taps (`pinTaps`), and
the page (`weatherPinTapped`) passes `snapSky` to `SpaceBackdrop` for the render carrying the
tap, and the count to `SkyTrafficSource` → `useCloudDrifts` (`fillRequest`) →
`useSkyTraffic` (`instantKey`), which restarts the cloud slots with no stagger and every
opening cloud already partway across. Particles were already immediate. Settled snow is not
a tap's concern: it settles on page entry (`SnowResetChip` re-settles it now, TOWER_SNOW.md).

## Ghost hour

Code: `src/timeOfDay/ghostHour.ts` → `isGhostHour`, `useGhostHour`, `useGhostHourPin`;
`DeckTowerPage` → `ghostPawns`; `DeckTowerPlatform` → `ghostPawns` (passed to every
`IsoPawn` as `ghost`); the tester chip `GhostToggle.tsx`.

From 03:00 up to (not including) 05:00 on the device's local clock, the tower's pawns are
sheet ghosts (ISO_ART_FRAMEWORK.md § IsoPawn → "Ghost"). They bob up and down and glide upright, float over
the snow without ploughing a trail, and cast a faint shadow. The flp's hint pawn follows the
same hour (HINT_PAWN.md § Ghost hour).

- **Read once per visit**, by `DeckTowerPage`, not the platform. The platform remounts on
  every world pan, and a pawn must never turn into a ghost in front of the learner (owner,
  2026-12-14). A visit open across 03:00 or 05:00 keeps its pawns; the next visit shows the
  other form.
- **Tester pin:** "Ghost: Auto → On → Off" (§ Feature-tester rows). Stored per device and
  honoured only under `useTestingFeatures`. It is read live, so it applies at once.

## Feature-tester rows

`DeckTowerPage.tsx` (inside `wrapHeader`); `TesterSharedRow.tsx` → `TesterSharedRow`,
`TesterInlineContext`, `useTesterInline`; `TesterChipRow.tsx`; `LightningStrikeChips.tsx`;
`TesterCycleChip.tsx` → `TesterCycleChip` (the multi-state toggle);
`GhostToggle.tsx` ("Ghost:" Auto → On → Off: pins the ghost hour, `src/timeOfDay/ghostHour.ts` → `useGhostHourPin`, so every pawn — the tower's and the flp's hint pawn — is a ghost or not, at once — § "Ghost hour");
`FlameBracketToggle.tsx` ("Flame:" Live → Empty → Orange → Blue → Purple → Gold: pins the header badge's flame bracket, or its unlit look — MINUTE_POINTS_SYSTEM.md § "Bracketed progress" → "Tester override");
`SnowResetChip.tsx`; `BalloonSpawnChip.tsx` ("🎈 Balloon": sends one red balloon across now, whatever the weather — ISO_ART_FRAMEWORK.md § IsoBalloon → "Tester spawn");
`ShootingStarChip.tsx` ("☄️ Meteor": fires one burst of shooting stars now, whatever the time of day — § Time of day → "Shooting stars");
`StickerTestChip.tsx` ("🔥 Sticker": plays the calendar sticker scene now for a random flame tier; "🏆 Trophy": the same for the arena promotion trophy; both save nothing — CALENDAR_STICKERS.md § 3d);
`LoaderPreviewChip.tsx` ("⏳ Loader": a toggle that holds `PawnLoader` up, with no delay, until tapped again — § "Loading feedback");
`testerChipStyle.ts` → `testerChipSx`, `TESTER_ROW_SX`, `TESTER_GROUP_SX`;
`TesterFeaturesToggle.tsx` → `TesterFeaturesToggle`.

**The switch itself** is a bare flask glyph in td's header, directly left of the
minute-points flame (`TesterFeaturesToggle`, in `headerExtraActions` after the absolutely
placed menu toggle), shown to `isFeatureTester` accounts only: filled = on, outlined = off.
Tapping it shows or hides every row below at once (docs/FEATURE_TESTING.md § 2).

Feature testers (`users.isFeatureTester` + the "Enable testing features" switch) see the tester
chips under the header, in this order. Short groups share a row. Long groups get a row
each:

| Row | Groups |
|---|---|
| `TesterSharedRow name="settings"` | `TimeOfDayToggle` │ `AuroraToggle` │ `FlameBracketToggle` │ `GhostToggle` │ `BankingAlwaysPlayToggle` │ `ForcedBreakPicker` │ `StudyGroupMembersToggle` (all `TesterCycleChip`s) |
| own rows | `WeatherToggle` (family row, plus a variant row while a multi-look family is pinned) |
| `TesterSharedRow name="actions"` | `LightningStrikeChips` │ `SnowResetChip` │ `BalloonSpawnChip` │ `ShootingStarChip` │ `StickerTestChip` │ `LoaderPreviewChip` |

Settings (a chip that holds a value) and actions (a chip that fires something now) are kept on
separate rows, so the whole stack is three rows plus Weather's optional variant row (user,
2026-12-10: consolidate to save space). A shared row that is wider than the phone wraps.

- **Multi-state toggles** (user, 2026-12-10). A setting with several states is ONE chip,
  `TesterCycleChip`, reading "Name: State" ("Sky: Night", "Aurora: On", "Bank: Every visit",
  "Game: <title>", "Flame: Purple"); each tap steps to the next state and wraps. The first
  state is the default (Auto / Daily / Live): the chip is frosted there and solid ink on any
  other, so an active override shows at a glance. Disabled states (a break game with no
  adapter yet) are skipped. `WeatherToggle` is the one setting still drawn as a
  one-chip-per-state `TesterChipRow` (user, 2026-12-10): it has ~20 looks, too many to
  step through one tap at a time.

- **Group vs row.** A chip group renders as a full row (`TESTER_ROW_SX`: page gutter +
  bottom padding) on its own, and as an inline group (`TESTER_GROUP_SX`) inside a
  `TesterSharedRow`, which it learns from `TesterInlineContext`. The toggles take no prop
  for it.
- **The divider.** A 1px × 16px `COLORS.border` seam (the chip outline's ink) between the
  groups. It shows **only while the whole row fits on one line**. The row compares the
  groups' natural widths plus the gaps against its content width, using a `ResizeObserver`
  on the row and on each group. When the groups don't fit, they wrap as unbroken units
  (`flexShrink: 0`) and the divider is dropped, so it never dangles at a line's edge. The
  measured sum doesn't depend on the divider, so hiding it can't flip the result back.
- **Fitting a phone.** Measured 2026-11-08 at 12px bold: time │ aurora ≈ 344px, and
  lightning │ banking ≈ 330px, against the ≈ 343px a 375px phone leaves inside the row's
  gutter. That width is why tester chips have 8px side padding (`testerChipSx`), why the
  pawn chip reads "⚡ Pawn". The settings row (seven cycle chips) is wider than a phone and
  wraps onto a second line, so its dividers drop as above; the actions row fits.
- **Instant.** Every tester control shows its effect the moment it is tapped (owner,
  2026-11-13), even where the real thing eases in:

  | Control | What would ease | How it is made instant |
  |---|---|---|
  | `TimeOfDayToggle` | the sky colour fades (`SKY_FADE_MS`, 10 s) | `snapSky` for the render carrying the change (`DeckTowerPage` → `timeOfDayPinChanged`, `useJustChanged.ts`) |
  | `WeatherToggle` | the sky fade; clouds drift in one by one | `snapSky` (`weatherPinTapped`) + an instant cloud fill (§ Weather → "Tester toggle") |
  | `BalloonSpawnChip` | the balloon drifted in from off screen | it starts partway across (ISO_ART_FRAMEWORK.md § IsoBalloon → "Tester spawn") |
  | `LoaderPreviewChip` | PawnLoader's 800 ms delay before it shows | mounted with `delayMs={0}` |
  | `AuroraToggle`, `LightningStrikeChips`, `ShootingStarChip`, `SnowResetChip` | nothing — already immediate | — |

  A mid-sky start still fades in over `FADE_MS` (1.6 s, `cloudDriftMotion.ts`), so it appears
  at once without popping. `FlameBracketToggle` is immediate too (the badge subscribes to
  the pin's store). **Not visual, so not covered:** `ForcedBreakPicker` pins the
  *next* break, `BankingAlwaysPlayToggle` the *next* landing on td and `StudyGroupMembersToggle`
  the *next* study session; none has anything to show at tap time.

## Forced game breaks

`ForcedBreakPicker.tsx`, `TesterCycleChip.tsx`, `DeckTowerPage.tsx`;
`src/features/flashcards/FlashcardsLearnPage/gameBreak/forcedBreak.ts` → `setForcedBreak`,
`useForcedBreak`; `src/games/flpBreak/index.ts` → `flpBreakSuiteFor`.

Testers (`useTestingFeatures`) get a "Game:" cycle chip on the settings row: Auto, then each
game of the world on screen's suite in turn. Each world keeps its own pin, so the chip
changes with the world. Pinning a game opens each visit to that world on a break of that
game, with no card swiped, and makes every next card one too; Auto restores the usual rhythm. Same chip look, same per-device storage
(`localStorage` `deckTower.forcedBreak.<world>`), same tester-only read, and the same ride
on the header layer as the Sky chip. A game in the suite with no break adapter yet
is skipped by the cycle. The break side is
[FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) § 10.

## Sky → space

On a tall tower the sky turns into space as the learner scrolls up.

- **Backdrop.** `SpaceBackdrop` is an absolutely positioned box from the top of the
  screen to the screen's **bottom** edge (`bottom={0}`) — the slab footer floats, so sky
  shows beside and below it (§ Footer) — at the scroller's z-index (1). It comes before the scroller in the
  DOM, so the svg paints over it. It is drawn in screen space and is not part of the iso
  framework. `MobileTabScreen`'s `surfaceColor` follows the same palette's sky, but the
  backdrop covers it everywhere. Each repaint also hands the slab footer its cast-shadow
  colour (`setFooterCastShadow`, § Footer). `SpeedLines` likewise runs to the screen's
  bottom (`bottom={0}`), behind the slab.
- **Altitude, not time.** The scene memo gives it `spaceBand`: the viewBox y's of cards
  `SPACE_BAND_CARDS.from` and `.to` on the tower's axis. On each scroll it maps the
  middle of the visible scroller (above the footer spacer, `scrollerBottomInset`) to a
  viewBox y and gets `t` (0 below the band, 1 above it). While the tower is studied the
  page hands it the altitude at the tap instead and the sky holds it (`altitudeY`,
  § Studying the tower).
  - **Capped at the tower's height** (`spaceBand.ceilingY`, the settled tower's top on its
    axis): that altitude is clamped so it never reads above the tower's top. The
    `TOP_HEADROOM` sky above the top card and any overscroll stretch past the top of the
    scroll leave the sky as it is at the tower's top (owner, 2026-12-02).
  - It finds the scene by class (`towerScroll.ts` → `towerSceneOf`, `svg.<TOWER_SCENE_CLASS>`),
    not by first child — the scroller also holds the page's falling-shadow `<style>`.
  - The background blends the world's sky → space (`palette`, from `useWorldPan`) with
    `mixHex` on `smoothstep(0, 1, t)`. Mid-pan the palette itself blends between worlds;
    each change repaints at once, without waiting for a scroll.
  - **Space is the night version of the sky shown** (owner, 2026-12-07): each world's
    `phaseSky(world, "night")` under the current weather (`DeckTowerPage` → `spaceSkies`,
    from `skyWorlds`). By day a climb darkens into tonight's sky; at night sky and space
    are the same colour, so scrolling up never changes it — only the stars brighten (and
    the weather and aurora thin out). Space follows the weather, so it eases with the sky
    on the same `SKY_FADE_MS` clock (`SpaceBackdrop` → `SkyPair`, § Weather → the sky fade).
  - The stars fade in on `smoothstep(0.35, 1, t)` (`STARS_FADE_FROM`), so they never
    show on a light sky.
  - At night the stars already show faintly from the ground (`groundStars`, § Time of day);
    the fade-in only takes over once it is stronger.
  - Scrolling back down brings the sky back. Because of the cap, a tower whose top stays
    below `SPACE_BAND_CARDS.from` never sees any darkening, and one that stops inside the
    band gets only as far into the blend as its top card reaches.
- **Stars.** Two tiled layers of flat white dots (`STAR_LAYERS`) are made once as SVG
  data URIs from a seeded PRNG, so the field is the same on every visit. The tiles are
  233 px and 317 px, so the repeat is hard to spot. The layers drift down at 0.4% and 0.8%
  of the distance climbed, a slow parallax that keeps space looking far away.
- **No re-render.** The scroll listener is passive and rAF-throttled. It writes
  `backgroundColor`, `opacity` and each star layer's `transform` straight to the DOM rather
  than React state, so scrolling never re-renders the tower, pawn, clouds or wind.
  (`SpaceBackdrop.tsx` → `apply`, `starLayerTransform`.)
- **Cheap scroll frames.** A scroll frame writes only what changed since the last one (a
  style write invalidates even when the value is unchanged). The stars' parallax is a
  `translate3d` on each layer's own compositor layer (`will-change: transform`), taken
  modulo the tile, with the layer extended one tile above the backdrop; a moving
  `background-position` would repaint the full-screen layer every frame. The footer's
  cast-shadow colour is a custom property on the document root, and a root style write
  re-checks the styles of the whole document, so `setFooterCastShadow`
  (`src/components/footerCastShadow.ts` → `setRootProperty`) writes only on a change.

## Tap to Start

Tapping the **Learning** tower studies that world's Learning deck in Mix, in place
(§ Studying the tower). A white
"Tap to Start" with a thick, filled arrow is painted on the sky, pointing down at the tower.

Code: `src/features/deckTower/TapToStartHint.tsx` → `TapToStartHint`; `tapToStartGeometry.ts` →
`tapHintBaselineY` (the words' line);
`DeckTowerPage.tsx` → `startable`, `onStackTap`, `hintFit`, `TAP_HINT_FIT_CARDS`, `fitScene`
(`minX`, `width`, `towerTopY`); `DeckTowerPlatform.tsx` → `stack.onTap`.

- **When.** `startable`: no study is running, and the count has loaded. The tap is also refused mid-pan and mid-resize, and
  after a drag (`worldSwipe.wasDrag()`), so the click that ends a world swipe or a scroll
  does not start a session. The hint fades (220 ms) rather than cutting.
- **An empty tower starts one too.** At 0 cards there is no stack to hit, so the tower's
  footprint — the "0 cards" imprint — is the tap target (`DeckTowerPlatform` →
  `deck-tower-page__empty-stack-hit`, a transparent floor path inside the stack's `<g>`).
  The visit opens straight on the flp's out-of-ready-cards card (§ Running out of ready
  cards). Exception: a focused world whose set is spent while more cards are ready prints "do
  another N" there, and the tap deals them instead ([FOCUS_MODE.md](./FOCUS_MODE.md) § 3a). The hint is NOT shown over an empty tower (`startable && towerCount > 0`): it
  points at a tower to study down.
- **Fixed placement.** The hint does not follow the live tower. It is fitted once to where
  the top of a `TAP_HINT_FIT_CARDS` (40) card tower stands (`hintFit` = `fitScene` of a
  40-card tower) and stays there for every deck size and through every resize. A shorter
  tower leaves sky under the arrow; a taller one covers it.
- **Fixed to the platform.** It is a `<g>` drawn as the FIRST child of the scene's
  `IsoScene` svg, in the scene's own viewBox px, so the tower paints over it and it
  scrolls with the scene — scrolled up, it moves down with the platform rather than
  staying put on screen. It rides the world pan and a held swipe for free (both move the
  scene svg). Every scene shares the platform's width and centre, so `hintFit`'s centre
  and `towerTopY` are valid in any world's viewBox; on a tower shorter than 40 cards the
  words stand above the svg's top edge and still paint (the scene svg is
  `overflow: visible`). It ignores pointer events: the tap belongs to the stack.

## Studying the tower

`useTowerStudy.ts` (the state machine and its clocks), `towerCamera.ts` (the camera's two
ends), `iso/camera.ts` (`makeCameraProjector`, ISO_ART_FRAMEWORK.md § The camera),
`DeckTowerPage.tsx` (`onStackTap`, `sceneProj`, `climbedOut`, `StudySession`, the fades),
`TowerCoverCard.tsx` (the count card's slide),
`DeckTowerPlatform.tsx` (`bobPaused`, `stack.printOpacity`, `fadeOpacity`, `keepDeck`),
`src/features/flashcards/FlashcardsLearnPage/flpTowerHost.ts` (`FlpTowerHost`),
`src/features/flashcards/FlashcardsLearnPage/towerPlate.ts` (`towerPlateSx`, `towerPlatePressSx`),
`src/minutePoints/studySurface.ts`, `TowerStudyHeader.tsx`.

A tap on a Learning tower (core, reading or writing — the same code for every world)
does not navigate. The camera dives onto the tower's top card — the count card, "N
cards", as it stands — which then slides off the deck by itself to uncover the flp
session's first card lying exactly where it was, and the learner studies the tower down.
It is meant to read as using the deck: take the top card off, work through the cards
under it. The session is page state: no route, no URL.

```
idle ──tap──▶ preparing ──(deal in + card measured)──▶ diving ──▶ uncovering ──▶ studying
  ▲                                                                                │ back
  └──────────────────────────── climbing ◀──────────── covering ◀──────────────────┘
```

- **Parked sessions** (`useTowerStudy` → `sessions`, `dealtWorlds`, `PARKED_LOOP_FRESH_MS`;
  `FlpTowerHost.parked`; DeckTowerPage's `deck-tower-page__study-layer--parked`). Every
  enabled world's flp session (main, plus reading / writing while their goal is on) MOUNTS
  as the page lands — the world on screen first, so its deal is requested first — and stays
  mounted for the page's life, dealt and hidden under the tower: panning between worlds
  fetches nothing, and a tap on any world's tower dives straight onto a session already laid
  out. A goal switched on while the page is up mounts that world's session then; one
  switched off keeps its session (mounting only adds). Until 2026-11-08 a session mounted on
  the world's first VISIT instead, so the first tap after arriving, or after panning to a
  world for the first time, could beat the deal and wait on it (the tap waits in
  `preparing`, below) with the footer already gone. A parked layer is
  laid out (so its card measures) but drawn as `opacity: 0` + `clip-path: inset(50%)`,
  which hides every child whatever its own `visibility` and takes no hits. Its host is a
  fixed object per world (`parkedHostFor`), so the memoised session never re-renders for
  the tower's frames; every session reports through its own world's handles
  (`handlesFor`), and only the studied one's reports move the tower. While parked the flp
  draws no header (one PageHeader at a time), leaves the tab title alone
  (`usePageTitle(null)`), holds the lent-cards notice and narrates nothing — the first card
  is narrated when the visit starts. A climb-out PARKS the session again with its working
  loop kept; what belonged to the visit is reset on that edge (FlashcardsLearnPage's
  parking effect): undo is cleared (the tower was reconciled, so undoing would put back a
  card already counted), the sort offer is re-armed, any game break in progress is dropped
  (`useGameBreak` → `reset`; the count toward the next break persists, [FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) § 1), the eip closes, and a card flipped but not yet marked is
  turned back to Side 1 (`useCardDrag` → `resetCard`; a writing card's graded attempt is
  wiped too, `useWritingFlashcard` → `resetAttempt`) — a visit never opens flipped. The lent words reviewed stay on the
  offer's list across visits. A session whose deal is older than `PARKED_LOOP_FRESH_MS`
  (5 min, from mount or its last climb-out) is RE-DEALT on its next tap: its layer is
  re-keyed, so it remounts and fetches afresh while the tap waits in `preparing`. A
  session whose deal came back **empty** is re-dealt the same way on any tap that finds the
  tower counting cards for that world (`start` → `emptyButCounted`), however young the
  deal: `useWorkingLoop` never re-fetches on its own, so a deal made while nothing was
  playable — e.g. while the day's focus set was exhausted, before the learner switched focus
  off (docs/FOCUS_MODE.md) — would otherwise open on "no cards" until the 5 minutes ran out.
  A deal holding cards is never discarded by this rule.
- **Preparing.** The world's parked session is un-parked — still invisible
  (`sessionOpacity` 0, no pointer events) — and its card's box measured at once (it is
  already laid out); the camera must know where it is flying to. If the session's deal is
  still loading (a fresh visit, or a re-deal) the tap waits for its `onLoopChange`. The box is
  measured into the scene's viewBox units (`toSceneFrame`), re-measured two frames on (the
  flp settles its card slot over its first frames) and on every resize. The platform's
  bob is frozen (IsoLevitate `paused`) and its frozen offset read back
  (`frozenBobOffsetPx`) so the camera aims at where the tower really stands. After
  `PREPARE_TIMEOUT_MS` (5 s) without a card it dives onto a fallback frame.
- **The dive** (`DIVE_MS` 550, `easeDive`: a trapezoidal velocity profile — hard constant acceleration over the first `DIVE_RAMP_SHARE` (0.15) of the clock, a cruise, the mirror-image braking; not a cubic in-out, whose near-still tails read as a stall at the hand-over to the count card's slide). The scene's projector becomes
  the study camera (`sceneProj` = `makeCameraProjector(study.view)`): at e = 0 it is
  exactly the page's fixed dimetric view, whatever the scroll, so nothing jumps; at e = 1
  it looks straight down on the top face, **head-on** — the camera over the card's
  centre, `STUDY_CAMERA_HEIGHT` (14 units) above it, so everything under the top card
  recedes behind it and only the platform shows around it — with the face filling the
  measured card box. `studyCameraView` blends yaw, pitch and the z foreshortening
  linearly, the scale geometrically and the perspective in by e². Every framing number
  (the viewBox, the hint, the sky bands) stays in the fixed view (`proj`); the scene's fit
  is frozen at the tapped tower's count (`fitCards`) and the scroller locked, so the svg
  never moves under the camera. On `e`: the tower header, title and avatar fade out by
  `TOWER_UI_GONE_AT` (0.4), clouds and wind by `SKY_TRAFFIC_GONE_AT` (0.3) (their
  drifts are planned in the fixed view; none start while a study is up), and the session's
  header and buttons fade in from `SESSION_FADE_FROM` (0.6). The session's CARDS do not
  fade: they are hidden under the count card (`FlpTowerHost.cardsCovered`, a
  `clip-path: inset(50%)` on FlashCardSection's card frame that keeps the box measurable —
  not `visibility: hidden`, which CardFace's facing side overrides with its own `visible`), and the top card keeps its print
  all the way down. The footer slides away from the tap
  (`useHideFooter`).
- **The count card** (`uncovering`, `TowerCoverCard`). Once the camera is down, the top
  card is handed to a layer of its own OVER the session — the session's cards are DOM over
  the scene svg, so a card drawn in the scene could only pass under them. The layer draws
  the same IsoCard (the tower's footprint, one card thick, its face at the tower top, the
  same print) in a small svg through the camera's on-the-card view (`studyCameraView` at
  e = 1, with no bob), laid on the session's card frame on screen: at e = 1 the face lands
  on exactly that box, so the hand-over is invisible. In the same commit the scene's top
  card loses its print (`towerPrintShown` → `stack.printOpacity` 0) and the session's
  cards are uncovered under it. They cast no drop shadow on the tower (`FlashCardSection`
  draws every card shadowless): they lie flush on the deck like the scene's top
  card, so nothing appears around the card's border when it is uncovered. The card slides
  off to the right the moment the camera lands — no rest on the deck — turning as it goes (`COVER_LIFT_MS` 340, ease-in), and the phase
  becomes `studying`. Its `SHADOW.lifted` drop shadow is not there at the hand-over (the
  scene's top card casts none, so it would snap a halo on): it grows in from the start of
  the slide (`COVER_SHADOW_IN_MS` 320). On the way out (`covering`) it slides back on from
  the right (`COVER_RETURN_MS` 280, ease-out) printed with the session's tally, its shadow
  shrinking to nothing as it lands, and the scene's top card takes over as the climb starts. A tower that has run
  out has no top card, so it climbs straight out — and a dive onto an empty tower skips
  `uncovering` the same way, landing straight in `studying` (§ Running out of ready cards); a back tap mid-dive climbs straight out
  too (the count card never came off). `cameraDown` (uncovering, studying, covering) is
  when the session owns the screen.
- **Studying.** The session takes input once the count card is off. The tower page's own
  header is UNMOUNTED while the camera is down (`wrapHeader` returns null on
  `cameraDown`): the session's header
  (`TowerStudyHeader`) is the page's one PageHeader, so only one minute-points tick runs.
  The page claims the study surface (`useClaimStudySurface`), so it earns minute points
  ([MINUTE_POINTS_SYSTEM.md](./MINUTE_POINTS_SYSTEM.md)),
  and blocks the edge swipe (`useBlockEdgeSwipe`). The pawn keeps wandering: its motion
  reads the camera through a ref, and its body is a projected 3D capsule + ball, so from
  the straight-down camera it reads as a pawn seen from above — a round head with the body
  peeking out — rather than a flat pill (ISO_ART_FRAMEWORK.md § IsoPawn → "View").

  | Event (`FlpTowerHost`) | Tower |
  |---|---|
  | Correct swipe on a card the learner owns (`onMarked(true, false)`, at the swipe) | −1 card (never below 0) — the flp slides the marked card off right, still on its answer face, from where the finger let go (FlashCardSection `TOWER_FLY_RIGHT_KEYFRAMES`, the held `outgoingEntry`) |
  | Incorrect swipe | unchanged — the flp flies the card fully off-screen left, then slides it back in under the new top card (FlashCardSection `TOWER_TUCK_KEYFRAMES`); the loop's ONLY card instead comes back on top, labelled "Last card!" (`LAST_CARD_RETURN_KEYFRAMES`, [FLP_CARD_GESTURES.md](./FLP_CARD_GESTURES.md) § "The last card") |
  | Correct swipe on a LENT card (`onMarked(true, true)`) | unchanged — a lent card was never on the tower |
  | Undo of a correct mark on an owned card (`onUndone(true, false)`) | +1 card |
  | Game break's correct mark (`onGameCardCleared` via `useBreakClears`, off the mark's response; not a suppressed mark or a lent card — the card also leaves the working loop, FLP_GAME_BREAKS.md § 4a) | tallied, unchanged until the game ends |
  | Game break ends (`onGameBreakChange(false)`, as the game starts to shrink back onto the card) | −the tally, all at once. Leaving mid-game takes them off in `climbOut` |
  | Tower reaches 0 | stays at 0 — the bottom. Nothing refills it during the visit |
  | Session runs dry (loaded, no card) | unchanged, and the camera stays down: the flp shows its out-of-ready-cards card (§ Running out of ready cards) |

  The camera stands still through all of these (§ "The platform fades"). The flip does not
  lift or shadow the card, but the tower's flip is still slower than the plain flp's —
  `TOWER_CARD_FLIP_MS` (350) vs `CARD_FLIP_MS` (250), `src/features/flashcards/constants.ts`;
  everything timed off the flip takes that duration as `flipMs` (the rotation's
  `cardFlipTransition`, CardFaceSide's away-face hide, `useCardDrag`'s flip lockout,
  FlashCardSection's `flipInProgress` window).

  The tower's count is the page's local tally, and it is ITS OWN figure, not the flp's
  working loop: no report from the session carries the loop's size (`FlpTowerHost.onLoopChange`
  reports only `loading` / `hasCard`), so the loop being refilled, re-dealt or padded with lent
  words never moves it. Until 2026-11-11 a tower that reached 0 while the loop still held cards
  was set back up to the loop's size (`afterTowerEmptied`), and a dry session climbed out by
  itself (`DRY_CLIMB_DELAY_MS`); both are gone. The count stays exact because the flp now deals
  only off-cooldown cards before it lends — the same cards the tower counts. A correct mark
  comes off at the swipe, even one the server later drops on cooldown (rare now: a card marked on another surface
  mid-visit). The card then leaves the loop, so it comes off once and does not come back
  (`useWorkingLoop.ts` → `handleCardDismiss`); the climb-out reconcile corrects it.
- **The platform fades** (`useTowerStudy` → `platformOpacity`;
  `DeckTowerPlatform` `fadeOpacity`, `keepDeck`). Every session is studied on the bare sky.
  The studied world's platform — the slab, the pawns, the plate, the lever, but NOT the
  deck — fades out ON THE DIVE and back in on the climb, on the dive's eased position
  (`platformOpacity` = 1 − `e`, 0 while the camera is down; through IsoPlatform `fadeStyle`).
  The deck stays: for the whole visit (`keepDeck`) IsoPlatform stops fading its children as
  one group (`fadeChildren={false}`) and every depth-sorted layer but the deck — pawns,
  lever, the sky traffic's `behind` / `front` — takes the fade on its own wrapper
  (`DeckTowerPlatform` → `layerFade`). The deck keeps its slot in the draw order at full
  opacity, riding the bob — only its floor shadow takes the fade
  (`.deck-tower-page__kept-deck` rule, `--platform-fade`). So the camera still lands on the
  count card, it still slides off (`uncovering`) and back on (`covering`), and the session's
  own fade-in and fade-out (`sessionOpacity`) stay hidden under it. Because the deck keeps
  its slot, a pawn or the lever in front of it stays in front of it while it fades. Every
  layer is wrapped the same way in and out of a session, so a session starting re-styles the
  wrappers without remounting the pawn. The plate and the lever stay where they stand and
  fade with the platform; both ignore taps while a session is up (`study.active`).
  The one time the deck is hidden is while the cards over it are pulled down for the study group's
  chat (`setDeckHidden`, [STUDY_GROUPS.md](./STUDY_GROUPS.md) § 5a); the climb always shows it again.
  The camera does not follow the tower: a mark, undo or cleared game card only changes the
  count (`setCards`), and `climbOut` settles the camera on the tower's real top before it
  flies out. The sky is held at the tap's altitude for the whole session, so it stays put too.
- **Hint labels on the card** (`FlashcardsLearnPage/styled.ts` → `SwipeHintLabel`,
  `FlipHintLabel`, `LastCardLabel`; rendered by `FlashCardSection.tsx`).
  - ← Incorrect / Correct → sit INSIDE the inner beige panel, in its top-left / top-right
    corners: `SWIPE_HINT_PANEL_GAP_PX` in from the panel's top and side edges, i.e. past the
    cream rim (`--card-stock-inset`). They were in the rim until 2026-12-17 (owner).
  - "Tap to flip" and "Last card!" are centred in the card's top band (`--card-hint-band`,
    `card/cardStock.ts` → `cardStockVars`), which is the cream rim.
  - All of them are children of their card's SLOT, so they shake, drag and fly off with the
    card (the 3D flip is inside `CardFace`, so it does not turn them). A shake remounts the
    slot, so the entrance is an animation (a fade in place, no movement) played only by the shake that first raises the label
    (`hintEntry` → `fadeIn`). A card swiped with the swipe labels up keeps them as it flies
    (`outgoingHadSwipeHint`), except on the tuck, whose slot already shows another card.
- **The climb** (the back plate in the bottom-right corner — § The buttons — the lent-card sort offer no longer stands in the way; it opens on the tower once the climb lands, docs/PROVISIONAL_CARDS.md § 5 "On flp" — a dry session no longer climbs out by itself, § Running out of ready cards). That is the ONLY way out: a tap on the bare space round the card does nothing (it was Back until 2026-11-21, `handleTowerOffCardTap`, removed so a stray tap can't end a study). The dive
  in reverse (`CLIMB_MS` 480; a climb that cuts a dive short flies back from where it
  had got to), after the count card is back on (`covering`, above; skipped at 0 cards — there is
  no count card to put back). The tower header
  remounts and fades back in, the session's header and buttons fade out and
  unmounts at the end, the footer returns. Then `climbedOut` HOLDS the tower at the
  session's count and re-reads the bar's counts (`useFlpReadyCounts.reload`); when they
  land, `resolveRecount` plays a sky drop to a higher figure (the focus lever's path) and
  simply stands at a lower one, with no collapse (§ Tower resizes). Every world reconciles. The refit from the frozen
  session frame keeps the altitude (`keepClimbFor`).
- **The backdrop** is NOT altitude-aware during a session: `studyAltitudeY` is the
  view's middle at the tap (`study.startMidY`), held constant until the session ends, so
  the sky and its stars keep the colour they had at the tap through the dive, the
  session and the climb (it used to follow the camera down to the tower's top on `e`,
  bringing a tall tower's sky back from space mid-dive). Time of day and a world pan's
  palette still repaint it.
- **The session.** It is `FlashcardsLearnPage` itself, lazily loaded and memoised
  (`StudySession`), with its required `tower` host (`FlpTowerHost`): the host's world in
  Mix (the working-loop request is `{ world }`), `onExit` instead of a navigation, transparent backgrounds, `TowerStudyHeader` (the flp header's Customize pencil — CARD_ICON_LAYOUT.md § "Entry point" — undo
  and narration controls — no back arrow since 2026-12-13, see § The buttons → the back plate — plus the tower's own platform toggle, in the tower's white-on-sky PageHeader style, with
  **no title** — dropped 2026-11-08 to free the row for controls; `PageHeader`'s `title` is optional for it), and the
  card stack as the tower's top card (the next two cards wait flush under the current one; an
  incorrect swipe is tucked back into the deck; flips at `TOWER_CARD_FLIP_MS`). There is
  no routed flp: `/flashcards/learn` was deleted, and the flp renders only here. The
  stack's three slots, the tap/swipe classifier, its locks and the fly-out timing:
  [FLP_CARD_GESTURES.md](./FLP_CARD_GESTURES.md).
- **The card stock** (`src/features/flashcards/card/CardFace.tsx`;
  `src/features/flashcards/card/cardStock.ts` → `cardStockVars`, applied by
  `FlashCardSection.tsx` → `FLP_CARD_STOCK_VARS`;
  `src/features/flashcards/constants.ts` → `FLP_CARD_STOCK_INSET_RATIO`,
  `FLP_CARD_PANEL_RADIUS_RATIO`). Every face is card stock (the card view's hero card
  wears the same `cardStockVars`, § "The card view"). Both faces of every
  session card are the tower's IsoCard stock: a cream rim (`COLORS.cardFace`) around a beige
  printed panel (`COLORS.cardBeige`), inset `FLP_CARD_STOCK_INSET_RATIO` of the card's width
  on every side (= IsoCard `FACE_PAD` / `CARD_W`), the panel's corner
  `FLP_CARD_PANEL_RADIUS_RATIO` (= IsoCard `PANEL_RADIUS` / `CARD_W`). No hairline and no drop shadow — the tower's cards have neither. A custom
  `cardColor` (advanced layout) fills the panel, not the rim, and the card's content is clipped to the
  panel (`--card-panel-clip`, CARD_ICON_LAYOUT.md § "Where the clip lives"). Fixed tokens,
  not the theme's `flashCard`. (Not washed at night — § Time of day → "The wash".)
  See TOWER_STYLE_SHIFT.md § "Card stock".
- **The buttons.** The session's page button, the `More Info` pill, is the tower's floor-plate push button redrawn in
  HTML (`src/theme/towerPlate.ts` → `towerPlateSx`):
  a WHITE plate (`FlpTowerHost.plateTones` = `bandMaterial(COLORS.white)`,
  `useTowerStudy.ts` → `STUDY_PLATE_TONES`: white face, walls stepped down to light greys), seen from the
  straight-down camera as a face over one wall (`PLATE_WALL_PX` 5 ≈ `RAISED_HEIGHT`) with a
  `SHADOW.chip` contact shadow, the hairline rounded edge in its straight-lip form (a 1px top
  rim light, a 0.5px fillet over the wall — `roundedEdgeRimLightTop` / `roundedEdgeFilletDown`,
  docs/designGuidelines.md § "The rounded edge") and the plate's print (ink, bold, upper-case, tracked). A
  press SNAPS the face down flush and back up with no transition — the app's raised-key
  press (`src/theme/keycapPress.ts` → `keycapPressSx`; every HTML keycap snaps since
  2026-10-29); the in-scene plate is decorative and never presses (since 2026-12-13). No `COLORS.border` outline, like the scene's plate.
  Wired through `MoreInfoPill` `plate` (`styled.ts`). While the card is not a word (a game break, the
  out-of-ready-cards card, or the last card just passed — `useWorkingLoop.ts` → `frontVacated`)
  it stays drawn but greyed and inert at opacity 0.32, and so does the header's Customize pencil
  (`FlashcardsLearnPage` → `cardActionsDisabled`). Customize pressed while the question face is
  up flips the card first (`revealAnswer`), then waits for the flip to land before opening
  the fie ([CARD_ICON_LAYOUT.md](./CARD_ICON_LAYOUT.md) § "Entry point"). Compare is inside the
  eip ([WORD_COMPARE_FEATURE.md](./WORD_COMPARE_FEATURE.md)); the rail that held it above the
  card is gone (2026-12-17), its strip kept clear (`CARD_SLOT_TOP_STRIP_PX`).
  - **The back plate** (owner 2026-12-13: replaces the study header's back arrow). The shared
    `FloatingCornerPlate` (`src/components/FloatingCornerPlate.tsx`) with
    `placement="absolute"` and `walls="down"`: the cards page's gold floating plate
    (`COLORS.gld`, wall `gldFrame`, ink `logout` glyph — an exit sign, a door with an arrow
    leaving it: "leave the session", where a back or up arrow read as "the last page", which is
    not how a learner reads the dive. Owner 2026-12-13, after `arrow_back`,
    `keyboard_double_arrow_up` and td's own `stacks`, which did not read as an exit) in its ONE-SIDED form — wall,
    detached cast shadow and press all straight down (`theme/floatingPlate.ts` → `walls`),
    because the study camera looks straight down (the floor plate's one-wall rule). Placed like the cards page's up plate (§ The cards page → "The up
    plate"): its face 20 px in from the screen's right edge (`FLOATING_CORNER_PLATE_EDGE_PX`)
    and 12 px over its floor (`FLOATING_CORNER_PLATE_FLOOR_GAP_PX`) — here the screen's bottom
    above the home indicator (`SAFE_BOTTOM`), since the flp is footerless. It calls
    `handleBack` (the climb). Hidden (`gameBreak.areaMounted`) while a game break's area is
    up: the break's own header row draws its back arrow (GameBreakChrome, FLP_GAME_BREAKS.md).
    Not disabled while the card is not a word, unlike the other buttons: leaving is always open.
- **The lettering.** The session's button labels (`Compare`,
  `More Info`) are set in 975 Maru SC
  (`src/theme/towerPlate.ts` → `TOWER_STUDY_FONT`, which is `FONTS.cjk`), overriding only the
  family: size, weight, case and tracking stay as each control defines them. The face ships
  one weight, so semibold and bold labels are browser-synthesised. acp and game plates keep their own faces. The header title stays in `FONTS.sans` and the
  minute-points count in `DATA_TYPE` (sans, tabular figures). The audio chip is NOT 975 Maru: since 2026-11-18 the
  shared chip skins (`outlinedChipSx`, `boxedChipSx`) letter it in the header title's sans (below).
- **The header buttons.** Customize and undo (`TowerStudyHeader`) are td's card view's header
  buttons: the `outlined` `HeaderIconButton` (36 px box, 12 px corner, 22 px glyph) with glyph
  and 1px ring in the sky's white — white rather than `COLORS.border`, which is a paper
  hairline and goes muddy on the sky.
- **The audio chip.** The narration chip is the same box with a word in it: `AudioModeChip`
  `skin="boxed"` (`src/components/pageHeaderSizing.ts` → `boxedChipSx`, which reads the icon
  button's own sizes), white `ink`, no fill, 13 px semibold label in the page header title's face
  (`PAGE_HEADER_TITLE_FONT`). The label alone carries the state, centred in a box sized to the
  longest label (`fitLabels`), so cycling never resizes it. It is NOT a plate: it was a grey
  floor plate until 2026-10-26, stripped because a filled chip drew the eye off the card. A
  game break's header row draws the smaller outlined pill at the same spot instead
  (FLP_GAME_BREAKS.md § 6), as does every other surface (docs/AUDIO_PLAYBACK.md § The chip). The row is
  `TOWER_STUDY_ROW_PX` tall, which the break row and the break games' top clearance derive from.
- **Reduced motion** is not handled yet: the dive and the climb always play
  ([DEFERRED_WORK.md](./DEFERRED_WORK.md)).
- **Tap responsiveness** (2026-10-30). Opening the eip from `More Info` costs a blocked frame
  (no network: `useEipTabs.openForRoot` seeds the root tab from the in-memory entry), so
  the tap path is built to show its press first and to keep that frame small:
  - **Press on pointerdown, held ≥ `KEYCAP_MIN_HELD_MS`** (100 ms) — every plate
    presses through the app-wide keycap delegate
    (`src/utils/keycapPressDelegate.ts`; EIP_SHEET_GESTURES.md § Add key → "Every raised
    key presses through one delegate"), which sets `KEYCAP_PRESSED_CLASS` on the DOM with
    no React render. The tap that opens the eip — More Info
    (`FlashcardsLearnPage` → the `MoreInfoPill` `onClick`) —
    runs through `src/utils/afterNextPaint.ts` → `afterNextPaint`, so the pressed frame
    paints before the mount.
  - **The card stack does not re-render** for eip state: `FlashCardSection` is
    `React.memo`'d, and `FlashcardsLearnPage` keeps its props identity-stable ("Stable
    props for the memoised FlashCardSection": event handlers via
    `src/hooks/useEventCallback.ts` → `useEventCallback`, a memoised `cardTopRail`, and
    `useCardIconEditor` → `displayCurrentEntry` / `displayNextEntry` memoised). The writing
    card's `renderFace` is NOT stabilised (it renders, so it must change), so writing
    sessions still re-render the card each page render.
  - **Only the active eip pane mounts on open** (`InfoCardPanelBody.tsx` →
    `OFFSCREEN_PANES_WARM_MS`, `panesWarm`; EIP_SHEET_GESTURES.md).
  - **The sheet opens with a transform slide**, not a height animation (`SheetPanel.tsx` →
    "Entry slide"; EIP_SHEET_GESTURES.md).
  - **No SVG filter over the session**: the night wash's `feColorMatrix` filter was cut
    (§ Time of day → "The wash").

## Loading feedback

`src/components/PawnLoader.tsx` (`PawnLoader`), `src/components/overlayHost.ts` (`dialogContainer`),
`src/features/deckTower/DeckTowerPage.tsx` (`loadingLabel`, `countsFailed`, `retryCounts`),
`src/hooks/useFlpReadyCounts.ts` (`failed`), `src/features/deckTower/iso/IsoCardImprint.tsx`
(`variant`), `src/features/flashcards/FlashcardsLearnPage/FlashcardsLearnPage.tsx`,
`src/features/discover/AddCardsPage.tsx`, `src/App.tsx` (`RouteChunkFallback`),
`src/components/bootCover/SkyBootCover.tsx`,
`src/features/flashcards/writingNotebook/NotebookGrid.tsx` (`jump`, `seeking`);
the study session's own waits: `FlashcardsLearnPage.tsx` (`loaderAllowed`),
`src/features/flashcards/FlashcardsLearnPage/gameBreak/useGameBreak.ts` (`PLAY_WAIT_TIMEOUT_MS`),
`src/features/flashcards/FlashcardsLearnPage/gameBreak/GameBreakArea.tsx` (`loaderAllowed`),
`src/features/flashcards/FlashcardsLearnPage/useEipTabs.ts` (`drillPending`),
`src/features/flashcards/FlashcardsLearnPage/useWritingFlashcard.tsx` (`guideLoadingFor`),
`src/components/handwriting/HanziGuide.tsx` (`onLoadingChange`),
`src/components/ProvisionalSortOffer.tsx` (`showLoader`).

`PawnLoader` is the app's generic loading mark: a 72 px white disc centred on the screen, outlined
by `COLORS.border`, with the resting pawn in ink at its centre. A 3 px ink runner line with a
fading tail (a conic gradient masked to a ring, capped by a round dot at its head) laps the rim
once a second. It is a `pointer-events: none` overlay with `role="status"`, portalled into the phone frame
(`dialogContainer()`) and pinned `position: absolute; inset: 0` there, the host and pinning every
dim and Dialog uses. So it centres on the phone card on desktop and on the full-bleed frame on
mobile, and a transformed page ancestor cannot capture it. Outside any frame it falls back to
`body` + `position: fixed`. Nothing is drawn for the first `delayMs` (default 800 ms, `DEFAULT_DELAY_MS`; counted from mount, or from the
`performance.now()` time `delayFromMs` names), so fast
loads never flash it. After that it fades in. It keeps spinning under prefers-reduced-motion,
because it is the only sign that work is still going on.

It is shared (`src/components/`) because several features use it (the tower, the study session, Add Cards, the Writing Notebook, the route-chunk fallback). `components/` may not import the
tower's iso kit, so its pawn is a **snapshot** of `pawnFigure(…, REST_POSE)` (`PAWN_BODY_PATH`,
`PAWN_HEAD`), not drawn live. The file's comment says how to regenerate it if the pawn's
proportions change.

**Where it shows:**

| Wait | Where | Condition | Label |
|---|---|---|---|
| The tap landed, the session is not ready | `DeckTowerPage` → `loadingLabel` | `study.phase === "preparing"` (useTowerStudy; dives anyway at `PREPARE_TIMEOUT_MS`) | "Opening your session" |
| The world's tower has no figure yet | `DeckTowerPage` → `loadingLabel` | `towerCounts[worldId] === undefined`, not behind the launch cover or the home stage (`towerHeld`), no session up, not `countsFailed` | "Loading your cards" |
| A held tower awaiting its re-read (focus lever confirm, climb-out, tab return, opening at the last height) | `DeckTowerPage` → `loadingLabel` | `resize.holdVersion !== null` and still equal to the world's counts `version` (`resolveRecount` has not run), not behind the launch cover or the home stage (`towerHeld`), no session up | "Updating your cards" |
| Removing a card from Learning in the card view | `src/features/deckTower/cardView/TowerCardView.tsx` → `handleDelete` | `actionLoading`. `removeFromLibrary` is retried quietly first; a failure then re-enables the button with no message of its own (the card visibly stayed — NOTIFICATIONS.md § 3a) | "Removing card" |
| The focus lever's switch saving | `useFocusLever` → `dialog` | `saving` (z 1301, over MUI's modal layer). `setFocusMode` is retried quietly first; a failed save closes the dialog and raises the `focus-mode-save-error` notice (NOTIFICATIONS.md § 3a) | "Saving focus mode" |
| The session's deal (re)loading | `FlashcardsLearnPage` whole-page loading branch | `loading && !readyOutUp`, and only on the studied session once its count card is off (`!parked && !tower.cardsCovered`): the loader portals out of a parked layer's clip, and while the card is covered the tower's own loader covers the wait | "Loading your cards" |
| Play tapped, the break's board not yet prefetched | `FlashcardsLearnPage` (`breakPlayPending`) | `loaderAllowed`, `gameBreak.phase === "title"`. Play keeps its label, disabled and greyed (opacity 0.32, the session's disabled-plate look); after `PLAY_WAIT_TIMEOUT_MS` (8 s) useGameBreak gives the prefetch up and re-enables Play (FLP_GAME_BREAKS.md § 2) | "Loading the game" |
| A break game's code chunk still downloading as it opens | `GameBreakArea` → Suspense fallback | `loaderAllowed` prop. Rare: `startPlan` preloads the chunk | "Loading the game" |
| A word tapped inside the eip (breakdown / used-in / example segment), its lookup in flight | `FlashcardsLearnPage` (`eip.drillPending`, useEipTabs) | `loaderAllowed`, eip open. A failed lookup is still silent | "Looking up the word" |
| Back tapped after reviewing lent cards, the sort offer's lookup in flight | `ProvisionalSortOffer` → `showLoader` (flp passes `loaderAllowed`) | an empty or failed lookup carries the Back tap through (`onNothingToOffer`) | "Checking your borrowed cards" |
| A writing card's character outline downloading | `useWritingFlashcard` → `overlays` (`guideLoadingFor`, reported by `HanziGuide` → `onLoadingChange`) | `loaderAllowed`, only the FRONT card, only faces that draw a guide; a failed load ends it (cell stays blank) | "Loading the character" |
| Add Cards' first load / next pack | `AddCardsPage` (`loading`, and `!currentPack && !exhausted`) | | "Loading cards" |
| The notebook's "Next empty" lookup | `NotebookGrid` → `jump` (`seeking`) | the `GET /nextEmpty` call is out (the button also stays disabled) | "Finding the next empty cell" |
| A page's code-split chunk downloading | `App.tsx` → `renderRoute`'s Suspense fallback (`RouteChunkFallback`) | not while the boot cover is up (it covers that wait, and the loader's z 1300 would paint over its 200) | "Loading page" |
| A cold start loading (the main bundle, the page's chunk, td's hold) | `SkyBootCover` (the boot cover, LAUNCH_SCREEN.md § The sky cover) | while the cover is up and not yet leaving; the delay counts from navigation start (`delayFromMs={0}`), so the bundle's download counts toward it. Drawn over the boot sky | "Loading" |

**The session's gate (`loaderAllowed`).** Every loader mounted from inside the study session is
gated on `FlashcardsLearnPage` → `loaderAllowed` (`!parked && !tower.cardsCovered`): the loader
portals out of a parked session's `clip-path`, so ungated it would show over the tower from a
background session; while the count card covers the cards, the tower's own loader speaks for the wait.

The tower's two waits share one loader so they never stack. Main rarely shows the second: it opens
held at its stored height (§ "Opening at the last height"), which counts as a figure. Feature
testers can hold the loader up with the "⏳ Loader" chip (`LoaderPreviewChip`, § "Feature-tester rows").

### Counts that fail

A genuine zero is a **successful** `flpReadyCounts` response whose bands are all 0. A failure is a
fetch that throws. `useFlpReadyCounts` keeps the two apart: a failure leaves `loaded` false and
sets `failed`. Before 2026-11-23 it set `loaded` anyway and the tower read the empty counts as a
false "0 cards". `failed` is reported only while no fetch has ever succeeded: a later failed
re-read (climb-out, focus lever, tab return) keeps the last good figures, so the worst case there
is a stale count, not a false zero.

On a failed count (`countsFailed`: the ready counts' `failed`), the tower draws the stack at 0 and prints the
**retry imprint** ("↻ retry", `IsoCardImprint` `print` `retry`) in its footprint. The footprint is
the tap target (`retryCounts`). It calls `reload`, which clears `failed`, so the loader
shows while the re-fetch runs. The launch cover treats a failed count as settled (`launchReady`) and opens onto
the retry imprint. A main tower held at its stored height lets the hold go when the failed fetch
settles (`resolveRecount` finds no figure) and shows the retry imprint too.

## Running out of ready cards

`server/services/OnDeckVocabService.ts` (`canLendProvisional`, `getDistributedWorkingLoop`,
`getNextLibraryCardWithFallback`, `refillWorkingLoop`), `server/controllers/OnDeckVocabController.ts`
(`getDistributedWorkingLoop`, `getLoopRefill` — the `lend` query param),
`server/routes/flashcardRoutes.ts` (`POST /api/flashcards/mark` — the `lend` body field),
`src/api/workingLoop.ts` (`WorkingLoopRequest.lend`), `src/api/flashcards.ts`
(`MarkFlashcardRequest.lend`), `src/features/flashcards/FlashcardsLearnPage/useWorkingLoop.ts`
(`lendMode`, `enableLend`, `resetLend`), `FlashcardsLearnPage.tsx` (`readyOut`, `loopDry`,
`onReadyOutCardGone`, `readyOutNext`, `readyOutBacking`, `readyOutLook`, the parking effect),
`ReadyOutCardLayer.tsx` (`ReadyOutKind`, the copy, `LEND_PLATES`, `LendCardActions`, `backing`, `look`),
`FlashCardSection.tsx` (`readyOutCard`, `readyOutBacking`, `readyOutLook`, `readyOutLend`),
`gameBreak/interimCardPlate.ts` (the `lend` card's three plates),
`useTowerStudy.ts` (`onMarked` / `onUndone` with `lent`; `focusedWorlds` → `FlpTowerHost.focused`; `readyBandCounts` → `FlpTowerHost.readyBandCounts`, read by the hint pawn's deck-review line — docs/HINT_PAWN.md § Deck review; `nextReadyAt` → `FlpTowerHost.nextReadyAt`; `onAddCards` → `FlpTowerHost.onAddCards`),
`src/hooks/useFlpReadyCounts.ts` (`nextReleaseAt`), `DeckTowerPage.tsx` (`addCardsFromStudy`).

The tower is studied **to the bottom**. The flp serves the learner's own **off-cooldown**
cards and nothing else until they are spent — so every right swipe takes one off the tower,
and the tower reaches 0 exactly when they run out. What comes after is the flp's business,
announced by a card in the stack:

- **No cooling cards, ever.** Neither the deal nor any refill serves a card still on
  cooldown. (Until 2026-11-11 a short loop was padded with the learner's own cooling cards —
  the old "borrow, cool, lend" ladder, docs/PROVISIONAL_CARDS.md § 4b. Their marks were
  dropped, they cycled forever, and the tower counted them down and then reconciled back
  up on the climb-out.)
- **The lend switch.** Lending is off at the start of every visit. With it off, a loop that
  runs short stays short, and an empty one is the trigger. The switch is the flp's, held with
  the loop it governs (`useWorkingLoop` → `lendMode`), and travels on the deal (`?lend=1`),
  the break refill (`?lend=1`) and the mark (`lend: true`); the server lends only with it on
  AND outside a focused world (`canLendProvisional`). The deal's baseline top-up
  (`ensureBaselineForSurface`) is gated the same way, so even a brand-new learner studies
  their own cards first. It is reset when the visit ends (the flp's parking effect →
  `resetLend`, which re-deals from the learner's own ready cards for the next visit).
- **The trigger** (`loopDry`): the session is being studied, its deal is loaded, it has no
  card, and no game break is up. With the switch off, the flp turns it on (`enableLend`,
  which flips `loading` in the same batch so the next render already waits on the new deal)
  and shows the **`pending`** card. It wears the face the backing card promised (below,
  `readyOutLook`: `done` in a focused world, else `lend`) but stays static until the deal
  lands; with no face it is blank card stock, with a spinner only if the deal is slow.
- **`lend`** — the re-deal came back with cards: "End of the deck!" (title only) — or
  **"Empty deck!"** when the visit ran dry before showing a single card, i.e. a tap on an
  empty tower (`visitSawCard`, captured as `readyOutEmptyDeck` when the switch turns on;
  `LendCardActions.emptyDeck`). Under it three numbered plates in sentence case (the plate
  print's uppercase is undone) at `SIZE.subtitle` (18px, a step up from the other interim
  plates), each its own hue — blue / green / red, the Follow tab's tile
  hues (`LEND_PLATES`); they wrap rather than clip (46px is their floor, not their height):
  - **1. Continue studying** (blue) throws the card off; a swipe
    either way does the same from the release point. Study then carries on with lent words.
  - **2. Add more cards** (green) leaves the session for acp (`FlpTowerHost.onAddCards` →
    DeckTowerPage `addCardsFromStudy`, the menu row's Add Cards dash). No keep offer is
    queued: acp is where cards are added.
  - **3. Call it a day!** (red) is the back exit (`handleBack`: the climb-out, and the keep offer if
    lent cards were reviewed). Under it, "Your next card comes off cooldown in 2h 15m": the
    world's next release from the tower's ready counts (`useFlpReadyCounts` →
    `nextReleaseAt`, its 24 h schedule; `FlpTowerHost.nextReadyAt`), whole minutes rounded
    up, re-read every 30 s. No cooling card within 24 h → no caption.

  A tap elsewhere on the card does nothing (until 2026-12-22 the card had one "Got it!" plate
  and a tap anywhere threw it off; with three choices a stray tap must not pick one). It
  marks nothing and has no undo. Off-cooldown cards still come first: a card coming off
  cooldown mid-visit rejoins the loop through the ordinary refill before any lent card.
- **`done`** — nothing to deal even with the switch on: a focused world (it never lends —
  [FOCUS_MODE.md](./FOCUS_MODE.md)), the writing world (it never lends either: its deck is
  the characters of the learner's own words — WRITING_PRACTICE_REWORK.md § 3d), or a
  dictionary with nothing left to lend. "Done for the
  day!" — title only, no subtext — celebrated by a one-shot confetti burst
  (`src/components/ConfettiBurst.tsx`) that plays as the card turns `done`. It stays put; the
  card has no button of its own: the learner leaves with the back plate in the bottom-right
  corner (`handleBack`). Exception: a spent focus set with more cards ready reads "Set
  complete!" over a **Do another N** button, which deals them and flies the card off
  ([FOCUS_MODE.md](./FOCUS_MODE.md) § 3a; `readyOutAnother`, ReadyOutCardLayer `another`). A session that never lends (`FlashcardsLearnPage` →
  `neverLends`: focused, or the writing world) never sees the `lend` card.
- **The card behind the last card** (`readyOutBacking`, ReadyOutCardLayer `backing`). While
  the loop holds one card there is no word behind it, so the card that comes next is drawn
  there: under every slot (z-index 0, first in the DOM), static, no touches, no confetti. Its
  kind is `readyOutNext`: `lend` unless the switch is already on or the world is focused
  (`FlpTowerHost.focused`, from the tower's ready counts' `focusOn`), then `done`. It shows
  behind the dragged front, through the last card's wrong-swipe return, and in the empty
  frame of the render the loop runs dry in; the top card then lands on it with the same face.
  The guess is wrong only when the dictionary has nothing left to lend (it said `lend`, the
  deal says `done`): the top card corrects it. Not during a game break, whose card takes the
  back position.
- **While a card is up** the word under it is hidden in every other way too: no narration,
  no word-tools rail, More Info disabled, undo locked (the re-deal clears the snapshot
  anyway). The card is a layer over the word slots at z 4, like the game break's card
  (FLP_GAME_BREAKS.md § 5) and in the same card stock.
- **The tower never hears of it.** Its count stays at 0 through the whole lent stretch:
  lent cards don't move it (`onMarked(isCorrect, lent)`), and nothing refills it. The
  climb-out's reconcile picks up any card that came off cooldown meanwhile.
- **The empty tower.** A tap on the "0 cards" imprint starts a visit (§ Tap to Start); the
  "do another N" imprint of a spent focus set deals cards instead (FOCUS_MODE.md § 3a). The
  world's parked deal is empty, so the dive lands with no count card to slide off (`uncovering`
  is skipped at 0 cards) on the `pending` card, which becomes `lend` (or `done`).
- **The lent-cards notice is gone from the flp.** The generic `ProvisionalCardsNotice` that
  announced lent cards on arrival was replaced by the `lend` card. The end-of-visit offer to
  keep the lent words reviewed (`ProvisionalSortOffer`) still gates the way out.

## Cards seen today

The app counts the learner's **unique cards seen on a streak day** (the 4 AM-bounded local
day, `server/shared/streakDay.ts`) per language, and the flp celebrates every
**`CARDS_SEEN_MILESTONE` (25)** of them.

**What counts.** Every vet row with a mark written today from any surface: the flp in any
world, or a game. A card marked in several worlds counts once. Incorrect marks count;
suppressed marks (cooldown) write nothing and so do not. Lent (provisional) cards count.
Writing fan-out marks (`viaWord`, a character marked through its word) do **not**, because
the learner saw the word, not the character's card. Undo removes its mark, so it takes the
card back out.

**No log, no table.** The count is derived from `typedMarkHistory`. A card marked today always
has that mark among the newest per track, so the 8-mark window cannot drop it. The query
unnests each track and counts a row once if any mark is new enough (≈ 45 ms on dev for a
1.7k-card deck).

**Wire.** `CardsSeenToday { day, count }` (`server/contracts/wire.ts`), served two ways:
- On an flp mark's response, as `cardsSeenToday`, when the request carries `tz`
  (`markFlashcard({ wantCardsSeenToday: true })`; only `useWorkingLoop` sets it). The games
  leave it off, so their marks skip the query. The route starts the count right after the
  mark commits and awaits it at each reply, so it runs alongside the refill pick instead of
  in front of it. Null when the mark was suppressed or the count failed (it never fails the
  mark).
- `GET /api/flashcards/cardsSeenToday?language=&tz=`, read when a session opens (the
  baseline) and when a game break's results card lands.

**The celebration** (`useCardsSeenMilestone`). Every count learned goes through
`advanceMilestone`: the first count only sets the baseline (today's milestones already
reached do not replay); a new highest multiple of 25 celebrates; a lower or equal one does
not, so undo-then-re-mark across a line celebrates once; a later streak day (the 04:00
roll-over mid-session) resets the baseline; a reply from an earlier day is ignored. Where it
plays depends on the game break's phase:

| Break phase when the milestone is learned | Celebration |
|---|---|
| none, `title` (the break's offer card), `skipping`, `leaving` | Over the card stack at once: `CardsSeenMilestoneBurst` (the "Done for the day!" confetti + a "25 cards seen today!" label centred on the card in that card's title type and spot, `styled.ts` → `MilestoneLabel`). A card that crosses the line and opens a break therefore celebrates, then breaks. |
| `growing`, `playing`, `shrinking` (the game has the screen) | Held, then shown on the break's results card |
| `results` | On the results card (`GameBreakResultCard` → `milestone`), [FLP_GAME_BREAKS.md](./FLP_GAME_BREAKS.md) § 5b |

The game's own marks do not report the count, so the results card re-reads it on landing.
The milestone line may appear a moment after the card lands.

Code: `server/dal/implementations/VocabEntryDAL.ts` → `countCardsMarkedSince`;
`server/services/FlashcardMarkService.ts` → `cardsSeenToday`;
`server/routes/flashcardRoutes.ts` (`/api/flashcards/mark`, `/api/flashcards/cardsSeenToday`);
`src/api/flashcards.ts` → `markFlashcard`, `fetchCardsSeenToday`;
`useWorkingLoop.ts` → `onCardsSeenToday`; `useCardsSeenMilestone.ts` → `advanceMilestone`;
`CardsSeenMilestoneBurst.tsx`; `FlashCardSection.tsx` → `milestoneBurst`;
`FlashcardsLearnPage.tsx` → `cardsSeen`.

## Scrolling: two pages

Owner, 2026-12-07: td's scrolling is **two pages, each its own scroller**, with real ends.

```
  ┌ VIEWPORT (clips) ─────────────────────────────────────┐
  │ ┌ TRACK (translateY = the pager's offset) ─────────────┐ │
  │ │ page 0  TOWER scroller — its bottom IS the platform │ │
  │ │ page 1  CARDS scroller — its top IS the cards page's top │
  │ └───────────────────────────────────────────────────┘ │
  └─────────────────────────────────────────────────────────┘
```

**Why.** Until 2026-12-07 the tower and the cards page shared one native scroller, so the line
between them was not a real scroll end. Everything that made it feel like one — a stop pinning
flings to the platform line and the cards line, a snap zone gliding a resting scroll to one of
them, overflow-hidden frames to kill momentum, a momentum guard — fought the browser's own
momentum from JavaScript, a frame late and differently per browser: a launched scroll stuttered
back, the band and momentum fought, and a fresh scroll after a stop was slow to respond. As two
scrollers, a fling stops at each page's ends **natively**, and nothing is ever locked.

**The ends.** Every end is driven by the learner's own PULL past it, never by momentum — a fling
that coasts into an end just stops (`src/hooks/useScrollEdgeBand.ts` → `useScrollEdgeBand`, one
mode per end):

| End | Mode | What a pull past it does |
|---|---|---|
| Tower top | `"band"` | The drawn rubber band; a fresh pull goes home (HOME_SCREEN.md § Back to home) |
| Tower bottom (the platform) | follow → `pager.towerBottom` | The cards page rises 1:1 under the finger |
| Cards top | follow → `pager.cardsTop` | The tower page comes back down 1:1 |
| Cards bottom | `"band"` | The drawn rubber band |

- **Touch.** A finger at an end that keeps pushing past it drives the end — whether the drag
  started there or reached it mid-drag, so a drag down the tower that reaches the platform and
  keeps going carries straight on into the cards page, as the one scroll did. Reversing hands the
  scroll back to the browser.
- **Wheel / trackpad.** A **gesture** that started at the end drives it (its release speed is
  reported in the end's own frame — a sign slip once made every trackpad flick off the platform
  read as flicking back and spring back); one that coasted in (a
  trackpad's momentum tail) never does, and no pull ever starts from a momentum delta. Gestures
  and momentum are read out of the stream by `src/utils/wheelInput.ts` → `createWheelGestureReader`,
  shared with the pull home (docs/HOME_SCREEN.md § "Back to home"). A new
  gesture starts on a quiet gap (`WHEEL_STREAM_GAP_MS`, 240 ms), on a change
  of direction, or on a stream that **rises again** after slowing: `RISE_RUN` (3) events in a row
  each with a bigger delta AND a higher speed (px/ms, over the events' own `timeStamp`s) than the
  last, to `RISE_FACTOR` (2) × the slowest speed it got, on a delta of at least `RISE_MIN_PX`.
  Momentum only slows, so that is a finger back on the trackpad. Momentum jitters: a long frame
  carries a bigger delta, a late-delivered event shows a higher speed. When one such jump counted
  as a rise, a fling that coasted to the top of the cards page restarted as a gesture AT the end
  and sailed on to the tower (owner, 2026-12-07). Each kind of jitter moves only one of the two
  measures, and alternates; a finger's ramp moves both, steadily. The last two exist for rapid
  swipes back and forth (owner, 2026-12-07), which never leave a gap: a Mac's momentum streams on
  for about a second, and every swipe after the first used to be refused as part of one stream.
  Released by a quiet gap (`WHEEL_RELEASE_MS`), by scrolling back, or by the gesture turning into
  momentum (`MOMENTUM_DECAY_RUN` events in a row each slower than the last, speed in px/ms — owner, 2026-12-07: momentum must not hold a
  pull).
- **Notched mouse wheel** (`isNotchedWheel`): may drive an end mid-stream (no momentum to guard
  against). A band stretches per notch; a page boundary commits after `FOLLOW_NOTCHES` (2) notches
  rather than dragging in 100 px jumps.

**The rubber band** (`"band"` ends). Owner, 2026-12-07: the ends give like iOS's, at most ~120 px,
**on every platform and input** — drawn by the app, since most platforms have no bounce (the
scrollers set `overscroll-behavior: none`, which also turns off iOS's). The scroller moves off its
edge on its CSS `translate` (td's `transform` stays free for the home shift) along
`BAND_MAX_PX · x / (x + BAND_HALF_PX)` (120, 140) — saturating, displacement-driven — and springs
back on release (`RELEASE_TAU_MS`); grabbing a springing band holds it. One rAF loop eases it
exponentially (no overshoot, no CSS transition). **A coast into an end does not bounce** (owner,
2026-12-07: the old impact bounce "doesn't interact well with momentum"; removed). The pull home
ends the band (`takeOver`) and carries its stretch into the shift (HOME_SCREEN.md § Back to home →
"The release carries on").

**The pager** (`src/features/deckTower/towerPager.ts` → `useTowerPager`). A boundary pull moves the
TRACK 1:1 (`move`, capped at a screen). A pull may **grab a glide in flight** (owner, 2026-12-07:
rapid swipes back and forth were dropped while the last swipe's glide ran): its first move stops
the glide where it stands and carries on from there (`pullFrom`, `pullBase`). It may likewise
grab the **other boundary's pull** before that one is released (a wheel pull lives on
`WHEEL_RELEASE_MS` past its last event): the reverse swipe wins, and the pull it took over is
marked `stolen`, so its later moves are ignored and its release only clears the mark. On release it
commits when the track stands
`PAGE_COMMIT_SHARE` (a quarter) of the screen from the page it leaves and is not flicking back,
or is a flick
(`FLICK_MIN_PX` at `FLICK_SPEED`) — `pageCommits`, tested in `__tests__/towerPager.test.ts` — else it
springs back. The settle glide is an ease-out whose starting speed matches the release
(`settleMsFor`, 180–420 ms), so a flick carries straight on. Taps glide with `goTo`
(`PAGE_GLIDE_MS` ease-in-out): the cards cue → the cards page; the cards page's up plate → `up`;
the footer's Flashcards tab, tapped on the cards page → `up` too, so it climbs one stop like the
up plate: from down the grid to the grid's top, from the top to the tower (a `useFooterTabOverride`
claim held only while `page === 1`; on the tower the tab is a plain no-op `navigate("/")`).
**The cards page always opens at its top** (owner, 2026-12-13): settling on the tower resets the
cards scroller's `scrollTop` to 0 (`towerPager.ts` → `settle`), so a swipe down, the cards cue or
a cards dot never returns to where the learner last left the grid — whichever way they went up,
including a world dot's jump from deep in the grid.
Every frame is written straight to the track's and the header layer's `transform`; the `page`
state changes only when a move settles (`aria-hidden` on the page off screen). A resize keeps the
offset on its page (`refit`). A pull cannot start while a pan, resize, study, the
launch / home cover or the card view holds the page (`enabled`), nor mid-glide.

**The header** (title, menu toggle, flame, avatar, tester chips, menu row — `deck-tower-page__header-layer`)
rides with the tower page: the pager writes it the track's offset, so it leaves with the tower and
the cards page's own sticky title row stands where it stood.

**Off** while a session is up or under the launch / home cover or the card view (`endsEnabled`);
bands are off under reduced motion (the page boundaries still work).

Code: `useScrollEdgeBand.ts` → `useScrollEdgeBand`, `EdgeFollow`, `EdgeMode`, `ScrollEdgeBand.takeOver`;
`src/utils/wheelInput.ts` → `createWheelGestureReader`, `isNotchedWheel`, `wheelPushPx`;
`towerPager.ts` → `useTowerPager`, `pageCommits`, `settleMsFor`, `PAGE_GLIDE_MS`;
`DeckTowerPage.tsx` → `pager`, `pagerTrackRef`, `cardsScrollerRef`, `endsEnabled`, `edgeBand`,
`goToCards`; `towerScroll.ts` → `platformScrollTop`, `heightAbovePlatform`.

## The cards page

Under the tower, one page down (§ "Scrolling: two pages"), is the world's card library. The data, the
filter keys' figures, the mini card, the windowed grid, the search field and the sort menu
are in [CARD_LIBRARY.md](./CARD_LIBRARY.md); this section is the page.

```
  ↑ the tower, the sky, space …
  ── platform ── (the platform LINE: the platform resting on the slab footer)
  ┌ Cards          ○▬○                  ┐ ← sticky title row (○▬○ = the world dots, § Worlds); becomes the page header
  │ [ Learning 212 ] [ Mastered 400 ]   │ ← filters (scroll away)
  │ [ Search your cards… (sort) ]  [▦]  │ ← search + sort + card-size toggle (scroll away)
  │  ▢  ▢  ▢                            │ ← the cards, three to a row (or two big ones)
  │  ▢  ▢  ▢                     [↑↑]   │ ← the up plate: a floating plate stuck over the footer
  └ …                                   ┘
```

- **The card-size toggle** (2026-11-29). Right of the search field, which gives up its
  width plus a 10px gap: an outlined `HeaderIconButton` (the sky's
  ink for glyph and ring). It switches the grid between `regular` cards three to a row and
  the `large` big-preview face two to a row (CARD_LIBRARY.md § "The big preview face").
  The glyph shows the layout currently shown (`grid_view` on 2 per row, `view_module` on
  3); its aria label still names the tap's action. Remembered **per device** (`localStorage` `deckTower.cardsPage.cardSize`), shared
  by all three worlds, so unlike search and filter it survives a world pan. A switch
  remounts the grid (its key carries the size) so the set re-arrives with its cascade.
  *Code:* `src/hooks/useGridCardSize.ts` → `useGridCardSize` (key `deckTower.cardsPage.cardSize`), `src/components/GridCardSizeToggle.tsx`;
  `TowerCardsPage.tsx` → `.tower-cards-page__card-size-toggle`; `src/components/miniCardStock.ts` →
  `TOWER_CARD_STOCKS`.
- **Per world.** Each world's page reads that world's bar (`useCardLibrary(world)`): the
  filter keys' figures and each card's mastery strip answer the same question as its tower. The
  page is keyed by world, so a pan mounts the next world's page fresh (search, sort and
  filter are per visit). It slides with the scene through a pan (`pan.sceneShiftX`, and the
  swipe's `paint` moves it with the svg), and a world swipe works from inside it too.
- **The filter keys.** Learning and Mastered are TWO-STATE KEYCAPS
  (`src/features/deckTower/TowerFilterKeys.tsx` → `TowerFilterKeys`, an adapter over the shared `src/components/FilterKeycaps.tsx`): rounded tiles
  (radius, padding, glyph-over-label-and-figure layout; no outline since 2026-11-06), painted like the floor plate of the same deck: face `TOWER_DECKS[deck].band` (`yelM`
  Learning, `bluM` Mastered — blue in every world, like the plate), on that plate's front
  wall (`plateWallSteps.right`, else `bandMaterial`'s), not washed for the time of day. A key
  pressed down STAYS down while it filters the grid; pressing it again lifts it. Same
  toggle-group contract (`useCardLibrary` → `toggleCardsFilter`: at most one key down;
  pressing the other moves the latch across). The wall is DIAGONAL — it shows below and to
  the right of the face, stepped 1px along (1, 1) like the mini cards' card stock
  (`miniCardStock` → `panelWall`), and the latch and the press move the face along that same
  diagonal. **Edge:** a hairline rounded perimeter (`keyShadow` →
  `src/theme/roundedEdge.ts` `roundedEdgeFillet` / `roundedEdgeRimLight`, 2026-11-08): one 0.5px
  wall copy half-way between face and wall colour over the solid wall, plus a crisp 1px rim light
  on the face's top-left edge — the same edge as the mini cards' card stock. Up: a 5px wall and the sky's cast shadow (`--tower-cards-ground-shadow`, 9px
  right and down). Latched: sat 3px down-right on a 2px wall, glyph at full ink. Colour never changes with state — no mute of the
  other key — so the latch's height alone says which is down (the eip Add key's "stayed down" idiom, `EipAddKey`). Held: flush, the app's snapping press (`keycapPressSx`, with `restX`/`pressedX` for the diagonal). The pair sits in the same 364px column as the search row and the grid (`TowerCardsPage` → `GRID_WIDTH_PX`, 28px sides), so its edges line up with theirs. Each key keeps its figure,
  right-adjusted. Until that figure has **loaded** the key shows an em dash in its place, never
  a 0 (0 is a real answer): `useCardLibrary` → `tileCount` returns undefined until its source
  hook has succeeded once (`useCategoryCounts` → `ok` for Learning, `useMasteredCounts` → `ok`
  for Mastered). A failed load stays on the dash; a later re-read keeps the last good figure. The search field carries the sort menu (`CollectionSortControl`,
  common orderings only). The title is always "Cards" — a filter never renames the page
  (2026-11-08) — with no count: the latched key names the set and carries the figure.
- **The cards** are acp's mini cards: `MiniCard` on the Deck Tower's card stock (cream rim,
  beige panel), drawn as a **thick panel** — a wall (4px; 6px on the two-per-row `large` face, `STOCK_DEPTH`) and a near-solid cast shadow
  down-right, with no outline (removed 2026-11-06) (`src/components/miniCardStock.ts` → `sortCardStockSx`,
  `cardStockShadow`, through `MiniVocabCard` `stock`) — the same stock as acp's cards
  (2026-11-05). With the mastery strip and without acp's levitation. The strip is MiniCard's
  own short centred bar (`miniCardFace.ts` → `MINI_CARD_BAR_STRIP`), which sits on the
  panel unaided; the stock no longer overrides its inset (removed 2026-11-29). A card with its own
  colour (an advanced layout's `cardColor`) fills the panel and keeps the cream rim
  (`--mini-card-panel`), the rule the tower-hosted flp's faces follow. The ground is the
  world's sky, so the shadow is that sky's iso shadow tone (`shadowTone`), set as the
  `--tower-cards-ground-shadow` variable on the page root so a sky that changes every pan
  frame never re-renders a card. **Pressed, a card is pushed back** (`src/components/miniCardStock.ts` →
  `cardStockPressSx`, the app's raised-key press from `theme/keycapPress.ts`): it stops
  floating without going flush. The cast shadow vanishes and the face moves down-right by the
  size's `sink` (2px; 3px on `large` — `STOCK_DEPTH`), while the wall stays, so it is still a thick card. It snaps and is held at least `KEYCAP_MIN_HELD_MS`. The press moves through
  `transform` because `useScrollStretch` writes the separate CSS `translate` property on
  these cards, and the two compose; a press that travels into a scroll lets the card up. The card view
  opens on release (`click`), through the world's lens (§ "The card view"); the click that
  ends a desktop swipe drag is ignored.
- **The title row.** `position: sticky` at the cards scroller's top, laid out as a hub page
  header (`pageHeaderSizing.ts` → `HUB_HEADER_*`, with the safe-area inset), so it stands
  exactly where td's header stood once that has left with the tower page (§ "Scrolling: two
  pages" → "The header"). It is not a second `PageHeader` (each runs a minute-points tick). It
  has no fill: the title floats on the sky, and the cards scroll visibly under it and off
  the top. Its right slot is empty (the up arrow stood there until 2026-12-13). Only the title row sticks; the filter keys and the search bar scroll away
  with the cards.
- **The up plate** (`DeckTowerPage` → `deck-tower-page__up-plate`; moved out of the title
  row's right slot, owner 2026-12-13). It is the shared **`FloatingCornerPlate`**
  (`src/components/FloatingCornerPlate.tsx`): an OPAQUE floating plate (`theme/floatingPlate.ts`
  → `floatingPlateSx` — the skin of the menu row and the home screen's Dictionary key) in the app's
  ACTION GOLD (`COLORS.gld`, wall `COLORS.gldFrame` — the Friends tab's Withdraw pill, the
  login's primary plate; owner 2026-12-13: every corner plate wears it), the
  `keyboard_double_arrow_up` glyph in ink (`COLORS.onSurface`), 44 px square
  (`FLOATING_CORNER_PLATE_PX`), its wall and shadow on the diagonal (`walls` default). (Before
  it, all 2026-12-13: cream, light grey, mid grey, sky blue, charcoal.) The cast shadow
  deepens with `nightShare`.
  - **Placement = two distances, both to the FACE** (never the cast shadow, which falls into
    the gaps): its RIGHT inset, and its gap to the FLOOR below it
    (`FLOATING_CORNER_PLATE_FLOOR_GAP_PX`, 12 px). The floor is whatever is under the plate —
    here the slab footer face's top (`MobileFooter.tsx` → `SLAB_FOOTER_FACE_TOP`, not
    `SLAB_FOOTER_TOTAL_HEIGHT`, which also counts the 6 px lip hanging below the face); on a
    page with no nav footer it defaults to the screen's bottom (`SAFE_BOTTOM`), at the same
    gap. The two are independent (owner 2026-12-13 dropped the equal-gaps rule).
  - **Right inset** is the component's fixed default, 20 px from the screen's right edge
    (`FLOATING_CORNER_PLATE_EDGE_PX`), whatever the screen's width. (It lined up with the card
    column's right edge for a while; owner 2026-12-13 moved it back out — too far in.)
  - **Over the scroller, not in it.** `DeckTowerPage` renders it in its own layer
    (`deck-tower-page__up-plate-layer`), a sibling drawn after the cards scroller on the pager
    track. iOS sends the page no touch events for a tap on a coasting scroller's content, so
    inside the scroller (a sticky dock, until 2026-12-18) a mid-fling tap only braked the grid
    and the plate never even pressed. The layer wears the cards page's `cardsPageStyle` and is
    one of the held swipe's `movers`, so it slides and fades with the page; it takes no taps
    itself. Its `zIndex` 2 keeps it over the page's content (1), which shares its stacking context. `TowerCardsPage` pads its bottom by `floatingCornerPlateContentClearance(floor)` so
    the last row clears the plate.
  - **What it does.** It climbs one stop (`towerPager.ts` → `up`): from anywhere down the grid it glides
  the cards scroller back to its top; from the top it glides the pager back to the tower
  page. So two taps from deep in the grid return to the deck. A tap while its own climb is
  still gliding (to the grid's top, or up to the tower) is ignored (`up`'s `gridGliding` /
  `animTarget` guard, owner 2026-12-13), so a double tap cannot restart the glide or skip on
  up to the tower before the grid's top has shown. The footer's Flashcards tab shares `up`,
  so the same guard holds for it.
  It must work **mid-fling**: a tap on a coasting scroller is spent on stopping it (no
  `click`). So the plate stands outside the scroller (above) and uses `src/hooks/useScrollSafeTap.ts` → `useScrollSafeTap` (touch
  fires on `touchend`), and the glide follows one
  rule: **stop the fling, then glide on a free scroller; any touch or wheel on the grid takes
  over** (`towerPager.ts` → `up`, `endGridGlide`). The scroller's overflow is held `hidden` only
  for the `FLING_STOP_FRAMES` before the glide, and the glide starts from where the grid stopped.
  It is never held during the glide or after landing: iOS decides at touch-down whether a touch
  can scroll, so a swipe begun during a hold is dead (owner, 2026-12-18). The footer's
  Flashcards tab takes the same path.
- **The cards cue** (`CardsCue.tsx` → `CardsCue`). "Swipe down / to see your cards!" (two
  centred lines) over a down chevron at the
  bottom-right corner, its label 16 px in from the screen edge (`EDGE_INSET_PX` 4 + the
  button's 12 px padding), and never reaching the centred world dots (`maxWidth` =
  `50% − WORLD_DOTS_HALF_W_PX − EDGE_INSET_PX`; a narrower screen wraps the label instead) (moved from the bottom centre 2026-12-13, when the world arrows were
  removed), in the sky ink (`skyInk`), a little above the world dots' line (`WorldDots`). A squat chevron (16 × 7) hangs just under the label,
  and the two bob together on the shared `FLOAT_MS` clock (`skyCueFloat.ts` → `floatPhaseDelay`). A tap glides the pager to the cards page
  (`DeckTowerPage` → `goToCards`). It fades out over the pager's first 48px of travel
  (`FADE_PX`, from the pager's per-frame offset — `towerPager.ts` → `subscribe`), and hides
  while `panBlocked`. Like the world dots it lives in the tower section and leaves with the
  tower page. It is a **soft introduction** (`towerCardsCue`,
  [SOFT_INTRODUCTION.md](./SOFT_INTRODUCTION.md)): shown until 6 td visits over 3+ days,
  then not rendered at all (until 2026-12-13 it was a permanent one-word "Cards" cue).
- **The footer.** The slab floats over the last rows the way it floats over the tower; the
  page pads its bottom by `SLAB_FOOTER_TOTAL_HEIGHT` and is at least a screen tall.
- **Studying.** The page fades with the tower's UI on the dive (`towerUiOpacity`) and takes
  no input while a session is up (its scroller is locked, and the pager cannot move).
- **The card view.** A tapped card opens in place over the page (§ "The card view"); td stays
  mounted, so page, scroll, search and filter are all where they were when it closes. The page
  re-reads its library and key figures quietly on every close (`refreshKey`).

Code: `TowerCardsPage.tsx` → `TowerCardsPage`; `src/components/miniCardStock.ts` → `TOWER_CARD_STOCKS`;
`DeckTowerPage.tsx` → `cardsScrollerRef`, `cardsPageRef`, `headerLayerRef`, `onOpenTowerCard`,
`cardsPageStyle`, `goToCards`; `towerPager.ts` → `up`, `goTo`, `subscribe`; `CardsCue.tsx` → `CardsCue`.

## The card view

A card tapped in the cards page opens its detail IN PLACE, over the faded page: no route,
no slide. It replaced the routed card detail page (`/flashcards/card/:id`,
`VocabCardDetailPage`, deleted 2026-11-23) and does everything that page did.

```
  ┌                                [✎] [🗑] ┐ ← Customize · Remove from Learning (outlined, sky ink)
  │           ┌───────────────┐             │
  │           │   hero card   │             │ ← the answer face; fits the slot
  │           └───────────────┘             │
  │  [Read]                   3h 12m        │ ← track keycap (blue/green/pink; press = next) · cooldown, top right
  │  ██████··················               │ ← the bar grows red → blue in a dashed full-bar outline
  │            [ ↑ MORE INFO ]         [⇥]  │ ← the flp's More Info and gold exit plates, same spots
  └─────────────────────────────────────────┘     (footer hidden)
```

- **Opening — one motion.** Everything starts in the same frame and runs on one duration
  and curve (`cardView/cardViewTiming.ts` → `CARD_VIEW_MOTION_MS`, `CARD_VIEW_EASING`), so
  it reads as a single gesture: td fades its scroller (scene + cards page) and header out
  (`DeckTowerPage` → `CARD_VIEW_FADE`); a GHOST of the tapped tile (the raised keycap mini
  card) zooms from the tile onto the hero's slot (translate + uniform scale, measured
  rects); the flat HERO card rides the SAME path under it, laid out at full size but
  starting transformed down onto the tile (a FLIP, `TowerCardView` → `zoom`), so the two are
  the same size in the same place at every instant; the hero fades in early (`HERO_FADE`)
  and the ghost fades out across the middle (`GHOST_FADE`), so the keycap becomes the flat
  card while still small and moving, with the hero opaque before the ghost thins; the
  chrome fades in on the same motion. Phases are `rest` (one painted frame on the tile) →
  `open`. The tile itself is hidden through its own style, so the memoized grid does not
  re-render. The sky (`SpaceBackdrop`) stays as the ground. The ghost is a `MiniVocabCard`
  on `TOWER_CARD_STOCKS[ghostSize]`, carrying the cast-shadow variable (`GROUND_SHADOW_VAR_NAME`) the
  page root normally supplies. The zoom lands the keycap's WHOLE silhouette on the hero,
  not just its face: the face's left edge on the hero's left and the right side of its wall
  (`miniCardStock.ts` → `cardStockWallPx`, the extrusion drawn outside the tile's measured
  rect) on the hero's right, centred vertically; the two aspects agree to within ~2%, so one
  scale carries both. The hero's transform sits on the inner
  card, never on its measured frame (`heroFrameRef`).
- **Closing** (`closing`) is the exact mirror, the fade windows reflected in time
  (`mirrorWindow`): both ends are re-measured, td fades its page back in from the first
  frame (`onRevealHost`), and the tile is unhidden as the view unmounts after one motion
  (`onClosed`). With no tile to zoom from, the hero only fades.
- **Back.** Opening pushes a history entry on `/` carrying `{ towerCard: <vet id> }` beside
  `towerWorld` in the route state (`useTowerCardView` → `open`, read from
  `history.state.usr`, the same entry `useRememberTowerWorld` writes). Any browser / system
  Back is a POP that drops it, and a watcher turns that into the close; the back
  plate is `navigate(-1)` through the same door. A reload on that entry does not restore the
  card: the stale key is stripped at mount. React Router 7 applies the push as a
  transition, so `awaitingPushRef` keeps the watcher from reading the not-yet-updated
  location as a Back.
- **The back plate** (owner 2026-12-17: replaces the header's back arrow) is the flp's exit
  button (§ "Studying the tower" → "The back plate"): the shared gold `FloatingCornerPlate`,
  `placement="absolute"`, `walls="down"`, the `logout` glyph, in the same bottom-right spot.
  It fades with the rest of the chrome and ignores taps mid-zoom. Unlike the flp's it is
  `disabled` (greyed) while the fie is open, so a tap cannot drop an unsaved layout.
- **Layout** (`TowerCardView`). One screen, no scroll: the header row is laid out as td's hub
  header (`HUB_HEADER_*` + safe-area top; the Customize pencil and Remove from Learning on
  the right, nothing on the left), then a body column (card slot →
  mastery → More Info clearance). The card slot is the flexible row (`containerType: size`)
  and the hero fits whichever side binds (`HERO_WIDTH`). The body takes the fie toolbar's
  intrusion as top padding (`useToolbarInset`), as the routed page's column did.
- **The plates** are the flp session's white plate (`useTowerStudy.ts` →
  `STUDY_PLATE_TONES`, `theme/towerPlate.ts` → `towerPlateSx`): More Info is the flp's own `MoreInfoPill`
  (`FlashcardsLearnPage/styled.ts`) at the flp's `bottom: 24px + safe area`, ghosted until
  the full entry has loaded (`GET /api/vocabEntries/:id`; the library rows the view opens
  with may lack fields the eip reads) and while the fie is open.
- **Mastery** (`cardView/TowerMasteryPanel.tsx`, which replaced `MasteryWindow`). Opens on
  the world the card was tapped in. Track keys show Know plus each goal that is on
  (`users.readingGoal` / `writingGoal`, DeckTowerPage → `cardViewTracks`), and are hidden
  when only Know is. It is ONE narrow raised keycap (`TrackKeycap`, `KEY_WIDTH_PX`) naming
  the shown track and faced in its track's colour (`TRACK_KEYCAP_COLORS`: Know `bluM`, Read `grnM`,
  Write `redM`; walls by `bandMaterial`) — not the world's sky, which it camouflaged into
  on its own world. A 1px `COLORS.border` ring traces its whole silhouette, face and wall
  (`plateOutline`), for contrast against the sky; a press steps to the next offered track and its label and colour change.
  The bar does not fill a track: it IS a
  plate in its band's Mark tier (`getBandMark`, walls by `bandMaterial`; outlined in the
  app's 1px `COLORS.border` — a ring round the whole silhouette (`plateOutline`) plus the
  seam between face and wall (`PLATE_SEAM`), because the band's own wall was too close in
  tone to separate from the face) whose length is the
  progress — an empty bar is a short red bar (`BAR_MIN_WIDTH_PX`, ~2⅓ bar-heights), and it grows by
  `masteryFillFraction` toward the full row, repainting per band, until it is a maxed-out
  blue bar. Behind it a faded outline of long, heavy, round-capped dashes (an SVG path in the sky's ink, `BAR_OUTLINE_DASH`, `BAR_OUTLINE_OPACITY`; `TowerMasteryPanel` → `BarOutline`, which measures its width so its ends can follow the plate's G2 corners — `HTML_CORNER_EXPONENT`, docs/designGuidelines.md § "G2 corners") traces
  the full keycap's perimeter — face AND wall, the stroke kept inside the silhouette and
  CLIPPED to the part past the plate's end (`bar-outline-clip`), so no dash shows over or
  beside the plate — so a short bar reads as part of a whole. At
  night (`DeckTowerPage` → `cardViewNight`, `nightShare ≥ 0.5`) the outline is the muted
  grey (`COLORS.textSecondary`), unfaded. At the top right, above the bar's end and level with the keycap, the per-bar cooldown (`barCooldownRemainingMs`) in the session's lettering, reading
  "Ready to mark!" once it is up. Dropped (owner, 2026-11-23): the track name, the band
  pill, the band cut-point ticks and their captions, the `n / 8` count, the groove. Walls are STRAIGHT
  (the study session's), not the cards page's diagonal ones: the view is read straight down
  onto the card, like the session, and its other plates are straight-walled.
- **Remove from Learning** (header trash) demotes the card to `tracked` — never re-lent
  (docs/PROVISIONAL_CARDS.md § "Removing from Learning demotes"), then closes the view; the
  cards page's close-time refresh drops it from the grid and the key figures.
- **Minute points.** The routed page earned by its path; the view earns through a
  study-surface claim (`DeckTowerPage` → `useClaimStudySurface(cardViewUp)`,
  docs/MINUTE_POINTS_SYSTEM.md § "Study surfaces on other routes").
- **Almost no time-of-day theming.** The routed page took `useTier2Look`'s night tones; the
  view sits on td's sky and inks with td's `skyInk`. Its one night switch is the mastery
  bar's outline (`cardViewNight`).
- **Unchanged from the routed page:** the hero's sense picker (persists `selectedSense`),
  manual narration only, the fie (docs/CARD_ICON_LAYOUT.md), the eip with its word trail, Compare
  (docs/WORD_COMPARE_FEATURE.md) and `learningSkipsRoot`
  (docs/EIP_SHEET_GESTURES.md § mount sites).

Code: `cardView/TowerCardView.tsx` → `TowerCardView`, `localRect`, `HERO_WIDTH`;
`cardView/useTowerCardView.ts` → `useTowerCardView`; `cardView/TowerMasteryPanel.tsx` →
`TowerMasteryPanel`, `TrackKeycap`, `RaisedBar`, `CooldownTimer`; `cardView/cardViewTiming.ts` →
`CARD_VIEW_MOTION_MS`, `CARD_VIEW_EASING`; `theme/towerPlate.ts` → `towerPlateShadow`; `DeckTowerPage.tsx` →
`cardView`, `cardViewTracks`, `onOpenTowerCard`, `CARD_VIEW_FADE`; `TowerCardsPage.tsx` →
`refreshKey`; `useCardLibrary.ts` → `useCardLibrary(lens, refreshKey)`.

## Opening at the last height

`towerHeightStore.ts` (`readTowerHeight`, `writeTowerHeight`), `DeckTowerPage.tsx`
(`openedAtHeightFor`, `coreSettledCount`, `resolveRecount`).

The main world's **Learning** tower opens at the height it last stood at on this device,
then animates to today's figure: a learner who left with 10 cards, and had 5 come off
cooldown overnight, opens on 10 and watches 5 drop in (a sky drop); cards that went on
cooldown elsewhere (games mark cards too) just leave: it stands at the lower figure,
with no shrink animation.

- **How.** On arrival (once per account + language, before the bar's counts land) the
  stored height is `hold`-ed on main's `useTowerResize` against the counts' fetch
  `version`, with `quietShrink`; when the fetch settles, `resolveRecount` plays the grow —
  the same path as the focus lever and the climb-out. A lower or equal figure plays nothing. Nothing
  stored (a first visit, another device, cleared storage): the tower simply stands at its
  height.
- **Stored** in localStorage under `deckTower.towerHeight:<user>:<language>:core:learn-now`
  whenever main's Learning tower is SETTLED (not mid-resize or loading), and
  card by card through a study of it.
- **Main only.** The reading and writing worlds are visited far less, so their towers
  would have grown a lot between visits: a big drop on nearly every visit is
  demoralising. They open at their real height, as before.
- **No build-up.** This replaced main's build-up on page load (2026-10-24).

## Back from Add Cards

`DeckTowerPage.tsx` (`dashArriving`, the `resolveRecount` effect, `releaseCooldowns`),
`src/hooks/usePageDashRunning.ts`, `src/hooks/pageDash.ts` (`isPageDashRunning`,
`subscribePageDash`), `server/contracts/cooldown.ts` → `sortSeedTypedMarkHistory`,
`SORT_BUCKETS_SEEDED_RESTED`.

Cards gained in acp drop onto main's Learning tower when the learner comes back, as **one**
sky drop.

- **The grow is § Opening at the last height.** td remounts on the return: main's Learning
  tower is held at its stored height (written while it stood settled before the Sort
  Cards key's tap) and grows to the re-read figure. No acp-specific count is passed back.
- **Which cards count.** Only cards that are off cooldown join the tower, so the sort seeds
  decide it: Unfamiliar seeds no marks; Target and Comfortable seeds are stamped
  `now − the band's window`, so they come off cooldown the moment they are sorted
  (`sortSeedTypedMarkHistory`). Mastered seeds are stamped `now` and rest their 180 days, so
  a Mastered sort does not grow the tower (SORT_CARDS_REQUIREMENTS.md § 5).
- **Held until seen.** acp's Back is a page dash, which mounts td at t = 0 under the dash's
  sky. While a dash runs (`usePageDashRunning` → `dashArriving`), the `resolveRecount`
  effect and `releaseCooldowns` wait, the way they wait for the launch screen; when the dash
  settles (~520 ms, `PAGE_DASH_MOTION`) the camera moves and the stack falls. Without the dash
  (reduced motion, a deep link) nothing waits.
- Cards that came off cooldown while the learner was on acp fall in the same drop.
- **Opened from another world.** The Add Cards key is on every world, and acp's Back
  returns to the world it was opened from (`towerExit`). Back on the reading or writing world,
  the learner does not watch main's drop: the regrow is main's (§ Opening at the last
  height), and another world is on screen.

## Cooldown releases

`server/contracts/flpReadiness.ts` (`flpUpcomingReady`, `FLP_UPCOMING_HORIZON_MS`),
`OnDeckVocabService.getFlpReadyCounts`, `src/hooks/useFlpReadyCounts.ts` (`pendingReleases`,
`applyReleases`), `DeckTowerPage.tsx` (`releaseCooldowns`, `rereadOnReturn`, `startResize`).

A card whose cooldown ends while the learner is on the page joins the tower at that moment,
**as its own one-card sky drop**: one card, one drop, never several cards in one drop.

- **The schedule.** `GET /api/onDeck/flpReadyCounts` returns `upcoming`, which lists every card
  still cooling that comes off cooldown in the next 24 h (`{ readyAt, band }`, soonest first).
  It's computed from the same rows as `counts` and scoped the same way (a focused world gets
  today's set only). A card's release time and band depend on its marks alone (`barReadyAt`,
  whose window is the band's), so the schedule holds until the next mark, and every mark
  path re-reads the counts anyway. A release never triggers a request.
- **The clock.** `useFlpReadyCounts` keeps one timer for the next `readyAt`. When it fires, the
  card becomes *due* (`pendingReleases`), but it is not counted into `counts` until the page
  `applyReleases` it.
- **The drop.** On the tower that's showing (the world on screen), the page
  plays `startResize(n, n + 1)` and applies one release, both in the same pass. The tower stands
  at `n` until the drop lands, then at `n + 1`. Cards that come due during a pan, resize
  or study wait, then play one after another. Under reduced motion the count simply changes.
- **Quietly elsewhere.** An off-screen world counts its
  releases in with no animation. Arriving there shows the tower standing at the new height.
- **A hidden tab** applies nothing, since a drop would play unseen. Coming back re-reads every
  world (`rereadOnReturn`): timers sleep in the background, and another device may have marked
  cards meanwhile. The tower that's showing is held first (`quietShrink`), so cards released
  while it was out of sight land as **one** grow, the way opening the page does
  (§ Opening at the last height). A lower figure just stands.
- **Not covered:** a page left open for more than 24 h without being hidden misses releases
  past the horizon until the next re-read.

## The minute bank on the floor

`TowerBankPrint.tsx` (`TowerBankPrint`), `towerPlatforms.ts` (`TOWER_LAYOUT.bankPrint`,
`.bankPrintByNotebook`, `.bankPrintBesideLabel`), `DeckTowerPlatform.tsx` (`renderBankPrint`),
`src/minutePoints/useBankedMinutes.ts` (`useBankedMinutes`)

The learner's banked minutes ("🔥 21h 24m") are printed flat on the floor, facing up, in the
strip **right of the tower** in every world. They stand alongside
the minute-points flame in td's header, which shows **today's** minutes: the bank stops at
yesterday, so neither figure replaces the other.

- **The figure** is the AccountSheet banner's: NET through the end of yesterday, for the
  selected language. Both read `useBankedMinutes`. It does not move as minutes are earned,
  so it loads on mount, on a language switch and when the app returns to the foreground.
  Nothing is drawn until it loads; a real zero reads "0m". The banner's today pill is not drawn.
- **The format** is the banner's, proportions (but for a bigger flame) and colours, set in the platform's own face
  (975 Maru SC, `FONTS.cjk`) with the stage's synthesised bold on the digits, tracked in (`DIGIT_TRACKING`) ([DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md) § 6).
- **Placement.** It reads along world −y (up-right on screen). The digits take about half
  the strip between the tower's shadow and the rim (`TowerBankPrint` `FONT_SIZE`); a figure
  long enough to outrun the platform's depth shrinks to fit. On the writing world the run
  stops short of the notebook stack. While the notebook's si label is up (§ Corner fixture labels) that label needs the
  strip, so the figure shrinks into the narrow lane beside the tower.
- **A floor decal** like the si print: pawns walk over it (a shaded copy is drawn inside their
  shadow) and settled snow buries it.
- The home screen's platform has none (`bankedMinutes` omitted).

## Daily banking

`DeckTowerPage.tsx` (`DailyBankingProvider`, `DailyBankingOptOut`, `BankingEmbers`),
`DeckTowerAvatar.tsx`, `BankingAlwaysPlayToggle.tsx`. The run itself — phases, scaling,
the server's once-per-day marker — is [DAILY_MINUTE_BANKING.md](./DAILY_MINUTE_BANKING.md);
this is how td hosts it.

- **Path.** `[flame] [avatar]` — the embers fly straight from the header flame
  (`MinutePointsFireBadge`, the `flame` anchor) into the 48px avatar plate. The floor bank's
  figure holds still through the run: yesterday is already in it. The run's glow is a layer behind
  the plate (`header-avatar-button__glow`), so the plate's wall and cast shadow keep
  showing under it, and its press still works mid-run.
- **Starts on arrival**, whatever the tower is doing (an opening sky drop plays alongside it).
- **The study sessions are opted out.** They mount inside td (parked ones on arrival) and
  each has its own header flame. `DailyBankingOptOut` around each `StudySession` keeps
  those flames on the live readout and out of the anchor registry; otherwise the last to
  mount would become the embers' launch point, invisible behind a clip-path.
- **A dive mid-run.** The tower header unmounts once the camera is down; the run keeps its
  clock and finishes unseen (the embers draw nothing without both anchors). It is already
  stamped seen, so it does not replay on the way back out.
- **Tester chips.** `BankingAlwaysPlayToggle` (`deck-tower-page__banking-*`), with the
  other cycle chips on the feature-tester settings row: "Bank: Daily" ↔ "Bank: Every visit"
  (§ Feature-tester rows).

## Palette notes

The white page title on the worlds' `Mk` skies breaks v2's "colour never carries text" rule
(at night it is that white under the time-of-day wash, § Time of day). That
copies the reference art's white logo on blue. Over space (`spaceOver(sky)`) it reads
as normal light-on-dark. For the framework's colour divergence, see
[ISO_ART_FRAMEWORK.md](./ISO_ART_FRAMEWORK.md) § Palette.
