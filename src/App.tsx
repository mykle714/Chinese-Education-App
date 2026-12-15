import { Suspense, createElement, lazy } from "react";
import { Box } from "@mui/material";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import { MinutePointsProvider } from "./minutePoints/useMinutePoints";
import { ConfirmationProvider } from "./contexts/ConfirmationContext";
import { ThemeContextProvider } from "./contexts/ThemeContext";
import { VocabularyUpdateProvider } from "./contexts/VocabularyUpdateContext";
import BeginnerKeyboardProvider from "./features/beginnerKeyboard/BeginnerKeyboardProvider";
import FocusEndedNoticeHost from "./features/focusMode/FocusEndedNoticeHost";
import ConnectionNoticeHost from "./components/notifications/ConnectionNoticeHost";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { APP_ROUTES, preloadDeckTower, type AppRoute } from "./routes/registry";
import { useAppHeight } from "./hooks/useAppHeight";
import { useBlockZoom } from "./hooks/useBlockZoom";
import { useChineseFont } from "./hooks/useChineseFont";
import { useWeatherPrefetch } from "./hooks/useWeatherPrefetch";
import { useMasteredCountsPrefetch } from "./hooks/useMasteredCountsPrefetch";
import { launchedOnTd, launchOpensOnHome } from "./features/deckTower/home/homeLaunch";
import QuietBootCover from "./components/bootCover/QuietBootCover";
import StarField from "./features/deckTower/StarField";
import { BootCoverProvider, BootRouteMounted } from "./components/bootCover/BootCover";
import NotificationProvider from "./components/notifications/NotificationProvider";
import type { BootCoverRenderProps, BootSceneRenderProps } from "./hooks/useBootCover";
import { BOOT_COVER_GROUND } from "./components/bootCover/bootCoverGround";
import PawnLoader from "./components/PawnLoader";
import { useBootCover } from "./hooks/useBootCover";

/**
 * Render one registry row as a <Route>.
 *
 * The whole route table used to be written out inline here — 30 hand-written
 * <Route> blocks, 25 of which had to remember to pass `allowPublic`, plus four
 * comment blocks explaining why that flag was present. All of it now derives from
 * src/routes/registry.ts. See docs/ARCHITECTURE_REVIEW.md finding 4.
 */
function renderRoute(route: AppRoute) {
  // EVERY route is code-split (see src/routes/registry.ts), so every route gets a
  // Suspense boundary — unconditionally, rather than from a per-row `lazy` flag
  // that could be forgotten on a new page and would then throw at runtime.
  //
  // The fallback is RouteChunkFallback (below): nothing, so the parent MobileDemoFrame stays
  // visible, until the fetch has run past PawnLoader's show delay; then the loader, so a
  // first visit on a slow link does not read as an ignored tap.
  //
  // BootRouteMounted sits beside the page INSIDE the boundary, so it commits only once the
  // page's chunk has loaded: the boot cover's "the page underneath exists" signal
  // (src/hooks/useBootCover.ts, gate 2). Inside ProtectedRoute too, so a protected page
  // signals only once auth has let it render.
  const page = (
    <Suspense fallback={<RouteChunkFallback />}>
      {createElement(route.Component)}
      <BootRouteMounted />
    </Suspense>
  );

  // 'open' routes mount with no auth wrapper at all (login, register, 404).
  const element =
    route.access === "open" ? (
      page
    ) : (
      <ProtectedRoute>{page}</ProtectedRoute>
    );

  return <Route key={route.path} path={route.path} element={element} />;
}

/**
 * A route's Suspense fallback while its page's code-split chunk downloads (T5,
 * docs/DECK_TOWER.md § "Loading feedback"). PawnLoader's own show delay keeps the usual
 * cached/fast fetch blank. Nothing while the boot cover is up: on a cold start the cover
 * already speaks for that wait, and the loader (z 1300) would paint over it (BOOT_COVER_Z 200).
 */
function RouteChunkFallback() {
  const { up: bootCoverUp } = useBootCover();
  return bootCoverUp ? null : <PawnLoader label="Loading page" />;
}

// A launch on `/` downloads td's chunk at once, under the falling pawn, rather than after auth
// has settled (ProtectedRoute renders nothing until then). docs/LAUNCH_SCREEN.md § "td chunk preload".
if (launchedOnTd()) preloadDeckTower();

/**
 * App-wide prefetches that need the signed-in user, so they mount INSIDE AuthProvider.
 * Renders nothing. Today: the Deck Tower's weather (useWeatherPrefetch) and, on a launch on
 * `/`, the Mastered count the home screen stands on (useMasteredCountsPrefetch).
 */
function AppPrefetch() {
  useWeatherPrefetch();
  useMasteredCountsPrefetch(launchedOnTd());
  return null;
}

