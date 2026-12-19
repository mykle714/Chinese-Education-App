// Leaf modules, NOT the `./iso` barrel: App.tsx computes the boot cover's sky with
// `towerLight` in the MAIN chunk (launch/bootSky.ts), and the barrel would pull the whole iso
// kit in with it (docs/LAUNCH_SCREEN.md § "The sky cover").
import { hexToOklch, hueTurn, oklchToHex, type IsoWash } from "../../timeOfDay/wash";
import { mixHex } from "../../theme/shadeHex";
import { washTone } from "./iso/wash";
import { phaseShare, type DayPhase, type TimeOfDay } from "../../timeOfDay/dayPhase";
import { phaseWash } from "../../timeOfDay/wash";
import type { TowerWorld } from "./towerWorlds";

/**
 * timeOfDay.ts — the Deck Tower's time of day: day and night, blended gradually across
 * twilights anchored to the learner's real sunrise and sunset
 * (docs/DECK_TOWER.md § "Time of day").
 *
 * Layer: page logic (feature module `src/features/deckTower`). Pure — `useTimeOfDay.ts`
 * samples it on a clock; DeckTowerPage paints with the result.
 *
 * WHEN each phase holds — the keyframes around the learner's real sunrise and sunset and
 * the hour-long day ↔ night twilight blends — is the shared clock in src/timeOfDay/dayPhase.ts
 * (`timeOfDayAt`); this file says only what a phase LOOKS like over the tower.
 *
 * ── What a phase changes ───────────────────────────────────────────────────────
 *   - SKY: each world's own day sky (TowerWorld.sky, a COLORS token) by day. At night,
 *     the world's own `nightSky` (OKLCH, towerWorlds.ts — reading's aurora teal, writing's
 *     velvet violet) or, for a world without one (main), its day sky turned in OKLCH
 *     (`NIGHT_SKY`): its hue rotated part-way toward night's hue along the shortest arc, its
 *     lightness set to night's and its chroma to night's (scaled down for a desaturated
 *     day sky — overcast's grey — by `SATURATED_DAY_CHROMA`). ⚠️ Derived colours, outside the colour framework:
 *     the framework has no night tier.
 *   - SPACE: each world's night sky (`phaseSky(world, "night")`, DeckTowerPage → `spaceSkies`)
 *     at EVERY hour — the colour a tall tower climbs into. At night the sky already is it.
 *   - AURORA: a rare (1%) aurora over the reading world's night — towerAurora.ts.
 *   - WASH (night only; `phaseWash`, src/timeOfDay/wash.ts): everything drawn ON the sky (platform, cards, pawns, clouds, wind,
 *     plates, the page's white text and arrows) is lit by night's light (the iso
 *     framework's ambient wash); day leaves it as drawn. The sky itself is
 *     never washed — it IS the light. HTML over the tower (the flp session, the slab
 *     footer) is NOT washed: its SVG-filter wash was cut 2026-10-30 (CPU-rasterised, laggy).
 *   - STARS: night shows the star field faintly from the ground (`PHASE_STARS`); space
 *     still brings them in fully as a tall tower is climbed.
 *   - SHOOTING STARS: while the look is mostly night (`shootingStars`), SpaceBackdrop's
 *     ShootingStars layer fires an occasional burst of 1–3 meteors.
 *
 * Depends on: src/timeOfDay/dayPhase.ts, iso/wash.ts. Depended on by: useTimeOfDay.ts, DeckTowerPage.tsx.
 */

// The clock moved to the shared src/timeOfDay/ (2026-10-29); re-exported so the tower's
// own importers (towerWorlds, the tests) keep their paths.
export { timeOfDayAt, type DayPhase, type TimeOfDay } from "../../timeOfDay/dayPhase";

/**
 * Night's sky for a world WITHOUT its own `TowerWorld.nightSky` (today: main), as a turn
 * of the world's day sky (OKLCH): `hueBy` of the shortest turn toward `hue`, at lightness
 * `L` and chroma `C`. Night is dark and cool but keeps most of
 * the world's own hue (a 35% turn toward 270°). It is also the world's SPACE, at every hour
 * (DeckTowerPage → `spaceSkies`), so a climb at night does not change colour. (Dawn and sunset had their own, much stronger turns until
 * they were cut 2026-11-04 — docs/TOWER_WEATHER_SKY.md § 1 — along with the per-world
 * `skyRecipes` overrides, which only ever overrode those two.)
 */
interface SkyRecipe {
    hue: number;
    hueBy: number;
    L: number;
    C: number;
}

