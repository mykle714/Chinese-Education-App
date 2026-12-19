import type { IsoWash } from "../iso";
import { litWorld, towerLight } from "../timeOfDay";
import { TOWER_WORLDS, type TowerWorld } from "../towerWorlds";

/**
 * launchLook.ts — the login screen's scene colours (docs/LAUNCH_SCREEN.md § "Leaving the login
 * screen").
 *
 * The main world in CLEAR weather, ALWAYS by day, whatever the clock says (owner,
 * 2026-11-11). Day's sky is `COLORS.skyClear`, main's sky, from the colour framework. Its sky must
 * equal BOOT_COVER_GROUND (src/components/bootCover/bootCoverGround.ts), the login screen's own
 * background, painted while the scene's chunk loads (guarded by __tests__/launchLook.test.ts).
 * It was also the cold-start cover's look until 2026-12-14; the cover now shows the true time
 * of day and the last weather (bootSky.ts).
 *
 * Layer: feature page logic (src/features/deckTower/launch). Pure.
 * Depends on: timeOfDay.ts (`litWorld`, `towerLight`), towerWorlds.ts.
 * Depended on by: BootSceneStill.tsx (`SCENE_LOOK`), LaunchSceneStill.tsx (the `LaunchLook` type).
 */

/** The launch screen's look: the main world lit by day, and day's wash. */
export interface LaunchLook {
    /** `sky` is the cover's colour; platform and floor are lit. */
    world: TowerWorld;
    /** Day's wash, for the platform and the pawn. */
    wash: IsoWash;
}

/** The main world in clear weather, by day. */
export function launchLook(): LaunchLook {
    const light = towerLight({ from: "day", to: "day", t: 0 });
    return { world: litWorld(TOWER_WORLDS.core, light), wash: light.wash };
}