// ── The boot cover's drawing (docs/LOGIN_REWORK.md § 1) ──────────────────────────
// Drawn with the Deck Tower's iso kit, which `src/components/` may not import, so the
// composition root hands it to the shared BootCoverProvider (docs/FRONTEND_LAYERING.md).
// LAZY: imported statically, the iso kit added ~75 kB to the main chunk. The main chunk paints
// only a plain ground in the cover's sky colour, at once, and the pawn scene lands on it.
const BootLaunchScreen = lazy(() => import("./features/deckTower/launch/BootLaunchScreen"));
// The same chunk's still scene, for the login screen (docs/LOGIN_REWORK.md Q12).
const BootSceneStill = lazy(() =>
  import("./features/deckTower/launch/BootLaunchScreen").then((m) => ({ default: m.BootSceneStill })),
);

/**
 * Which boot cover this launch gets, decided once at boot (docs/LAUNCH_SCREEN.md):
 *   - a launch that will open on the HOME stage → the QUIET cover (QuietBootCover): no pawn,
 *     the home's space (its ground and td's StarField, so the sky is the first thing painted)
 *     that fades as soon as td has mounted. The home makes no API call before it can show, so
 *     there is nothing for an animation to hide;
 *   - every other launch (straight onto the tower, `/login`, a deep link) → the pawn drop.
 */
const LAUNCH_OPENS_ON_HOME = launchOpensOnHome();
function renderQuietCover(props: BootCoverRenderProps) {
  return <QuietBootCover {...props} sky={<StarField opacity={1} />} />;
}

/** The boot cover, as BootCoverProvider draws it. Module-level so its identity is stable. */
function renderBootCover(props: BootCoverRenderProps) {
  return (
    <Suspense
      fallback={<Box className="boot-cover-ground" sx={{ position: "absolute", inset: 0, backgroundColor: BOOT_COVER_GROUND }} />}
    >
      <BootLaunchScreen {...props} />
    </Suspense>
  );
}

/**
 * The launch scene at rest, as the login screen draws it (useBootScene). While the chunk loads
 * (only off a cold start, e.g. a mid-session expiry, since the cover already pulled it in), the
 * caller's content fills the whole box so the form never waits on the art.
 */
function renderBootScene({ className, children, platformCentreRef }: BootSceneRenderProps) {
  return (
    <Suspense fallback={<div className={className} style={{ position: "absolute", inset: 0 }}>{children}</div>}>
      <BootSceneStill className={className} platformCentreRef={platformCentreRef}>{children}</BootSceneStill>
    </Suspense>
  );
}

function App() {
  // App-wide: disable pinch / double-tap zoom (mobile-first UI, zoom is never
  // wanted). Complements the viewport meta in index.html, which iOS ignores.
  useBlockZoom(true);

  // App-wide: measure the gap between the screen and the document's containing block
  // in the iOS home-screen app, and publish the web view's real height as
  // `--app-height`. Must be here rather than in MobileDemoFrame — html/body and the
  // plain (non-frame) shell in Layout read the same variable, and the frame unmounts
  // on those routes.
  useAppHeight();

  // App-wide: apply the app's Chinese typeface to :root (docs/CJK_TYPEFACE_LAB.md).
  useChineseFont();

  return (
    <ThemeContextProvider>
      <AuthProvider>
        <AppPrefetch />
        {/* The app's ONE minute clock (src/minutePoints/useMinutePoints.ts): every fire
            badge reads it; it raises the sticker scene's bracket signal. */}
        <MinutePointsProvider>
        <VocabularyUpdateProvider>
          <ConfirmationProvider>
            {/*
              App-wide handwriting IME (docs/BEGINNER_KEYBOARD.md § 7a). Wraps
              Layout rather than sitting beside it so its focus listener sees
              every field in the app — including ones inside portals — without
              any input having to opt in. Fields decline with
              `data-beginner-keyboard="off"`.
            */}
            <BeginnerKeyboardProvider>
              {/* The app notification stack (docs/NOTIFICATIONS.md). Holds state only;
                  Layout's shells draw it (NotificationViewport). */}
              <NotificationProvider>
              {/* The app-opening cover, played on every cold start before auth resolves
                  (docs/LOGIN_REWORK.md § 1). Layout mounts its slot in both shells. */}
              <BootCoverProvider renderCover={LAUNCH_OPENS_ON_HOME ? renderQuietCover : renderBootCover} renderScene={renderBootScene}>
                <Layout>
                  <Routes>{APP_ROUTES.map(renderRoute)}</Routes>
                </Layout>
              </BootCoverProvider>
              {/* Focus mode's "it turned itself off" popup, on whatever page is up
                  (docs/FOCUS_MODE.md § 4). */}
              <FocusEndedNoticeHost />
              {/* The one shared "No connection" notice (docs/NOTIFICATIONS.md § 3a "Failures"). */}
              <ConnectionNoticeHost />
              </NotificationProvider>
            </BeginnerKeyboardProvider>
          </ConfirmationProvider>
        </VocabularyUpdateProvider>
        </MinutePointsProvider>
      </AuthProvider>
    </ThemeContextProvider>
  );
}

export default App;
