// The iso world's FALL PHYSICS — per fall type, each with its own gravity, start speed and jerk.
//
// Every fall in the Deck Tower's world belongs to one FALL TYPE, and each type has its own
// three parameters (`FallParams`):
//
//   skyFall       the flp hint pawn's drop — AND the pawn's   pawnEntrances.ts → `fallFromHeight`
//                 own physics: poke jump, bounces            usePawnMotion.ts (gravity only:
//                                                              `pawnGravity`)
//   skyDrop       a sky drop's falling tower                 towerResizes.ts → SKY_DROP
//   collapse      a ghost collapse's settling runs           iso/cardCollapse.ts → `planCardCollapse`
//   launchScreen  the launch screen's pawn drop              launch/LaunchScreen.tsx → `planDrop`
//
// History: until 2026-11-20 morning each fall had its own gravity constant; they were folded
// into one shared gravity, then a start speed and a jerk were added, then (owner, 2026-11-20)
// split back out per fall type so each can be tuned on its own. All start at the same values
// (110 / 0 / 0). A `trapDoor` type (the deck swap's falling tower) and the /gravity-lab page
// that tuned them live were deleted on 2026-12-13 with the deck swap.
//
// The pawn's upward throws (poke) take only the skyFall GRAVITY: they are set by their apex
// heights, and start speed / jerk are fall knobs, never throw knobs.
//
// Units: gravity world units / s², start speed world units / s (downward), jerk world
// units / s³. A pawn is ~2 units tall, so this is cartoon gravity.
//
// NOT covered: ConfettiBurst (src/components/ConfettiBurst.tsx) — it falls in SCREEN px over
// DOM, not in the iso world, so it keeps its own px/s² constant.
//
// Docs: docs/ISO_ART_FRAMEWORK.md.

/** Everything a fall depends on. */
export interface FallParams {
    /** Gravity, world units / s² (> 0). */
    g: number;
    /** Start speed, world units / s downward (≥ 0). 0 = from rest. */
    v0: number;
    /**
     * Jerk, world units / s³ (≥ 0): how fast the acceleration grows (a fall accelerates at
     * g + j·t). Positive only (owner, 2026-11-20): with j ≥ 0 every fall lands and its curve is
     * a cubic a CSS cubic-bezier represents exactly (`fallEasing`).
     */
    j: number;
}

export type FallType = "skyFall" | "skyDrop" | "collapse" | "launchScreen";

/** The hardcoded parameters per fall type. 110 is the pawn's long-tuned gravity (it was PAWN_GRAVITY). */
const FALL_DEFAULTS: Record<FallType, FallParams> = {
    skyFall: { g: 110, v0: 0, j: 0 },
    skyDrop: { g: 110, v0: 0, j: 0 },
    collapse: { g: 110, v0: 0, j: 0 },
    launchScreen: { g: 110, v0: 0, j: 0 },
};

/** The parameters for `type`. */
export function fallParams(type: FallType): FallParams {
    return FALL_DEFAULTS[type];
}

/** The pawn's own gravity (poke, bounces): the sky fall's (owner, 2026-11-20). */
export function pawnGravity(): number {
    return fallParams("skyFall").g;
}

// ── Fall math — the one source for every fall's time, position and CSS curve ──────
//
// A fall of `distance` world units that starts at speed v0 (downward), under gravity g with
// jerk j (acceleration g + j·t):
//   distance fallen after s seconds   d(s) = v0·s + ½·g·s² + ⅙·j·s³
//   time to fall `distance`           T    = the root of d(T) = distance (closed form when
//                                            j = 0: (√(v0² + 2·g·distance) − v0) / g)
// A planner reads `fallParams(type)` once and passes the same object to every call, so a
// plan's time and its curve always agree.

/** World units fallen `seconds` into a fall. */
export function fallDistanceAt(seconds: number, p: FallParams): number {
    const s = Math.max(0, seconds);
    return p.v0 * s + 0.5 * p.g * s * s + (p.j * s * s * s) / 6;
}

/** Ms to fall `distance` world units. */
export function fallMs(distance: number, p: FallParams): number {
    if (distance <= 0) return 0;
    // The constant-acceleration time: exact when j = 0, and an upper bound otherwise (jerk only
    // adds distance), so Newton's method started here walks down onto the root monotonically —
    // d(s) is increasing and convex for s ≥ 0, which is what makes that safe.
    let s = (Math.sqrt(p.v0 * p.v0 + 2 * p.g * distance) - p.v0) / p.g;
    if (p.j > 0) {
        for (let i = 0; i < 40; i++) {
            const speed = p.v0 + p.g * s + 0.5 * p.j * s * s;
            const step = (fallDistanceAt(s, p) - distance) / speed;
            s -= step;
            if (Math.abs(step) < 1e-9) break;
        }
    }
    return s * 1000;
}

/**
 * The fall of `distance` as a CSS easing, for a fall played as a CSS animation over
 * `fallMs(distance, p)`. Normalized (x = t / T, y = d / distance), the fall is the cubic
 *   y = a·x + b·x² + c·x³,  a = v0·T / D,  b = ½·g·T² / D,  c = ⅙·j·T³ / D  (a + b + c = 1).
 * A cubic bezier with its x control points at 1/3 and 2/3 has x linear in its parameter, so it
 * is exactly ANY such cubic: y1 = a / 3, y2 = (b + 2a) / 3. At v0 = j = 0 this is (1/3, 0),
 * (2/3, 1/3): y = x², a fall from rest.
 */
export function fallEasing(distance: number, p: FallParams): string {
    if (distance <= 0) return "cubic-bezier(0.3333, 0.0000, 0.6667, 0.3333)";
    const t = fallMs(distance, p) / 1000;
    const a = (p.v0 * t) / distance;
    const b = (0.5 * p.g * t * t) / distance;
    return `cubic-bezier(0.3333, ${(a / 3).toFixed(4)}, 0.6667, ${((b + 2 * a) / 3).toFixed(4)})`;
}
