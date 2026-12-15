import { type ReactNode, type Ref } from "react";
import { Box } from "@mui/material";
import { IsoPlatform, IsoScene, type WorldRect } from "../iso";
import { REST_POSE, pawnFigure } from "../iso/pawnFigure";
import { useIsoPalette, useIsoProjector } from "../iso/sceneContext";
import type { LaunchLook } from "./launchLook";
import { FEET_AT_SCREEN_Y, LAUNCH_PROJ, PAWN_HEAD_TOP_PX } from "./launchScene";

/**
 * LaunchSceneStill — the login screen's scene: a mini platform a fifth of the way up the
 * screen with the pawn standing on it, still (docs/LOGIN_REWORK.md Q12, docs/LAUNCH_SCREEN.md
 * § "Leaving the login screen"). Drawn in the launch look (launchLook.ts: main by day, clear).
 *
 * This file was LaunchScreen.tsx, the cold-start cover whose pawn dropped onto this platform.
 * The drop was removed on 2026-12-14 (owner: "rid of all pawn jumping and falling"; the
 * cover is now SkyBootCover); the still scene is what remains.
 *
 * Layer: feature page view (src/features/deckTower/launch). Rendered by BootSceneStill.tsx
 * (lazily loaded by App.tsx → `renderBootScene`).
 * Depends on: the iso framework (IsoScene, IsoPlatform, pawnFigure), launchLook.ts,
 * launchScene.ts. Docs: docs/LAUNCH_SCREEN.md.
 */

// ── Scene ────────────────────────────────────────────────────────────────────

/** Screen px per world unit — launchScene.ts → LAUNCH_PROJ. */
const PROJ = LAUNCH_PROJ;
/** The mini platform: a small rounded slab, about 180 px across. Its floor is z = 0. */
const PLATFORM: WorldRect = { x: 0, y: 0, w: 3, d: 3, r: 0.48 };
const PLATFORM_THICKNESS = 0.9;
/** The pawn stands in the middle of the floor. */
const PAWN_FEET = { x: PLATFORM.w / 2, y: PLATFORM.d / 2, z: 0 };

/** The scene's px box, from the slab's projected corners and the pawn's head (as in HintPawn). */
const SCENE_BOX = (() => {
    const pad = 4;
    const left = PROJ.project(PLATFORM.x, PLATFORM.y + PLATFORM.d, 0).x;
    const right = PROJ.project(PLATFORM.x + PLATFORM.w, PLATFORM.y, 0).x;
    const feet = PROJ.project(PAWN_FEET.x, PAWN_FEET.y, 0);
    const top = Math.min(PROJ.project(PLATFORM.x, PLATFORM.y, 0).y, feet.y - PAWN_HEAD_TOP_PX);
    const bottom = PROJ.project(PLATFORM.x + PLATFORM.w, PLATFORM.y + PLATFORM.d, -PLATFORM_THICKNESS).y;
    const width = right - left + 2 * pad;
    const height = bottom - top + 2 * pad;
    return {
        viewBox: `${left - pad} ${top - pad} ${width} ${height}`,
        width,
        height,
        /** The pawn's feet, in scene px. */
        pawnX: feet.x - (left - pad),
        pawnY: feet.y - (top - pad),
    };
})();

/** The pawn at rest, feet on the floor's centre: the IsoPawn's figure (body + head in ink), drawn once. */
function LaunchPawnFigure() {
    const proj = useIsoProjector();
    const palette = useIsoPalette();
    const fig = pawnFigure(proj, PAWN_FEET, REST_POSE);
    return (
        <g className="launch-scene-still__pawn-figure">
            <path className="launch-scene-still__pawn-body" d={fig.bodyPath} fill={palette.ink} />
            <circle className="launch-scene-still__pawn-head" cx={fig.head.cx} cy={fig.head.cy} r={fig.head.r} fill={palette.ink} />
        </g>
    );
}

/** Clear space between the top of the scene box (just over the pawn's head) and the content above it. */
const STILL_CONTENT_GAP_PX = 8;

/**
 * The launch scene at rest — the platform with the pawn standing on it, no motion — for the
 * login screen (docs/LOGIN_REWORK.md Q12): feet FEET_AT_SCREEN_Y down the box, pawn centred
 * across. Until 2026-12-14 it continued the boot cover's pawn drop (the circle opened with the
 * pawn and platform exactly where the drop left them); the cover is now a plain sky
 * (SkyBootCover), so the scene simply appears with the login screen. `children` (the login form) fill the region above the scene: from the top of
 * the box down to the scene box's top edge, less STILL_CONTENT_GAP_PX.
 *
 * `platformCentreRef` gets a zero-size marker at the centre of the platform's floor (the pawn's
 * feet): the login screen closes its exit circle onto it (src/pages/LoginPage.tsx).
 *
 * A full-box layer (`position: absolute; inset: 0`), so its parent must be positioned and fill
 * the same box the cover fills (the phone frame / the window).
 * Reached through BootSceneStill.tsx → App.tsx → the boot-cover context
 * (`useBootScene`), because a page may not import this feature.
 */
export function LaunchSceneStill({
    look,
    className,
    children,
    platformCentreRef,
}: {
    look: LaunchLook;
    className?: string;
    children?: ReactNode;
    platformCentreRef?: Ref<HTMLDivElement>;
}) {
    const { world, wash } = look;
    const layerSx = { position: "absolute", inset: 0 } as const;
    const sceneStyle = { width: SCENE_BOX.width, height: SCENE_BOX.height, display: "block", overflow: "visible" } as const;
    return (
        <Box className={className ?? "launch-scene-still"} sx={{ position: "absolute", inset: 0 }}>
            <Box
                className="launch-scene-still__scene-box"
                sx={{
                    position: "absolute",
                    left: "50%",
                    top: `${FEET_AT_SCREEN_Y * 100}%`,
                    width: SCENE_BOX.width,
                    height: SCENE_BOX.height,
                    transform: `translate(${-SCENE_BOX.pawnX}px, ${-SCENE_BOX.pawnY}px)`,
                }}
            >
                <Box className="launch-scene-still__platform" sx={layerSx}>
                    <IsoScene proj={PROJ} viewBox={SCENE_BOX.viewBox} wash={wash} style={sceneStyle}>
                        <IsoPlatform rect={PLATFORM} thickness={PLATFORM_THICKNESS} tone={world.platform} />
                    </IsoScene>
                </Box>
                <Box className="launch-scene-still__pawn" sx={layerSx}>
                    <IsoScene proj={PROJ} viewBox={SCENE_BOX.viewBox} wash={wash} style={sceneStyle}>
                        <LaunchPawnFigure />
                    </IsoScene>
                </Box>
            </Box>
            {/* The floor's centre (the pawn's feet: the scene box is placed so they land here). */}
            <Box
                ref={platformCentreRef}
                className="launch-scene-still__platform-centre"
                aria-hidden
                sx={{ position: "absolute", left: "50%", top: `${FEET_AT_SCREEN_Y * 100}%`, width: 0, height: 0, pointerEvents: "none" }}
            />
            <Box
                className="launch-scene-still__content"
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    // Up from the bottom: the share below the feet, plus the feet-to-box-top height.
                    bottom: `calc(${(1 - FEET_AT_SCREEN_Y) * 100}% + ${SCENE_BOX.pawnY + STILL_CONTENT_GAP_PX}px)`,
                }}
            >
                {children}
            </Box>
        </Box>
    );
}
