/**
 * pawnEntrances.ts — the ways a pawn can ARRIVE in a scene (docs/ISO_ART_FRAMEWORK.md
 * § "Pawn entrances").
 *
 * An entrance is a pure timeline of the pawn's pose, played by usePawnMotion before it
 * hands the pawn over to its idle wander. Every entrance is timed by its LANDING — the
 * moment the pawn's feet first rest on the floor (`landMs` after it starts) — not by its
 * start.
 *
 * Depended on by: usePawnMotion.ts (plays the frames), IsoPawn.tsx (`entrance` prop), the
 * flp's hint pawn (HintPawn.tsx → `hintPawnDrop`, docs/HINT_PAWN.md) — its only live
 * caller — and LaunchScreen.tsx (copies the falling pose).
 */

import { fallDistanceAt, fallMs, fallParams } from "../../../theme/gravity";

/** The pawn's pose at one instant of an entrance. Lengths in world units. */
export interface PawnEntranceFrame {
    /** Height of the feet above the floor. */
    hop: number;
    /** Body scale about the feet (squash / stretch). */
    sx: number;
    sy: number;
    /** The floor shadow's scale (1 = full) and opacity. */
    shadowScale: number;
    shadowOpacity: number;
}

export interface PawnEntrance {
    id: string;
    /** ms from the entrance's start to the feet touching the floor. */
    landMs: number;
    /** ms from start to the end of the entrance (≥ landMs: the landing's follow-through). */
    durationMs: number;
    /** The pose `t` ms after the start, for 0 ≤ t ≤ durationMs. */
    frame: (t: number) => PawnEntranceFrame;
}

const easeOutSq = (u: number) => (1 - u) * (1 - u);

// ── Fall from a height ─────────────────────────────────────────────────────────
// Physics: the `skyFall` fall type (src/theme/gravity.ts → `fallParams("skyFall")`). Its
// gravity is also the pawn's own (`pawnGravity`, usePawnMotion).

/** The landing squash, then back to its normal shape. Harder than a startle's landing: it fell a long way. */
const SKY_FALL_SQUASH_MS = 260;
const SKY_FALL_SQUASH = 0.3;
/**
 * The shadow is a faint dot while the pawn is high, and grows to full size and tone over
 * the last this-many units of the fall — the "something is coming down here" cue.
 */
const SKY_FALL_SHADOW_REACH = 12;

/**
 * A fall from `height` world units over the floor, under the `skyFall` physics: stretched
 * along the fall, the shadow growing in over the last SKY_FALL_SHADOW_REACH units, a hard
 * squash on landing. The flp's hint pawn drops from the top of the screen onto its platform
 * with it, the height measured per arrival (HintPawn.tsx → hintPawnDrop).
 */
export function fallFromHeight(height: number, id = "fall-from-height"): PawnEntrance {
    // The pawn sky fall's own gravity, start speed and jerk (src/theme/gravity.ts → `fallParams("skyFall")`).
    const fall = fallParams("skyFall");
    const landMs = fallMs(Math.max(0, height), fall);
    return {
        id,
        landMs,
        durationMs: landMs + SKY_FALL_SQUASH_MS,
        frame: (t) => {
            if (t < landMs) {
                const s = t / 1000;
                const hop = Math.max(0, height - fallDistanceAt(s, fall));
                const air = Math.min(1, hop / SKY_FALL_SHADOW_REACH);
                // Stretched along the fall.
                return { hop, sx: 0.92, sy: 1.1, shadowScale: 1 - 0.8 * air, shadowOpacity: 1 - air };
            }
            const u = Math.min(1, (t - landMs) / SKY_FALL_SQUASH_MS);
            const d = SKY_FALL_SQUASH * easeOutSq(u);
            return { hop: 0, sx: 1 + 0.75 * d, sy: 1 - d, shadowScale: 1, shadowOpacity: 1 };
        },
    };
}