const NIGHT_SKY: SkyRecipe = { hue: 270, hueBy: 0.35, L: 0.34, C: 0.08 };

/**
 * The day-sky chroma at or above which night takes its full `NIGHT_SKY.C`. Every weather
 * sky in the L 0.77 family (gamut-max chroma, 0.116 and up) is
 * above it, so their nights are unchanged. A DESATURATED day sky gets the same share of
 * night's chroma, so a grey day would turn into a darker grey night rather than night blue
 * (2026-11-13, docs/TOWER_WEATHER_SKY.md § 2). Today two of main's skies sit just
 * under it: clear (`skyClear`, chroma 0.1095 since 2026-12-18; night ≈ #16395F, ~99.5% of
 * night's chroma) and overcast (weatherSky.ts → `OVERCAST_SKY`, 0.0919; ≈ #22385A, ~84%). No shipped sky is grey any more; this rule is
 * kept so a future desaturated sky still darkens to a grey night.
 */
const SATURATED_DAY_CHROMA = 0.11;

/** The star field's opacity from the ground, per phase (SpaceBackdrop `groundStars`). */
const PHASE_STARS: Record<DayPhase, number> = { day: 0, night: 0.55 };

/** The sky-bearing part of a world: its day sky, and its own night sky if it has one. */
export type SkyWorld = Pick<TowerWorld, "sky"> & Partial<Pick<TowerWorld, "nightSky">>;

/**
 * A world's sky at `phase`: its day sky by day. At night, the world's own `nightSky`
 * (reading, writing — towerWorlds.ts) when it has one, else the day sky turned by
 * `NIGHT_SKY` (main, whose day sky follows the weather).
 */
export function phaseSky(world: SkyWorld, phase: DayPhase): string {
    const daySky = world.sky;
    if (phase === "day") return daySky;
    if (world.nightSky) return oklchToHex(world.nightSky.L, world.nightSky.C, world.nightSky.h);
    const [, dayC, h] = hexToOklch(daySky);
    const nightC = NIGHT_SKY.C * Math.min(1, dayC / SATURATED_DAY_CHROMA);
    return oklchToHex(NIGHT_SKY.L, nightC, (h + hueTurn(h, NIGHT_SKY.hue) * NIGHT_SKY.hueBy + 360) % 360);
}

/** Everything the page paints with for one time of day. */
export interface TowerLight {
    time: TimeOfDay;
    /** The iso scene's ambient wash (IsoScene `wash`), also for the page's own sky-borne UI. */
    wash: IsoWash;
    /** The star field's opacity from the ground. */
    groundStars: number;
    /** Whether meteors fly (ShootingStars): true while night outweighs day in the blend. */
    shootingStars: boolean;
    /** Night's share of the blend, 0 (day) → 1 (night). The aurora fades in by it (towerAurora.ts). */
    nightShare: number;
    /** A world's sky at this time (unwashed: the sky is the light). Pass the TOWER_WORLDS entry. */
    skyOf: (world: SkyWorld) => string;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function towerLight(time: TimeOfDay): TowerLight {
    const { from, to, t } = time;
    // Keyed by the world object (TOWER_WORLDS entries are constants), memoised per light.
    const skies = new WeakMap<SkyWorld, string>();
    return {
        time,
        wash: phaseWash(time),
        groundStars: lerp(PHASE_STARS[from], PHASE_STARS[to], t),
        // Night's share of the blend: 1 holding night, 1 − t leaving it, t entering it.
        shootingStars: phaseShare(time, "night") >= 0.5,
        nightShare: phaseShare(time, "night"),
        skyOf: (world) => {
            let sky = skies.get(world);
            if (sky === undefined) {
                sky = mixHex(phaseSky(world, from), phaseSky(world, to), t);
                skies.set(world, sky);
            }
            return sky;
        },
    };
}

/**
 * A world as it looks under `light`: its sky (and the sky's ground plane, which takes the
 * platform's shadow) at this time, its platform, floor and lever ball washed. (Space is
 * not part of a world: the page takes it from `phaseSky(world, "night")`.)
 */
export function litWorld(world: TowerWorld, light: TowerLight): TowerWorld {
    const sky = light.skyOf(world);
    const platform = washTone(world.platform, light.wash);
    return {
        ...world,
        sky,
        platform,
        floor: { ...world.floor, color: platform.material.top },
        ground: { ...world.ground, color: sky },
        leverKnob: light.wash(world.leverKnob),
        leverKnobFocus: light.wash(world.leverKnobFocus),
    };
}
