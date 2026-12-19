import { useEffect, useMemo, type ReactNode } from "react";
import { setFooterCastShadow } from "../../components/footerCastShadow";
import { useTestingFeatures } from "../../hooks/useTestingFeatures";
import { useThemeColor } from "../../hooks/useThemeColor";
import { useDayClock } from "../../timeOfDay/useDayClock";
import ShootingStars from "../deckTower/ShootingStars";
import StarField from "../deckTower/StarField";
import { useTowerWeather } from "../deckTower/useTowerWeather";
import { weatherDaySky } from "../deckTower/weatherSky";
import { sortLookAt, type SortLook } from "./sortTimeOfDay";

/**
 * useSkyGroundLook — a page that stands ON THE TOWER'S SKY (the main world's weather sky by
 * day, that sky turned to night after dark, with the tower's stars): its look at the
 * learner's time of day, and the claims that go with that ground.
 *
 * Three pages stand there. The Dictionary (a footer tab, dictionary/useDictionaryLook.ts) is
 * switched to; the other two are dashed into from td's menu row (DeckTowerPage → `dashTo`): the
 * Add Cards page (acp, docs/SORT_CARDS_REQUIREMENTS.md § 4.9 — this was its inline setup
 * until 2026-12-10) and the Community page (docs/COMMUNITY_PAGE.md § Look, since 2026-12-10).
 * Because their ground IS td's sky, the dash (src/hooks/pageDash.ts) cruises through one
 * colour from tower to page and back — which is what makes the transition read as the camera
 * panning along one sky, rather than blending into a different page ground.
 *
 * Returns:
 *   look      sortLookAt (sortTimeOfDay.ts) — ground, on-sky ink, keycaps, the wash, stars,
 *             nightShare. Blends through twilight like the tower (NOT snapped, unlike a
 *             Tier 2 page's useTier2Look).
 *   backdrop  the tower's night sky (StarField + ShootingStars) for NodePage's `backdrop`.
 *             Memoised on the look's star values only: acp re-renders on every drag move.
 *
 * Claims while mounted: the browser chrome / status-bar strip (useThemeColor) and the slab
 * footer's cast shadow (footerCastShadow.ts), both the sky ground's.
 *
 * Tester overrides (the time-of-day pin, the weather pin) apply only while testing features
 * are on. Only the weather's HUE is honoured — no rain, snow, fog or lightning is drawn.
 *
 * Call it ONCE per page (the page root), then pass the look down.
 *
 * Layer: feature hook (src/features/discover — beside sortTimeOfDay.ts, whose look it builds).
 * Depended on by: discover/AddCardsPage.tsx, community/CommunityPage.tsx,
 * dictionary/useDictionaryLook.ts.
 */
export function useSkyGroundLook(): { look: SortLook; backdrop: ReactNode } {
    const testingFeatures = useTestingFeatures();
    // The app's shared day clock — the one the Deck Tower reads — so the page shows the
    // hour the tower does.
    const { time } = useDayClock(testingFeatures);
    // The same weather observation and tester pin as the tower; its day sky is the ground.
    const { weather } = useTowerWeather(testingFeatures);
    const mainDaySky = weatherDaySky(weather);
    const look = useMemo(() => sortLookAt(time, mainDaySky), [time, mainDaySky]);

    const backdrop = useMemo(
        () => (
            <>
                <StarField opacity={look.stars} />
                <ShootingStars active={look.shootingStars} />
            </>
        ),
        [look.stars, look.shootingStars]
    );

    // The status-bar band and the home-screen app's glyph scheme follow the ground.
    useThemeColor(look.ground);
    // The slab footer casts its shadow onto this ground.
    useEffect(() => {
        setFooterCastShadow(look.groundShadow);
        return () => setFooterCastShadow(null);
    }, [look.groundShadow]);

    return { look, backdrop };
}
