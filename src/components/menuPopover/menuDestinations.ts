import { useAuth } from "../../AuthContext";
import { useTestingFeatures } from "../../hooks/useTestingFeatures";
import { isFeatureEnabled } from "../../../server/contracts/featureFlags";
import type { RampHue } from "../../theme/colors";

/**
 * The Menu's destinations: every page the footer's Menu tab can open.
 *
 * This list used to be the tile list of the `/menu` bento page (MenuPage, deleted
 * 2026-11-06). The Menu tab now raises a popover of rows (MenuPopover) instead of
 * navigating, and this hook is what both halves of that list come from.
 *
 * Two groups, drawn with a hairline between them:
 *   - `main`: the learner-facing destinations, in reading order. Order is
 *     load-bearing: the first row is the one nearest the eye when the popover rises.
 *   - `gated`: authoring / QA tools that exist only for accounts holding a grant. They
 *     sit under the hairline so a tool that can rewrite authored content reads as a
 *     tool rather than as another destination, and so the main list keeps the same shape
 *     for every account.
 *
 * Every flag-gated row needs its flag (server/contracts/featureFlags.ts); for Arena,
 * the Voice Tutor and Sentence Tiles this list is the ONLY navigational entry, so dropping the row is
 * the whole client-side entry gate (docs/FEATURE_FLAGS.md). A gated tool needs its grant (and its feature's flag,
 * if it has one). The grant says the account may use it; the flag says the feature exists.
 *
 * Hues are the destinations' existing identities (the ramp hue each wore as a bento
 * tile): one feature, one hue.
 *
 * There is no Dictionary or Lessons row: both are footer tabs, so a row would be a second
 * door to the same room. Community has no row: since 2026-12-07 it is a key in the Deck
 * Tower's menu row (it took Arena's slot there; Community's flag gates that key,
 * DeckTowerPage → `menuItems`). Arena came back here the same day (a footer tab
 * 2026-11-04 → 11-10, a row here 11-10 → 11-27, a td menu key 11-27 → 12-07). There is no
 * Compare row either: Compare is a sheet over a word (docs/WORD_COMPARE_FEATURE.md).
 *
 * Docs: docs/NAVIGATION.md § Menu, docs/FEATURE_FLAGS.md, docs/FEATURE_TESTING.md.
 * LAYER: shared UI data hook (reads auth + flags; renders nothing).
 */

export interface MenuDestination {
    key: string;
    /** Route a tap navigates to. Also the prefix that marks the row current (its drill-ins). */
    route: string;
    title: string;
    /** Material Symbols name. */
    icon: string;
    hue: RampHue;
}

export interface MenuDestinations {
    main: MenuDestination[];
    gated: MenuDestination[];
}

