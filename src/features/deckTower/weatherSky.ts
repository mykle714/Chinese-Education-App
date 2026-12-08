import type { WeatherNow } from "../../api/weather";
import { COLORS } from "../../theme/colors";
import { hexToOklch, oklchToHex } from "./iso";
import { TOWER_WORLDS, type TowerWorld, type TowerWorldId } from "./towerWorlds";
import { isHailCode } from "./towerWeather";

/**
 * weatherSky.ts — the main world's DAY sky under the learner's weather
 * (docs/TOWER_WEATHER_SKY.md § 2). Weather sets the HUE; every kind sits at the
 * original `bluMk` lightness (oklch L 0.77) at the most chroma sRGB holds there, so clear
 * weather (and no weather at all) is the original electric blue, the ramp's `bluMk`
 * (`#59BFFF`), and worse weather turns it step by step toward violet. The one exception is
 * OVERCAST, which keeps the cloudy hue and lifts its lightness to a pale sky blue
 * (`OVERCAST_SKY`), at the most chroma sRGB holds at that lighter L.
 *
 * Night still comes from `phaseSky` (timeOfDay.ts), which turns whatever day sky it is
 * given, so night is tinted by the weather too (damped by night's 35% turn), and an
 * overcast's slightly softer chroma gives a slightly softer night (phaseSky scales night's chroma by the day's).
 * Reading and writing keep their fixed skies (their weather is a later design). The Sort
 * Cards page follows the same hue for its ground (sortTimeOfDay.ts) without the particles.
 *
 * Layer: page logic (feature module `src/features/deckTower`). Pure.
 *
 * Colours: clear is `COLORS.bluMk`; the other hexes are NOT in COLORS
 * (src/theme/colors.ts). They are computed per hue (gamut-max chroma at L 0.77) and live
 * here because nothing else uses them.
 *
 * Depends on: src/api/weather.ts (types), towerWorlds.ts, towerWeather.ts (`isHailCode`).
 * Depended on by: DeckTowerPage.tsx, discover/AddCardsPage.tsx (hue only, no particles). Docs: docs/TOWER_WEATHER_SKY.md, docs/DECK_TOWER.md § "Weather".
 */

/** The sky kinds, in hue order (overcast last: it is the one lifted lightness). Finer than `WeatherKind`:
 *  partly cloudy vs overcast, and hail (towerWeather.ts → `HAIL_CODES`), are told apart by WMO code. */
type SkyKind = "clear" | "snow" | "partlyCloudy" | "rain" | "hail" | "storm" | "fog" | "overcast";

/** Partly cloudy's sky (254°) — the sky "cloudy" (then = overcast) had until 2026-11-13. */
const PARTLY_CLOUDY_SKY = "#7DB8FF";

/**
 * OVERCAST's chroma: the gamut edge at OVERCAST_LIGHTNESS and hue 254° (0.0919 — any higher
 * and a channel clips), so overcast is a full-strength pale blue like the other skies,
 * just lighter. Every other weather sky sits at gamut-max chroma too (~0.12 at L 0.77).
 * History: 0.03 → 0.04 (owner, 2026-11-13: "slightly bluer and lighter, like the sky when
 * it's overcast", a pale blue-grey #B3C6DE) → 0.0919 (owner, 2026-11-27, tuned in the Sky
 * Lab with "Max chroma" on). ⚠️ If OVERCAST_LIGHTNESS or the hue moves, re-derive this:
 * it is the gamut edge for THIS L and hue only.
 */
const OVERCAST_CHROMA = 0.0919;
/**
 * OVERCAST's lightness: above every other weather sky's L 0.77, because a real overcast
 * sky is a bright, pale sheet, not a dim one (owner, 2026-11-13 — raised from 0.77).
 */
const OVERCAST_LIGHTNESS = 0.82;

