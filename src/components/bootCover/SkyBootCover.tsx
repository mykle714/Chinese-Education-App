import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import type { BootCoverRenderProps } from "../../hooks/useBootCover";
import PawnLoader from "../PawnLoader";

/**
 * SkyBootCover — the boot cover on EVERY cold start (docs/LAUNCH_SCREEN.md § "The sky cover"):
 * a plain sky, its stars when it is night, and the app's loader over it. No animation, and no
 * API call on its own path.
 *
 * Two skies, chosen once at boot by the composition root (App.tsx → `BOOT_SKY`):
 *   - a launch onto the HOME stage: the home's opening space colour (HOME_COVER_GROUND) under
 *     full stars — the colour the home's landing pan opens on, so the hand-off shows only the
 *     scene arriving. index.html paints the same colour before any JS (`data-boot-sky`,
 *     bootCoverGround.ts → `clearBootSky`);
 *   - every other launch (onto the tower, `/login`, a deep link): the main world's sky at the
 *     device's time of day, under the last weather the device saw, with the ground stars td
 *     shows at that hour (features/deckTower/launch/bootSky.ts). Owner, 2026-12-14: it
 *     replaced the pawn-drop LaunchScreen ("rid of all pawn jumping and falling").
 * Either way `ground` and `sky` (td's StarField, which `src/components/` may not import) come
 * in as props, so this one component draws both (owner: "they should share code").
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
 * loader, the home's `landingGo`. As soon as the gate is `ready` (auth settled, the page
 * mounted, no hold — td holds it on a launch onto the tower until its weather and counts are
 * in): `onOpen`, a short fade, `onDone`.
 *
 * Layer: shared UI (app shell). Rendered by App.tsx → `renderBootCover`.
 */

/** The fade out, ms: just enough to soften the sky changing and the page appearing. */
const FADE_MS = 160;
/**
 * Open anyway after this long from mount, so a slow page (td waiting on the weather and the
 * deck counts) never leaves the learner staring at the sky; td then shows its usual loading
 * states.
 */
const MAX_WAIT_MS = 4000;

interface SkyBootCoverProps extends BootCoverRenderProps {
    /** The sky's colour (App.tsx → `BOOT_SKY`). */
    ground: string;
    /** Drawn over the ground: the stars, when there are any (App.tsx → td's StarField). */
    sky?: ReactNode;
}

export default function SkyBootCover({ ready, onOpen, onDone, ground, sky }: SkyBootCoverProps) {
    const [timedOut, setTimedOut] = useState(false);
    const [leaving, setLeaving] = useState(false);
    // Latest callbacks, so the exit effect keys only on whether to leave.
    const callbacks = useRef({ onOpen, onDone });
    callbacks.current = { onOpen, onDone };

    useEffect(() => {
        const timer = window.setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
        return () => window.clearTimeout(timer);
    }, []);

    const go = ready || timedOut;
    useEffect(() => {
        if (!go) return;
        callbacks.current.onOpen();
        setLeaving(true);
        const timer = window.setTimeout(() => callbacks.current.onDone(), FADE_MS);
        return () => window.clearTimeout(timer);
    }, [go]);

    return (
        <Box
            className="sky-boot-cover"
            sx={{
                position: "absolute",
                inset: 0,
                backgroundColor: ground,
                opacity: leaving ? 0 : 1,
                transition: `opacity ${FADE_MS}ms ease-out`,
                // Swallows touches while up.
                touchAction: "none",
            }}
        >
            {sky}
            {!leaving && <PawnLoader label="Loading" delayFromMs={0} />}
        </Box>
    );
}
