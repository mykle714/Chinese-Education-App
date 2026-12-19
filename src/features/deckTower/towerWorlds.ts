import { COLORS } from "../../theme/colors";
import { ISO, platformTone, type IsoSurface, type PlatformTone } from "./iso";
import { FLOOR_Z, GROUND_Z } from "./towerPlatforms";
import type { MasteryWorldId } from "../../../server/contracts/wire";

/**
 * towerWorlds.ts — the Deck Tower's worlds: one per mastery BAR, each the same platform
 * (towerPlatforms.ts) in its own colours (docs/DECK_TOWER.md § "Worlds").
 *
 * Layer: page constants (feature module `src/features/deckTower`). The learner swipes
 * between them (useWorldPan.ts); each world's tower reads its decks through its own bar.
 *
 *   reading ←  core  → writing        (WORLD_ORDER, left to right)
 *
 * The main (core) world is always there; reading / writing only while the account has
 * that goal on (`users.readingGoal` / `writingGoal`).
 *
 * Colours (the DAY look — at night reading and writing take their own `nightSky`, main's sky is turned by timeOfDay.ts `NIGHT_SKY`, and the rest is lit by the wash, docs/DECK_TOWER.md § "Time of day"): main is a light sky blue (skyClear, its clear-weather sky; weatherSky.ts turns it by the weather) on a gold platform, reading a green sky (grnSky) on
 * a pink platform (pnk), writing a cherry-blossom pink sky (pnkSky) on a cornflower platform (bluCorn). Each platform sits clear of its
 * sky and of the yellow LEARNING plate (yelM); writing's cornflower platform is well darker
 * than the MASTERED plate (bluM, every world: 82% vs 88% L), so the plate still reads on it.
 * (Writing's sky is no longer its bar's purple — a world's colours are its own, not
 * MASTERY_BAR_HUES.)
 *
 * The focus lever's ball is the same red (`ISO.leverKnob`, redMk) in every world, so the
 * lever reads as one control wherever it stands. `world()` still takes a per-world
 * `leverKnob` should a future sky clash with the red. With focus mode on, the ball is
 * `leverKnobFocus` (ISO.leverKnobFocus, grnMk) instead, in every world.
 */

export type TowerWorldId = MasteryWorldId;

/** A night sky in OKLCH: lightness 0–1, chroma, hue in degrees. */
export interface NightSky {
    L: number;
    C: number;
    h: number;
}

export interface TowerWorld {
    id: TowerWorldId;
    /** The world's name on the neighbouring worlds' swipe indicators. */
    name: string;
    /** The page title while this world is on screen (the deck shown is on the plate and top card). */
    title: string;
    /**
     * The sky the platform floats in — its DAY sky. Night's is derived from it
     * (timeOfDay.ts `phaseSky`); the page draws `litWorld(world, light)`, whose `sky`,
     * `ground`, `platform`, `floor`, `leverKnob` and `leverKnobFocus` are the world at the current hour.
     */
    sky: string;
    /**
     * The world's own NIGHT sky (OKLCH), used by `phaseSky` in place of the shared
     * `NIGHT_SKY` turn. Absent = the turn (main: its day sky follows the weather, so its
     * night must follow too). ⚠️ Outside the colour framework, which has no night tier.
     */
    nightSky?: NightSky;
    platform: PlatformTone;
    /** The platform's top — the stacks and pawns stand on it, and their shadows fall on it. */
    floor: IsoSurface;
    /** The sky's plane below the platform, which receives its shadow. */
    ground: IsoSurface;
    /** The focus lever's ball (IsoLever `knob`) — chosen to stand off this world's sky. */
    leverKnob: string;
    /** The focus lever's ball while focus mode is on (DeckTowerPlatform → `lever.focusOn`). */
    leverKnobFocus: string;
}

/** Reading's night: aurora teal (#004C37 — red channel clipped, just outside sRGB), a 22° turn of grnSky toward blue. */
const READING_NIGHT_SKY: NightSky = { L: 0.36, C: 0.095, h: 172 };
/** Writing's night: velvet violet (#372053), a 47° turn of pnkSky toward violet. */
const WRITING_NIGHT_SKY: NightSky = { L: 0.3, C: 0.09, h: 302 };

function world(
    id: TowerWorldId,
    name: string,
    title: string,
    sky: string,
    platformBase: string,
    nightSky?: NightSky,
    leverKnob: string = ISO.leverKnob,
): TowerWorld {
    const platform = platformTone(platformBase);
    return {
        id,
        name,
        title,
        sky,
        ...(nightSky ? { nightSky } : {}),
        platform,
        floor: { z: FLOOR_Z, color: platform.material.top },
        ground: { z: GROUND_Z, color: sky },
        leverKnob,
        leverKnobFocus: ISO.leverKnobFocus,
    };
}

export const TOWER_WORLDS: Record<TowerWorldId, TowerWorld> = {
    core: world("core", "Main", "Flashcards", COLORS.skyClear, COLORS.gld),
    // Night skies chosen 2026-11-08 in an OKLCH explorer (the "Aurora" and "Velvet violet"
    // presets). Reading's teal is the sky its rare aurora (towerAurora.ts) is drawn on.
    reading: world("reading", "Reading", "Reading", COLORS.grnSky, COLORS.pnk, READING_NIGHT_SKY),
    writing: world("writing", "Writing", "Writing", COLORS.pnkSky, COLORS.bluCorn, WRITING_NIGHT_SKY),
};

/** Left to right. A swipe LEFT moves the camera right (core → writing); a swipe RIGHT, left. */
export const WORLD_ORDER: readonly TowerWorldId[] = ["reading", "core", "writing"];

/**
 * TOWER_WORLDS with main's day sky set by the weather (weatherSky.ts → `weatherDaySky`). Memoise
 * on that hex: `towerLight().skyOf` caches per world OBJECT, so a new object per render would
 * defeat it. Here rather than in weatherSky.ts since 2026-12-14, so weatherSky.ts stays a leaf
 * module the main chunk can import (the boot cover, launch/bootSky.ts).
 */
export function worldsUnderWeather(daySky: string): Record<TowerWorldId, TowerWorld> {
    return { ...TOWER_WORLDS, core: { ...TOWER_WORLDS.core, sky: daySky } };
}
