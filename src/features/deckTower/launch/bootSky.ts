import { readCachedUser } from "../../../utils/cachedUser";
import { readTestingFeaturesSwitch } from "../../../hooks/useTestingFeatures";
import { readWeatherEffectsEnabled } from "../../../hooks/useWeatherEffectsSetting";
import { readTimeOfDayOverride } from "../../../timeOfDay/useDayClock";
import { timeOfDayAt, type TimeOfDay } from "../../../timeOfDay/dayPhase";
import { deviceLocation } from "../../../timeOfDay/sunTimes";
import { towerLight } from "../timeOfDay";
import { weatherDaySky } from "../weatherSky";
import { pinnedWeather } from "../towerWeather";
import { readLastWeather, readWeatherOverride } from "../weatherMemory";
import type { WeatherNow } from "../../../api/weather";

/**
 * bootSky.ts — the cold-start cover's sky (docs/LAUNCH_SCREEN.md § "The sky cover").
 *
 * The main world's sky as td will draw it, worked out on the device with NO API call:
 *   - the time of day from the device's clock and timezone (`timeOfDayAt` + `deviceLocation`,
 *     the same clock as td's useDayClock), or a feature tester's pinned phase;
 *   - the weather from the last answer this device saw for the cached user
 *     (weatherMemory.ts → `readLastWeather`; owner, 2026-12-14: "whatever weather was last
 *     registered"), or a tester's pinned weather. None when the per-device Weather effects
 *     setting is off (td then draws clear too), and clear when nothing is remembered.
 * From those: the sky colour (`towerLight(time).skyOf(main under that weather)`, exactly td's
 * `light.skyOf(skyWorlds.core)`) and the ground stars' opacity (`towerLight().groundStars`: 0
 * by day, 0.55 at night, blended through twilight) — the same numbers td's SpaceBackdrop starts
 * from, so the fade onto td shows no jump on a launch whose weather has not changed.
 *
 * The tester gate is td's `useTestingFeatures()` (the account flag AND the device switch), read
 * from the cached user, so a stale pin on a shared device never colours a learner's launch.
 *
 * Read ONCE at boot (App.tsx → `BOOT_SKY`): the cover lasts a second or two, so a twilight
 * moving under it does not matter.
 *
 * Layer: feature page logic (src/features/deckTower/launch). Pure apart from the storage reads.
 * Runs in the MAIN chunk, so it imports only leaf modules (no `../iso` barrel): timeOfDay.ts
 * and weatherSky.ts keep to leaf imports for it.
 * Depended on by: App.tsx (`BOOT_SKY`). Tests: launch/__tests__/bootSky.test.ts.
 */

export interface BootSky {
    /** The cover's ground: the main world's sky. */
    ground: string;
    /** The stars over it (StarField `opacity`); 0 = none. */
    stars: number;
}

/** The time of day td will show: the clock, or a tester's pinned phase. */
function bootTimeOfDay(now: number, tester: boolean): TimeOfDay {
    const pin = tester ? readTimeOfDayOverride() : "auto";
    // As useDayClock applies a pin: the phase held, no blend.
    return pin === "auto" ? timeOfDayAt(now, deviceLocation()) : { from: pin, to: pin, t: 0 };
}

/** The weather td will start from: a tester's pin, else the remembered answer (setting on). */
function bootWeather(userId: string | undefined, tester: boolean): WeatherNow | null {
    const pin = tester ? readWeatherOverride() : "auto";
    // A pin shows even with the setting off (useTowerWeather).
    if (pin !== "auto") return pinnedWeather(pin);
    if (!readWeatherEffectsEnabled() || userId === undefined) return null;
    return readLastWeather(userId)?.weather ?? null;
}

export function bootSky(now: number = Date.now()): BootSky {
    const user = readCachedUser();
    const tester = !!user?.isFeatureTester && readTestingFeaturesSwitch();
    const light = towerLight(bootTimeOfDay(now, tester));
    const weather = bootWeather(user?.id, tester);
    return { ground: light.skyOf({ sky: weatherDaySky(weather) }), stars: light.groundStars };
}
