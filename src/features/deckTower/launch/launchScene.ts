import { makeProjector } from "../iso";
import { HEAD_CENTRE, HEAD_RADIUS } from "../iso/pawnFigure";

/**
 * launchScene.ts — the login screen's still scene's scale and placement (LaunchSceneStill.tsx,
 * docs/LAUNCH_SCREEN.md § "Leaving the login screen"). Kept out of LaunchSceneStill.tsx so that
 * file exports only components (react-refresh). Was launchDrop.ts, which also planned the
 * boot cover's pawn drop (removed 2026-12-14).
 *
 * Layer: feature module (pure; no React). Readers: launch/LaunchSceneStill.tsx.
 */

/** Screen px per world unit. */
export const LAUNCH_UNIT = 30;
export const LAUNCH_PROJ = makeProjector(LAUNCH_UNIT);
/** Screen px from the pawn's feet up to the top of its head, standing at rest (pawnFigure.ts). */
export const PAWN_HEAD_TOP_PX = HEAD_CENTRE * LAUNCH_PROJ.heightUnit + HEAD_RADIUS * LAUNCH_PROJ.facingScaleAt(0, 0, 0);
/** Where the pawn's feet (the floor's centre) sit, as a share of the screen's height from the top. */
export const FEET_AT_SCREEN_Y = 0.8;
