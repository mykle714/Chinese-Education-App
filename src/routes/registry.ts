import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";
import { ROUTED_GAMES } from "../games/registry";
import { FLAGGED_OFF_PATHS, ROUTE_META, type RouteMeta } from "./routeMeta";

/**
 * Binds each route in `./routeMeta` to its page component.
 *
 * ── Why this is a separate file from routeMeta.ts ──────────────────────────────
 * The route TABLE (paths, access, shell, chrome, footer tab) is read by three
 * runtime consumers — Layout, FooterPresenter and pageTransition — none of which
 * needs a single page component. Keeping the components here means those three, and
 * the unit tests, can import the table without pulling the ENTIRE page tree
 * into their module graph. That import
 * weight is what made the old inline-in-App.tsx table untestable.
 *
 * It is still ONE list: `routeMeta.ts` owns every row, and this file only supplies
 * components. Building `APP_ROUTES` below THROWS at boot if a row has no component,
 * and warns in dev if a component has no row, so the two cannot silently diverge.
 *
 * ── Why EVERY route is React.lazy ──────────────────────────────────────────────
 * Games used to be the only code-split routes; the other 31 pages were static
 * imports, so a cold start parsed and executed the whole page tree — every page,
 * every MUI surface — before the first route could paint. That was the single
 * largest contributor to the 2.22 MB main chunk.
 *
 * Laziness is UNIFORM rather than per-route on purpose. A hand-maintained
 * "these ones are eager" list is exactly the kind of table that drifts (see the
 * four-table sync bug documented in routeMeta.ts), and the benefit of keeping any
 * one page eager is a single saved round trip on the entry route only. Uniformity
 * also means `RouteMeta` needs no `lazy` flag at all: `src/App.tsx` wraps every
 * route in <Suspense> unconditionally, so there is no way to mount a lazy
 * component without a boundary.
 *
 * The trade-off, stated plainly: the entry route now costs one extra request
 * after the main chunk (index → route chunk) instead of arriving inside it. If
 * measurement shows that waterfall dominates on the common landing routes, the
 * fix is a `<link rel="modulepreload">` hint or a Vite `manualChunks` grouping —
 * NOT a return to static imports.
 *
 * Only `src/App.tsx` imports this file.
 *
 * See docs/ARCHITECTURE_REVIEW.md finding 4 and
 * docs/REACT_NATIVE_MIGRATION.md § Action items, Tier 1 item 2.
 */

/** A route row plus the component that renders it. */
export interface AppRoute extends RouteMeta {
  Component: ComponentType;
}

/** What every entry in the two maps below is: a code-split page. */
type RouteComponent = LazyExoticComponent<ComponentType>;

/**
 * td's page module, loaded by its route AND by `preloadDeckTower`. One function, so both ask
 * for the same module (the browser and Vite share the one fetch).
 */
const loadDeckTower = () => import("../features/deckTower/DeckTowerPage");

/**
 * Start downloading td's chunk now (docs/LAUNCH_SCREEN.md § "td chunk preload"). A protected
 * route renders nothing until auth has settled, so on a cold start td's chunk would only start
 * downloading after the silent refresh; App.tsx calls this at boot on a launch that landed on
 * `/`, so the two overlap under the falling pawn. The route's `lazy` later finds the module
 * already loaded. A failure is dropped: the route's own import retries and reports it.
 */
export function preloadDeckTower(): void {
  loadDeckTower().catch(() => {});
  // The home stage's globe too (docs/LAUNCH_SCREEN.md § "td chunk preload"): a launch onto the
  // home no longer holds the cover for the weather or the counts, so the globe's lazy chunk and
  // its static atlas (globeData → `loadGlobeData`, which caches its promise for HomeGlobe) must
  // be in by the time the circle opens, or the globe pops in under the learner. Static files
  // only, no API call. Fetched on every launch onto `/`, even one that will show no home (a
  // first launch on the device): the atlas is small and the next launch shows it.
  import("../features/deckTower/home/HomeGlobe").catch(() => {});
  import("../features/deckTower/home/globeData").then((m) => m.loadGlobeData()).catch(() => {});
}

/**
 * Component for every non-game route, keyed by the exact `path` in routeMeta.ts.
 * Game components come from GAME_REGISTRY instead.
 *
 * Each value is a `React.lazy` wrapper, so importing this module costs nothing but
 * the arrow functions — the page itself is fetched when its route first matches.
 */
