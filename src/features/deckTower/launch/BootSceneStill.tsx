import { LaunchSceneStill } from "./LaunchSceneStill";
import { launchLook } from "./launchLook";
import type { BootSceneRenderProps } from "../../../hooks/useBootCover";

/**
 * BootSceneStill — the login screen's still scene (LaunchSceneStill in the launch look), as
 * the app shell's boot-cover context hands it out (`useBootScene`; docs/LOGIN_REWORK.md Q12,
 * docs/LAUNCH_SCREEN.md § "Leaving the login screen").
 *
 * Its own module so App.tsx can load it LAZILY: the scene pulls in the iso kit (through the
 * `../iso` barrel, towerWorlds, timeOfDay), which must stay out of the main chunk. Was
 * BootLaunchScreen.tsx, which also drew the boot cover's pawn drop (removed 2026-12-14; the
 * cover is SkyBootCover now).
 *
 * Layer: feature page view (src/features/deckTower/launch). Lazily imported by App.tsx.
 */

/** The scene's look, fixed for the session: main's day sky in clear weather. */
const SCENE_LOOK = launchLook();

/** The launch scene at rest, for the login screen (App.tsx → the boot-cover context's `renderScene`). */
export function BootSceneStill({ className, children, platformCentreRef }: BootSceneRenderProps) {
    return (
        <LaunchSceneStill look={SCENE_LOOK} className={className} platformCentreRef={platformCentreRef}>
            {children}
        </LaunchSceneStill>
    );
}
