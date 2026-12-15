import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import type { BootCoverRenderProps } from "../../hooks/useBootCover";
import { HOME_COVER_GROUND } from "./bootCoverGround";
import PawnLoader from "../PawnLoader";

/**
 * THE QUIET COVER — the boot cover on a launch that opens on the HOME stage
 * (docs/LAUNCH_SCREEN.md § "The quiet cover (a launch onto the home)").
 *
 * The pawn drop exists to hide td's wait for the weather and the deck counts (many API calls).
 * The home waits on none of them (it stands on the device's saved count, the clock and bundled
 * assets), so a launch onto it plays no animation (owner, 2026-12-14). What is left to hide is
 * only the moment before td's lazily loaded chunk has mounted: this paints a plain ground in
 * the home's opening space colour (HOME_COVER_GROUND) and leaves with a short fade as soon as
 * the gate is `ready` (auth settled, td mounted, no hold). It also draws space's STARS (`sky`,
 * App.tsx passes td's StarField, which `src/components/` may not import), so the whole sky is
 * up from the main chunk's first paint while td's chunk is still loading (owner, 2026-12-14:
 * "load the sky first"). The home's landing pan starts on empty space of the same colour under
 * the same star tiles, anchored at the same top-left, so the hand-off shows only the scene
 * arriving. Before even the main chunk runs, index.html paints the same colour (`data-boot-sky`,
 * bootCoverGround.ts → `clearBootSky`).
 *
 * Over the sky, the app's loader (PawnLoader; owner, 2026-12-14), so a slow load reads as
 * loading rather than an empty sky. It keeps the loader's usual 800 ms show delay, so a fast
 * launch never flashes it, but counted from the page's NAVIGATION START (`delayFromMs={0}`):
 * time spent downloading the main bundle counts. It goes the moment the cover starts to leave
 * (it portals to the phone frame, so it would not fade with the cover's opacity anyway), which
 * matches how PawnLoader leaves everywhere else: at once, no fade.
 *
 * Still a cover (phase `covering` → `opening` → `done`), so everything that waits for the boot
 * cover keeps waiting until it has gone: the footer, td's held events, RouteChunkFallback's
 * loader, the home's `landingGo`.
 *
 * Layer: shared UI (app shell). Chosen by the composition root (App.tsx → `bootCoverFor`).
 */

/** The fade out, ms: just enough to soften the stars and the title appearing. */
const QUIET_FADE_MS = 160;
/**
 * Open anyway after this long (LaunchScreen's MAX_WAIT_MS). Only reached if td holds the cover
 * after all, i.e. the boot-time guess that the launch opens on the home was wrong.
 */
const QUIET_MAX_WAIT_MS = 4000;

interface QuietBootCoverProps extends BootCoverRenderProps {
    /** Drawn over the ground: the home's stars (App.tsx → td's StarField). */
    sky?: ReactNode;
}

export default function QuietBootCover({ ready, onOpen, onDone, sky }: QuietBootCoverProps) {
    const [timedOut, setTimedOut] = useState(false);
    const [leaving, setLeaving] = useState(false);
    // Latest callbacks, so the exit effect keys only on whether to leave.
    const callbacks = useRef({ onOpen, onDone });
    callbacks.current = { onOpen, onDone };

    useEffect(() => {
        const timer = window.setTimeout(() => setTimedOut(true), QUIET_MAX_WAIT_MS);
        return () => window.clearTimeout(timer);
    }, []);

    const go = ready || timedOut;
    useEffect(() => {
        if (!go) return;
        callbacks.current.onOpen();
        setLeaving(true);
        const timer = window.setTimeout(() => callbacks.current.onDone(), QUIET_FADE_MS);
        return () => window.clearTimeout(timer);
    }, [go]);

    return (
        <Box
            className="quiet-boot-cover"
            sx={{
                position: "absolute",
                inset: 0,
                backgroundColor: HOME_COVER_GROUND,
                opacity: leaving ? 0 : 1,
                transition: `opacity ${QUIET_FADE_MS}ms ease-out`,
                // Swallows touches while up, like LaunchScreen.
                touchAction: "none",
            }}
        >
            {sky}
            {!leaving && <PawnLoader label="Loading" delayFromMs={0} />}
        </Box>
    );
}