const PAGE_COMPONENTS: Record<string, RouteComponent> = {
  // The Deck Tower is the landing page and first tab (2026-11-04). There is no `/menu`:
  // the Menu tab raises a popover (src/components/menuPopover/MenuPopover.tsx, 2026-11-06).
  "/": lazy(loadDeckTower),
  "/community": lazy(() => import("../features/community/CommunityPage")),
  "/arena": lazy(() => import("../features/arena/ArenaPage")),
  "/word-map": lazy(() => import("../features/wordMap/WordMapPage")),
  "/lessons": lazy(() => import("../features/lessons/LessonsPage")),
  // No /friends/sent|requests|remove: since 2026-11-13 they are bodies the AccountSheet's
  // Friends tab slides in under its latching keys (docs/FRIENDS_FEATURE.md § "The action keys").
  // Study Challenge (docs/STUDY_CHALLENGE.md § 1) — a fourth screen under the friends
  // drill-in. STATIC PATHS FIRST: "history", "new" and "review" would all be legal
  // values for the `:challengeId` segment below. React Router ranks a static segment
  // above a dynamic one regardless of declaration order, but the order here matches the
  // server's route file, where ordering IS the guarantee.
  "/friends/challenges": lazy(() => import("../features/studyChallenge/ChallengesPage")),
  "/friends/challenges/history": lazy(() => import("../features/studyChallenge/ChallengeHistoryPage")),
  "/friends/challenges/:challengeId": lazy(() => import("../features/studyChallenge/ChallengeDetailPage")),
  "/dictionary": lazy(() => import("../features/dictionary/DictionaryPage")),
  "/reader": lazy(() => import("../features/reader/ReaderPage")),
  // Adventures (docs/CYOA_FEATURE.md § 7), behind the `cyoa` flag.
  // `/adventures` only forwards to the Reader's Adventures collection (since 2026-11-27).
  "/adventures": lazy(() => import("../features/reader/AdventuresRedirect")),
  "/adventures/:id": lazy(() => import("../features/cyoa/StoryPlayPage")),
  "/adventures/:id/edit": lazy(() => import("../features/cyoa/StoryEditorPage")),
  "/adventures/:id/edit/:passageId": lazy(() => import("../features/cyoa/PassageEditorPage")),
  // Voice Tutor (docs/VOICE_ASSISTANT.md § 8–9), behind the `voiceAssistant` flag.
  "/voice": lazy(() => import("../features/voice/VoicePage")),
  "/voice/:sessionId": lazy(() => import("../features/voice/VoiceReviewPage")),
  // Sentence Tiles (docs/SENTENCE_TILES_GAME.md), behind the `sentenceTiles` flag.
  "/sentence-tiles": lazy(() => import("../features/sentenceTiles/SentenceTilesPage")),
  "/sentence-tiles/:gameId": lazy(() => import("../features/sentenceTiles/SentenceTilesGamePage")),
  // Imposter (docs/IMPOSTER_GAME.md), behind the `imposter` flag.
  "/imposter": lazy(() => import("../features/imposter/ImposterPage")),
  "/flashcards/writing/notebook": lazy(() => import("../features/flashcards/writingNotebook/WritingNotebookPage")),
  "/reader/:id": lazy(() => import("../features/reader/ReaderDocumentPage")),
  "/discover/sort/:language": lazy(() => import("../features/discover/AddCardsPage")),
  "/tester-dashboard": lazy(() => import("../pages/TesterDashboardPage")),
  "/settings": lazy(() => import("../pages/SettingsPage")),
  "/settings/account": lazy(() => import("../pages/AccountSecurityPage")),
  "/login": lazy(() => import("../pages/LoginPage")),
  "/register": lazy(() => import("../pages/RegisterRedirect")),
  "*": lazy(() => import("../pages/NotFoundPage")),
};

/** Game components, keyed by route, from the routed games. Already lazy there. */
//
// Each is wrapped in FocusGameGuard (docs/FOCUS_MODE.md § 5): a menu launch in a focused
// world with too few of today's cards left is refused with a popup before the game mounts.
const GAME_COMPONENTS: Record<string, RouteComponent> = Object.fromEntries(
  ROUTED_GAMES.map((g) => [
    g.route,
    // Lazy like every route (the guard's module is fetched with the game's); the game's own
    // component inside stays the registry's lazy one.
    lazy(() =>
      import("../features/focusMode/FocusGameGuard").then(({ default: FocusGameGuard }) => ({
        default: () => createElement(FocusGameGuard, { game: g, children: createElement(g.Component) }),
      }))
    ),
  ])
);

/**
 * Every route, ready to mount.
 *
 * Throws at module load — i.e. at app boot, not on navigation — if a row in
 * routeMeta.ts has no component here. A missing binding would otherwise render a
 * blank page for one route, which is easy to miss.
 */
export const APP_ROUTES: AppRoute[] = ROUTE_META.map((meta) => {
  const Component = PAGE_COMPONENTS[meta.path] ?? GAME_COMPONENTS[meta.path];
  if (!Component) {
    throw new Error(
      `Route "${meta.path}" is declared in routeMeta.ts but has no component in ` +
        `routes/registry.ts. Add it to PAGE_COMPONENTS.`
    );
  }
  // `LazyExoticComponent` is structurally a component but is not assignable to
  // `ComponentType`; React renders it fine inside a Suspense boundary, which
  // App.tsx always provides.
  return { ...meta, Component: Component as unknown as ComponentType };
});

// The other direction of the same mistake: a component bound to a path that no
// longer has a row, which leaves that page unreachable. Warned rather than thrown —
// an orphan is harmless at runtime, and bricking the app over a stale map entry
// would be worse than the bug.
//
// A path behind an OFF feature flag is exempt: its row is filtered out of ROUTE_META
// on purpose (server/contracts/featureFlags.ts), and the binding below is kept
// deliberately so that flipping the flag back on is a one-boolean change rather than a
// hunt for deleted entries. The cost of keeping it is only the unreferenced `lazy()`
// arrow — the page's chunk is built but never fetched, because no route can match it.
if (import.meta.env.DEV) {
  const orphans = Object.keys(PAGE_COMPONENTS).filter(
    (path) => !ROUTE_META.some((m) => m.path === path) && !FLAGGED_OFF_PATHS.has(path)
  );
  if (orphans.length > 0) {
    console.warn(
      `[routes] ${orphans.length} component(s) in routes/registry.ts have no row in ` +
        `routeMeta.ts and are unreachable: ${orphans.join(", ")}`
    );
  }
}

export type { RouteAccess, RouteChrome, RouteMeta, RouteShell } from "./routeMeta";
export { findRoute, routeChrome, routeFooterTab, routeShell, ROUTE_META } from "./routeMeta";
