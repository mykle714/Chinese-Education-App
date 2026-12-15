/**
 * The cold-start cover's sky (bootSky.ts): the main world's sky at the device's hour, under the
 * last weather the device saw for the cached user — and only theirs, only with the Weather
 * effects setting on, and tester pins only for a tester.
 *
 * The setting and the time-of-day pin are module-level stores read at import, so each case
 * writes storage first and then imports a fresh module graph (`vi.resetModules`).
 *
 * Covers: src/features/deckTower/launch/bootSky.ts, src/features/deckTower/weatherMemory.ts.
 * Docs: docs/LAUNCH_SCREEN.md § "The sky cover".
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "../../../../types";
import type { WeatherNow } from "../../../../api/weather";

/** A Map-backed Storage, installed as the global the modules read. */
function memoryStorage(): Storage {
    const m = new Map<string, string>();
    return {
        get length() { return m.size; },
        clear: () => m.clear(),
        getItem: (k) => (m.has(k) ? m.get(k)! : null),
        key: (i) => [...m.keys()][i] ?? null,
        removeItem: (k) => void m.delete(k),
        setItem: (k, v) => void m.set(k, String(v)),
    };
}

const USER = { id: "u-1", username: "learner" } as unknown as User;
const TESTER = { id: "u-1", username: "tester", isFeatureTester: true } as unknown as User;
const RAIN: WeatherNow = { kind: "rain", intensity: 0.5, wmoCode: 63 } as WeatherNow;
/** A fixed instant, so the clock half is the same in every case. */
const NOW = Date.UTC(2026, 5, 21, 12, 0, 0);

beforeEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = memoryStorage();
    vi.resetModules();
});
afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
});

/** Fresh modules, after storage is set: the cover's answer, and td's own sky maths to compare with. */
async function load() {
    const { bootSky } = await import("../bootSky");
    const { towerLight, timeOfDayAt } = await import("../../timeOfDay");
    const { deviceLocation } = await import("../../../../timeOfDay/sunTimes");
    const { weatherDaySky } = await import("../../weatherSky");
    const { writeCachedUser } = await import("../../../../utils/cachedUser");
    const { writeLastWeather } = await import("../../weatherMemory");
    const clockLight = towerLight(timeOfDayAt(NOW, deviceLocation()));
    /** td's main sky at NOW's hour under `weather`. */
    const tdSky = (weather: WeatherNow | null) => clockLight.skyOf({ sky: weatherDaySky(weather) });
    return { bootSky, towerLight, weatherDaySky, tdSky, clockLight, writeCachedUser, writeLastWeather };
}

describe("bootSky", () => {
    it("paints clear weather at the clock's hour when nothing is remembered", async () => {
        const { bootSky, tdSky, clockLight } = await load();
        expect(bootSky(NOW)).toEqual({ ground: tdSky(null), stars: clockLight.groundStars });
    });

    it("paints the cached user's last weather when the setting is on", async () => {
        localStorage.setItem("deckTower.weatherEffects", "1");
        const { bootSky, tdSky, writeCachedUser, writeLastWeather } = await load();
        writeCachedUser(USER);
        writeLastWeather(USER.id, RAIN);
        expect(bootSky(NOW).ground).toBe(tdSky(RAIN));
        expect(tdSky(RAIN)).not.toBe(tdSky(null));
    });

    it("ignores the remembered weather with the setting off", async () => {
        const { bootSky, tdSky, writeCachedUser, writeLastWeather } = await load();
        writeCachedUser(USER);
        writeLastWeather(USER.id, RAIN);
        expect(bootSky(NOW).ground).toBe(tdSky(null));
    });

    it("never reuses another account's weather", async () => {
        localStorage.setItem("deckTower.weatherEffects", "1");
        const { bootSky, tdSky, writeCachedUser, writeLastWeather } = await load();
        writeCachedUser(USER);
        writeLastWeather("u-2", RAIN);
        expect(bootSky(NOW).ground).toBe(tdSky(null));
    });

    it("treats a corrupt entry as nothing remembered", async () => {
        localStorage.setItem("deckTower.weatherEffects", "1");
        localStorage.setItem("deckTower.lastWeather", "{");
        const { bootSky, tdSky, writeCachedUser } = await load();
        writeCachedUser(USER);
        expect(bootSky(NOW).ground).toBe(tdSky(null));
    });

    it("honours a tester's pinned night (stars on)", async () => {
        localStorage.setItem("cow.testingFeatures", "1");
        localStorage.setItem("deckTower.timeOfDayOverride", "night");
        const { bootSky, towerLight, weatherDaySky, writeCachedUser } = await load();
        writeCachedUser(TESTER);
        const night = towerLight({ from: "night", to: "night", t: 0 });
        expect(bootSky(NOW)).toEqual({ ground: night.skyOf({ sky: weatherDaySky(null) }), stars: night.groundStars });
        expect(night.groundStars).toBeGreaterThan(0);
    });

    it("ignores a pin on a learner's device", async () => {
        localStorage.setItem("cow.testingFeatures", "1");
        localStorage.setItem("deckTower.timeOfDayOverride", "night");
        const { bootSky, tdSky, clockLight, writeCachedUser } = await load();
        writeCachedUser(USER);
        expect(bootSky(NOW)).toEqual({ ground: tdSky(null), stars: clockLight.groundStars });
    });
});
