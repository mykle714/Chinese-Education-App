/**
 * homeLaunch — whether this td mount should open on the HOME stage (docs/HOME_SCREEN.md
 * § "When it shows").
 *
 * The home screen shows at most ONCE PER APP LAUNCH (one JS session — a cold start or a reload),
 * not again within `HOME_COOLDOWN_MS` of the last launch that showed it (utils/homeShownAt.ts),
 * and only when the launch itself landed on td (`/`). A launch that deep-links somewhere else
 * (`/dictionary`, a cdp, `/arena`) never shows it later, when the learner taps the Deck tab:
 * that is navigation, not an app open.
 *
 * "Landed on td" reads the DOCUMENT's own URL (the navigation timing entry), which no SPA
 * route change rewrites — not `window.location`, which by the time the lazily-loaded td module
 * runs may already be a later route.
 *
 * Layer: feature page logic (src/features/deckTower/home). Pure module state, no React.
 * Depended on by: DeckTowerPage.tsx (`homeDueOnLaunch` read once per mount, `markHomeTaken`
 * and `markHomeShown` on mount),
 * src/App.tsx (`launchedOnTd`: the launch prefetches, docs/LAUNCH_SCREEN.md § "Mastered count
 * prefetch" and § "td chunk preload"; `launchOpensOnHome`: the quiet boot cover).
 */

import { readCachedUser } from "../../../utils/cachedUser";
import { homeCoolingDown, saveHomeShownAt } from "../../../utils/homeShownAt";
import { readSavedHomeMasteredCount } from "../../../utils/savedMasteredCount";

/** Set once the launch's home screen has been taken (td mounted with it due). */
let homeTaken = false;

/** The pathname the document was loaded at; `/` when the timing API is missing. */
function launchPathname(): string {
    try {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (nav?.name) return new URL(nav.name).pathname;
    } catch {
        // An old WebView without Navigation Timing L2 — fall through to the safe default.
    }
    return "/";
}

/** Read once at module load: the launch either opened on td or it did not. */
const LAUNCHED_ON_TD = launchPathname() === "/";

/** Whether this launch landed on td (`/`): the app-level launch prefetches key on it (App.tsx). */
export function launchedOnTd(): boolean {
    return LAUNCHED_ON_TD;
}

/**
 * Whether td should open on the home stage. PURE (a read) so it is safe as a `useState`
 * initializer, which StrictMode may call twice; the page calls `markHomeTaken` from an
 * effect once it has mounted with the answer.
 */
export function homeDueOnLaunch(): boolean {
    return LAUNCHED_ON_TD && !homeTaken;
}

/** The launch's home screen is spent: every later td mount opens straight on the tower. */
export function markHomeTaken(): void {
    homeTaken = true;
}

/**
 * A launch has opened on the home: start its cooldown. Only for a launch that really showed it,
 * so a launch that skipped the home never pushes the next one further away.
 */
export function markHomeShown(userId: string): void {
    saveHomeShownAt(userId);
}

/**
 * Whether the launch's home shows for this user: a saved all-languages Mastered count above 0
 * on this device, and no launch home in the last `HOME_COOLDOWN_MS` (docs/HOME_SCREEN.md
 * § "When it shows"). The ONE rule, read both by td at
 * mount (`DeckTowerPage` → `homeOnLaunch`) and at boot (`launchOpensOnHome`).
 */
export function homeShowsFor(userId: string): boolean {
    const saved = readSavedHomeMasteredCount(userId);
    return saved !== null && saved > 0 && !homeCoolingDown(userId);
}

/**
 * Read at BOOT, before auth or td exist (App.tsx → the boot cover's choice): will this launch
 * open on the home stage? It lands on `/`, the device has a cached user (utils/cachedUser.ts —
 * AuthContext adopts it at once, so td mounts as that user), and that user's home shows. Then
 * the boot cover is the quiet one, with no pawn (docs/LAUNCH_SCREEN.md § "The quiet cover").
 * A wrong guess (the restore finds another account) is safe: td then holds the quiet cover
 * like the pawn one, up to its ceiling.
 */
export function launchOpensOnHome(): boolean {
    if (!LAUNCHED_ON_TD) return false;
    const cached = readCachedUser();
    return !!cached && homeShowsFor(cached.id);
}