/**
 * Overcast's sky (2026-11-13): DERIVED from the weather system rather than picked — the
 * cloudy family's own hue (PARTLY_CLOUDY_SKY's 254°), lifted to OVERCAST_LIGHTNESS at
 * OVERCAST_CHROMA. ≈ #9AC8FF, a pale sky blue (it was the blue-grey #B3C6DE until
 * 2026-11-27). Night ≈ #22385A: its chroma is just under SATURATED_DAY_CHROMA, so
 * timeOfDay.ts → `phaseSky` gives it ~84% of night's chroma, a touch softer than the other
 * nights (night's lightness is its own, so OVERCAST_LIGHTNESS does not reach it).
 * ⚠️ Outside the colour framework, like the other sky hexes here.
 */
const OVERCAST_SKY = (() => {
    const [, , h] = hexToOklch(PARTLY_CLOUDY_SKY);
    return oklchToHex(OVERCAST_LIGHTNESS, OVERCAST_CHROMA, h);
})();

/**
 * oklch(77% Cmax h) per kind — the hue in the comment — with two exceptions: overcast
 * (L 0.82, Cmax there = 0.0919) and HAIL (owner, 2026-11-29, tuned in the Sky Lab from
 * Facebook Messenger's classic blue #0084FF: #2495FF, oklch ≈ 67.5% 0.206 255° — deeper and
 * far more saturated than the family, so hail reads as its own sky; ΔE ≈ 12–13 to its
 * neighbours vs the family's 0.4–1.8). Night ≈ #1C3861. Hail covers freezing drizzle / rain
 * (the "sleet" kind before 2026-11-29, then #8DB4FF at 263°, indistinguishable from rain)
 * AND thunderstorm-with-hail 96/99 (storm's sky before).
 */
const SKY_BY_KIND: Record<SkyKind, string> = {
    clear: COLORS.bluMk,     // 239° — #59BFFF, the ramp's blue mark (computed: #58BFFF)
    snow: "#79B9FF",         // 252°
    partlyCloudy: PARTLY_CLOUDY_SKY, // 254°
    overcast: OVERCAST_SKY,  // 254°, L 0.82, chroma 0.0919 — #9AC8FF, the pale blue
    rain: "#88B5FF",         // 260° — drizzle and rain
    hail: "#2495FF",         // 255°, L 0.675, chroma 0.206 — freezing drizzle / rain and thunderstorm with hail
    storm: "#93B2FF",        // 267°
    fog: "#9DAEFF",          // 274°
};

/** WMO weather code → sky kind. Unknown codes fall back to the observation's `kind`. */
function skyKindOf(weather: WeatherNow): SkyKind {
    const c = weather.wmoCode;
    if (c === 0 || c === 1) return "clear";
    if (c === 2) return "partlyCloudy";
    if (c === 3) return "overcast";
    if (c === 45 || c === 48) return "fog";
    if (isHailCode(c)) return "hail";
    if ((c >= 51 && c <= 55) || (c >= 61 && c <= 65) || (c >= 80 && c <= 82)) return "rain";
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
    if (c >= 95 && c <= 99) return "storm";
    switch (weather.kind) {
        case "drizzle":
        case "rain":
            return "rain";
        case "cloudy":
            return "partlyCloudy";
        default:
            return weather.kind;
    }
}

/** The main world's day sky for this observation; null (loading, off, no location) = clear. */
export function weatherDaySky(weather: WeatherNow | null): string {
    return weather ? SKY_BY_KIND[skyKindOf(weather)] : SKY_BY_KIND.clear;
}

/**
 * TOWER_WORLDS with main's day sky set by the weather. Memoise on `weatherDaySky(...)`:
 * `towerLight().skyOf` caches per world OBJECT, so a new object per render would defeat it.
 */
export function worldsUnderWeather(daySky: string): Record<TowerWorldId, TowerWorld> {
    return { ...TOWER_WORLDS, core: { ...TOWER_WORLDS.core, sky: daySky } };
}