export function useMenuDestinations(): MenuDestinations {
    const { user } = useAuth();
    const testingFeatures = useTestingFeatures();

    const main: MenuDestination[] = [
        // No Games row: the Games hub was deleted 2026-11-06 and the routed games' pages
        // are off (`standaloneGames` flag). Games are played as flp breaks in the Deck Tower.
        routeDest("reader", "/reader", "Reader", "article", "pur"),
        // No Adventures row since 2026-11-27: the story list is the Reader's third collection
        // (features/reader/ReaderCollectionTiles; docs/CYOA_FEATURE.md § 7).
        // Voice Tutor (docs/VOICE_ASSISTANT.md Q2) — its ONLY entry point. `pur` is also the
        // voice pages' accent (features/voice/voiceStyles → VOICE_HUE). Reader is `pur` too;
        // the owner's UX pass may give voice its own hue.
        ...(isFeatureEnabled("voiceAssistant")
            ? [routeDest("voice", "/voice", "Voice Tutor", "graphic_eq", "pur")]
            : []),
        // Arena (docs/ARENA_FEATURE.md) — its ONLY entry point again since 2026-12-07, when
        // Community took its key in the Deck Tower's menu row. `yel` + `emoji_events` are the
        // hue and icon it has worn everywhere (footer tab, Menu row, td key).
        ...(isFeatureEnabled("arena")
            ? [routeDest("arena", "/arena", "Arena", "emoji_events", "yel")]
            : []),
        // Study Challenges (docs/STUDY_CHALLENGE.md § 1) — its ONLY entry point since
        // 2026-12-22 (it was a tile on the AccountSheet's Follow tab). Flag OFF. Not for a
        // GUEST: a challenge shows you to your opponent, and a guest is never shown to anyone
        // (docs/GUEST_MODE.md). `org` + `swords` are the hue and glyph its tile wore.
        // ⚠️ The tile carried the pending-challenge count, the ONLY way a challenge is
        // announced; this row has no badge yet — see docs/DEFERRED_WORK.md before turning the
        // flag on.
        ...(isFeatureEnabled("studyChallenge") && !user?.isGuest
            ? [routeDest("challenges", "/friends/challenges", "Challenges", "swords", "org")]
            : []),
        // No Community row since 2026-12-07: Community is a key in the Deck Tower's menu row
        // (DeckTowerPage → `menuItems`, docs/DECK_TOWER.md § "The menu row").
        // No Friends row: the `/friends` page was deleted 2026-11-06, and Friends lives only
        // in the AccountSheet's Friends tab (raised from the Deck Tower avatar).
        // Sentence Tiles (docs/SENTENCE_TILES_GAME.md) — its ONLY entry point. Testing phase: shown
        // only with testing features on (the server refuses non-testers regardless). `moss` is a hue
        // no other Menu row wears; the game's tiles and accents use it too (sentenceTilesStyles.ts).
        ...(isFeatureEnabled("sentenceTiles") && testingFeatures
            ? [routeDest("sentence-tiles", "/sentence-tiles", "Sentence Tiles", "grid_view", "moss")]
            : []),
        // Imposter (docs/IMPOSTER_GAME.md § 6) — its ONLY entry point. Testing phase, like Sentence
        // Tiles: testing features on (the server refuses non-testers regardless). `tea` is a hue no
        // other Menu row wears; the game's buttons and turn marker use it (imposterStyles → GAME_HUE).
        ...(isFeatureEnabled("imposter") && testingFeatures
            ? [routeDest("imposter", "/imposter", "Imposter", "theater_comedy", "tea")]
            : []),
        // Launch (docs/LAUNCH_GAME.md) — its ONLY entry point; same testing gate as Imposter. `org`
        // is a hue no other Menu row wears, and the game's own (launchStyles → GAME_HUE).
        ...(isFeatureEnabled("launchDuel") && testingFeatures
            ? [routeDest("launch-duel", "/launch-duel", "Launch", "rocket_launch", "org")]
            : []),
    ];

    const gated: MenuDestination[] = [
        // Feature testers with testing features on (useTestingFeatures) AND admins
        // (users.isAdmin, migration 168). TesterDashboardPage applies the same pair as a
        // route bounce (docs/NAVIGATION.md § Tester Dashboard).
        ...(testingFeatures || user?.isAdmin
            ? [
                  routeDest("tester-dashboard", "/tester-dashboard", "Tester Dashboard", "dashboard", "blu"),
                  // The rounder td + cards page look, beside today's (features/softShapes) — its ONLY entry point.
                  routeDest("soft-shapes", "/soft-shapes", "Soft Shapes", "rounded_corner", "gld"),
                  // Today's assets with thick outlines (features/thickOutlines) — its ONLY entry point.
                  routeDest("thick-outlines", "/thick-outlines", "Thick Outlines", "border_color", "pur"),
              ]
            : []),
    ];

    return { main, gated };
}

/** Shorthand for one row. */
function routeDest(key: string, route: string, title: string, icon: string, hue: RampHue): MenuDestination {
    return { key, route, title, icon, hue };
}

/** True when `pathname` is `dest.route` or one of its drill-ins. */
export function isCurrentDestination(dest: MenuDestination, pathname: string): boolean {
    return pathname === dest.route || pathname.startsWith(`${dest.route}/`);
}
