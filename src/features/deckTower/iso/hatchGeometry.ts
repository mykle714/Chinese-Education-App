import { convexHull, projectOutline, roundedRectWorld, toPath, type Projector, type WorldRect } from "./geometry";

/**
 * hatchGeometry.ts — the footprints of the floor hatches things rise out of (IsoHatch,
 * docs/ISO_ART_FRAMEWORK.md § "IsoHatch"): the focus lever's (the only one since
 * IsoModeSwitch was deleted on 2026-11-08). Its own module so the component files export only components (fast refresh),
 * and so layouts (towerPlatforms.ts) can use a footprint as a pawn obstacle without
 * importing a component.
 *
 * Also the clip IsoHatch hides what has sunk below the floor with (`openingSweepPath`).
 */

/** The focus lever's square opening (world units). */
export const LEVER_HOLE = 1.0;
/** IsoLever's base box height (world units). */
export const LEVER_BASE_HEIGHT = 0.3;
/**
 * Where a card swept into the lever (IsoCardSweep, the focus-on shrink — docs/DECK_TOWER.md
 * § "Tower resizes") ends its flight: the base's top centre, this far above the hatch centre.
 */
export const LEVER_INTAKE_Z = LEVER_BASE_HEIGHT;

/** A hatch of `w` × `d` (square when `d` is omitted) centred at `at` — also the pawns' obstacle. */
export function hatchFootprint(at: { x: number; y: number }, w: number, d: number = w): WorldRect {
    return { x: at.x - w / 2, y: at.y - d / 2, w, d, r: 0.18 };
}

/** The lever's hatch. */
export function leverFootprint(at: { x: number; y: number }): WorldRect {
    return hatchFootprint(at, LEVER_HOLE);
}

/**
 * A floor opening's outline swept straight up the screen: the region in which something
 * sunk into the opening can still be seen. Anything under the floor projects BELOW the
 * opening's outline (world −z is screen +y), so clipping to this cuts off exactly what the
 * floor in front of the opening hides, while what shows through the opening and everything
 * standing above it stays visible. Used by IsoHatch.
 */
export function openingSweepPath(proj: Projector, opening: WorldRect, floorZ: number): string {
    const outline = projectOutline(proj, roundedRectWorld(opening), floorZ);
    return toPath(convexHull([...outline, ...outline.map((p) => ({ x: p.x, y: p.y - 4000 }))]));
}
