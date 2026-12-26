import { describe, expect, it } from "vitest";
import { ROUTE_META, findRoute, routeChrome, routeFooterTab, routeShell } from "../routes/routeMeta";
import { APP_ROUTES } from "../routes/registry";
import { routeSlideDir } from "../utils/pageTransition";
import { ROUTED_GAMES } from "../games/registry";
import { isFeatureEnabled } from "../../server/contracts/featureFlags";

/**
 * Pins the route table (src/routes/routeMeta.ts) — the single table that the
 * router, the shell, the footer and the page transitions all derive from.
 *
 * These assertions are transcribed from the FOUR hand-synced tables this registry
 * replaced (App.tsx's inline <Route> list, Layout's MOBILE_DEMO_PATHS,
 * FooterPresenter's FOOTER_ROUTES/_PREFIXES, pageTransition's
 * NODE_ROUTES/NODE_PREFIXES/LEAF_EXACT), so they double as a behavioural diff: any
 * route whose classification changed unintentionally fails here.
 *
 * The one DELIBERATE behaviour change is called out in its own test below.
 *
 * See docs/ARCHITECTURE_REVIEW.md finding 4.
 */

describe("route registry integrity", () => {
  it("has no duplicate paths", () => {
    const paths = ROUTE_META.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("gives every footer-bearing route a real tab, and every tab route a footer", () => {
    for (const route of ROUTE_META) {
      // A 'tab' route IS a footer destination, so it must name its tab.
      if (route.chrome === "tab") expect(route.footerTab).toBeDefined();
      // Nothing outside the phone frame can show the in-frame footer.
      if (route.footerTab) expect(route.shell).toBe("frame");
    }
  });

  it("never marks a plain-shell route as sliding", () => {
    // The view transition is a phone-frame affordance; a plain page has nothing to
    // slide over.
    for (const route of ROUTE_META.filter((r) => r.shell === "plain")) {
      expect(route.chrome).toBe("none");
    }
  });

  it("code-splits EVERY route", () => {
    // Tier 1 item 2 of docs/REACT_NATIVE_MIGRATION.md: 31 of the 37 routes used to
    // be static imports, so a cold start parsed the entire page tree before it
    // could paint. Pinned here because the regression is invisible — adding a page
    // with a plain `import` still works perfectly, it just quietly moves that page
    // (and everything it pulls in) back into the main chunk.
    //
    // React tags lazy components with this symbol; there is no public predicate.
    const LAZY = Symbol.for("react.lazy");
    const eager = APP_ROUTES.filter(
      (r) => (r.Component as unknown as { $$typeof?: symbol }).$$typeof !== LAZY
    ).map((r) => r.path);
    expect(eager).toEqual([]);
  });

  it("binds a component to every row, and no orphans", () => {
    // APP_ROUTES throws at import if a row has no component, so reaching this
    // assertion already proves that direction; this pins the count both ways.
    expect(APP_ROUTES).toHaveLength(ROUTE_META.length);
  });
});

describe("findRoute", () => {
  it("matches parameterized patterns the way the router does", () => {
    expect(findRoute("/discover/sort/zh")?.path).toBe("/discover/sort/:language");
    expect(findRoute("/reader/42")?.path).toBe("/reader/:id");
  });

  it("does not let a parent path swallow its children", () => {
    expect(findRoute("/flashcards/writing/notebook")?.path).toBe("/flashcards/writing/notebook");
    expect(findRoute("/dictionary")?.path).toBe("/dictionary");
  });

  it("strips a querystring or hash before matching", () => {
    expect(findRoute("/discover/sort/zh?level=3")?.path).toBe("/discover/sort/:language");
    expect(findRoute("/dictionary#top")?.path).toBe("/dictionary");
  });

  it("returns undefined for an unknown path rather than the catch-all", () => {
    // "*" would match everything; consumers must not inherit the 404's shell.
    expect(findRoute("/no/such/page")).toBeUndefined();
    // The Discover hub was deleted 2026-10-17; only its /discover/sort drill-in remains.
    expect(findRoute("/discover")).toBeUndefined();
    // The Menu bento page was deleted 2026-11-06; the Menu tab raises a popover instead.
    expect(findRoute("/menu")).toBeUndefined();
    // The Games hub and the /friends page were deleted 2026-11-06 (Friends lives in the
    // AccountSheet; games are flp breaks, their own pages off behind `standaloneGames`).
    expect(findRoute("/games")).toBeUndefined();
    expect(findRoute("/friends")).toBeUndefined();
    // Deleted 2026-11-04 with the old Home page: its legacy paths, the Centers, the
    // collection/deck pages, the standalone flp, and the tower's old address.
    for (const gone of [
      "/flashcards/decks", "/flashcards/mastered", "/flashcards/reading", "/flashcards/writing",
      "/flashcards/collection/all", "/flashcards/deck/7", "/flashcards/learn", "/deck-tower",
      "/games/speed-reading", "/games/memory-map", "/games/writing-grid", "/games/superposition",
    ]) {
      expect(findRoute(gone)).toBeUndefined();
    }
  });
});

describe("shell classification matches the old MOBILE_DEMO_PATHS behaviour", () => {
  const FRAME = [
    "/",
    "/lessons", "/reader", "/dictionary",
    // Flag-gated (server/contracts/featureFlags.ts): with the feature off the path is
    // not a route at all, so it has no shell to assert.
    ...(isFeatureEnabled("community") ? ["/community"] : []),
    "/tester-dashboard", "/soft-shapes", "/thick-outlines", "/settings",
    "/discover/sort/zh", "/discover/sort/es",
    "/reader/abc-123",
    ...ROUTED_GAMES.map((g) => g.route),
  ];
  // The auth pages moved into the frame on 2026-11-14: the boot cover opens onto `/login`,
  // and a shell switch under it would remount the cover (docs/LOGIN_REWORK.md § 1).
  const AUTH_IN_FRAME = ["/login", "/register"];

  it.each(FRAME)("%s renders in the phone frame", (path) => {
    expect(routeShell(path)).toBe("frame");
  });

  it.each(AUTH_IN_FRAME)("%s (auth) renders in the phone frame", (path) => {
    expect(routeShell(path)).toBe("frame");
  });

  it("falls back to the plain shell for an unknown path", () => {
    expect(routeShell("/no/such/page")).toBe("plain");
  });
});

describe("footer tab matches the old FOOTER_ROUTES behaviour", () => {
  const EXPECTED: Array<[string, string | undefined]> = [
    // "/" is the Deck Tower (2026-11-04), the first tab. There is no "/menu" route: the
    // Menu tab raises a popover (2026-11-06), and only its destinations light "menu".
    ["/", "deck"],
    // Lessons took Arena's footer slot (2026-11-10). Arena is a Menu popover row again since
    // 2026-12-07 (Community took its td menu key), so it lights the Menu tab.
    ["/lessons", "lessons"],
    ...(isFeatureEnabled("arena")
      ? ([["/arena", "menu"]] as Array<[string, string | undefined]>)
      : []),
    // Dictionary took Account's footer slot (2026-10-09); /account is no longer a route.
    ["/dictionary", "dictionary"],
    ...(isFeatureEnabled("community")
      ? ([["/community", "deck"]] as Array<[string, string | undefined]>)
      : []),
    ["/reader", "menu"],
    // Footerless. Add Cards (a drill-in from the Deck Tower) lost its footer 2026-12-14:
    // its way out is the gold exit plate.
    ["/discover/sort/zh", undefined],
    ["/reader/abc", undefined],
    ["/tester-dashboard", undefined],
    ["/soft-shapes", undefined],
    ["/thick-outlines", undefined],
    ["/settings", undefined],
    ["/login", undefined],
  ];

  it.each(EXPECTED)("%s → %s", (path, tab) => {
    expect(routeFooterTab(path)).toBe(tab);
  });
});

describe("page transitions match the old NODE/LEAF tables", () => {
  const NODE = [
    "/reader",
    ...(isFeatureEnabled("arena") ? ["/arena"] : []),
    "/discover/sort/zh",
    "/reader/abc",
  ];
  const LEAF = [
    "/tester-dashboard",
    "/soft-shapes",
    "/thick-outlines",
    "/settings",
  ];
  const NO_SLIDE = ["/", "/lessons", "/dictionary", "/login"];

  it.each(NODE)("%s slides in from the right", (path) => {
    expect(routeSlideDir(path)).toBe("right");
  });

  it.each(LEAF)("%s slides up", (path) => {
    expect(routeSlideDir(path)).toBe("up");
  });

  it.each(NO_SLIDE)("%s does not slide", (path) => {
    expect(routeSlideDir(path)).toBeNull();
  });

  it("strips a querystring, as the old implementation did", () => {
    expect(routeSlideDir("/discover/sort/zh?level=3")).toBe("right");
  });
});

describe("FIXED: every game page slides up", () => {
  /**
   * The bug this registry was built to make impossible.
   *
   * `LEAF_EXACT` in the old pageTransition.ts listed "/games/bubble-match" by hand
   * and simply omitted "/games/word-search" — so Word Search returned null and
   * silently lost the slide-up view transition, even though WordSearchPage renders
   * <LeafPage> exactly like Bubble Match does. Game routes are now derived from
   * ROUTED_GAMES, so a new game cannot be forgotten.
   */
  it.each(ROUTED_GAMES.map((g) => g.route))("%s slides up", (route) => {
    expect(routeSlideDir(route)).toBe("up");
    expect(routeChrome(route)).toBe("leaf");
  });

  // Game pages are mounted only while the `standaloneGames` flag is on (ROUTED_GAMES).
  it.runIf(isFeatureEnabled("standaloneGames"))("covers word-search specifically — this was the regression", () => {
    expect(routeSlideDir("/games/word-search")).toBe("up");
  });
});

describe("access classification", () => {
  // The 'account' level went with `users.isPublic` (docs/LOGIN_REWORK.md Q7).
  it("has only the 'open' and 'any' access levels", () => {
    expect(new Set(ROUTE_META.map((r) => r.access))).toEqual(new Set(["open", "any"]));
  });

  it("mounts login, register, both settings pages and the 404 with no auth wrapper", () => {
    const open = ROUTE_META.filter((r) => r.access === "open").map((r) => r.path).sort();
    // `/settings/account` is open for the same reason `/settings` is: the theme and
    // language preferences have to be reachable before a session exists, and the
    // account half of the page renders its own signed-out state.
    expect(open).toEqual(["*", "/login", "/register", "/settings", "/settings/account"].sort());
  });
});
