import type { WeatherNow } from "../../api/weather";
import { parseWeatherOverride, type WeatherOverride } from "./towerWeather";

/**
 * weatherMemory.ts — what the device remembers about the Deck Tower's weather between
 * launches (docs/DECK_TOWER.md § "Weather", docs/LAUNCH_SCREEN.md § "The sky cover").
 *
 *   last answer   the last REAL (unpinned) GET /api/weather answer, per user, in localStorage
 *                 (`deckTower.lastWeather`). Written by useTowerWeather on every answer, read
 *                 at boot by the cold-start cover (launch/bootSky.ts), which paints that
 *                 weather's sky before any API call — "whatever weather was last registered"
 *                 (owner, 2026-12-14). No age limit: a week-old answer still beats a guess,
 *                 and td under the cover takes the fresh answer as it lands. `weather` null is
 *                 an answer too ("no weather": not ok, no location).
 *   tester pin    the feature tester's pinned weather (WeatherToggle), per device. Moved here
 *                 from useTowerWeather so the boot cover reads it the same way.
 *
 * Layer: feature store helpers (src/features/deckTower). Pure localStorage reads/writes; every
 * read fails closed (storage blocked or a corrupt entry → nothing remembered). Imports only
 * leaf modules: the boot cover runs it in the MAIN chunk.
 *
 * Depended on by: useTowerWeather.ts (writes the answer, reads + writes the pin),
 * launch/bootSky.ts (reads both).
 */

/** The tester pin's key (kept from useTowerWeather, so pins already set survive the move). */
export const WEATHER_OVERRIDE_KEY = "deckTower.weatherOverride";

/** The last answer's key. Versioned value, so a shape change can be told from an old entry. */
const LAST_WEATHER_KEY = "deckTower.lastWeather";

interface StoredWeather {
    v: 1;
    userId: string;
    weather: WeatherNow | null;
}

/** The tester's pinned weather on this device ("auto" when none, or storage is blocked). */
export function readWeatherOverride(): WeatherOverride {
    try {
        return parseWeatherOverride(localStorage.getItem(WEATHER_OVERRIDE_KEY));
    } catch {
        return "auto";
    }
}

/** Store (or, with "auto", clear) the tester's pin. */
export function writeWeatherOverride(v: WeatherOverride): void {
    try {
        if (v === "auto") localStorage.removeItem(WEATHER_OVERRIDE_KEY);
        else localStorage.setItem(WEATHER_OVERRIDE_KEY, v);
    } catch {
        // Storage unavailable — the pin just won't persist past this session.
    }
}

/** Remember `weather` as `userId`'s last real answer. */
export function writeLastWeather(userId: string, weather: WeatherNow | null): void {
    try {
        const entry: StoredWeather = { v: 1, userId, weather };
        localStorage.setItem(LAST_WEATHER_KEY, JSON.stringify(entry));
    } catch {
        // Storage unavailable or full: the next cold start just paints clear weather.
    }
}

/**
 * `userId`'s last real answer, or undefined when this device has none for that user (another
 * account's answer is never reused). `{ weather: null }` = the last answer was "no weather".
 */
export function readLastWeather(userId: string): { weather: WeatherNow | null } | undefined {
    try {
        const raw = localStorage.getItem(LAST_WEATHER_KEY);
        if (raw === null) return undefined;
        const entry = JSON.parse(raw) as Partial<StoredWeather> | null;
        if (!entry || entry.v !== 1 || entry.userId !== userId) return undefined;
        const w = entry.weather;
        // The sky reads the code and the kind; anything else is a corrupt entry.
        if (w !== null && (typeof w !== "object" || typeof w.kind !== "string" || typeof w.wmoCode !== "number")) return undefined;
        return { weather: w ?? null };
    } catch {
        return undefined;
    }
}
