import React, { useState } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { COLORS } from "../../../theme/colors";
import { FONTS } from "../../../theme/fonts";
import { SIZE, WEIGHT } from "../../../theme/scale";
import { prefersReducedMotion } from "../iso";
import { FLOAT_MS, floatPhaseDelay } from "../skyCueFloat";

/**
 * HomeEnterHint — "Swipe down to enter" painted on the home screen's sky over one down chevron
 * (docs/HOME_SCREEN.md § "The enter hint").
 *
 * WHERE. In the BOTTOM-RIGHT corner: the rest of the footer row, right of the Dictionary key
 * (HomeButtons), centred in it (owner, 2026-12-07 — back where it first stood, 2026-11-09;
 * it spent 2026-11-10 → 12-07 mid-screen on td's Tap to Start line). In the row it is fixed:
 * it does not scroll with the Mastered tower (HomeStage § SCROLLING), so a tall tower never
 * stands in front of it.
 *
 * LOOK. A cue in td's sky-cue family (CardsCue's label): `FONTS.cjk`, bold, WHITE
 * under the hour's wash (`paint`) like the title (owner, 2026-12-08). It stands on the globe,
 * whose green land is light, so words and chevron throw a hard cast shadow down the (1, 1)
 * diagonal (`HINT_CAST_PX`, the title's own) in translucent ink (`HINT_CAST_SHADOW`), which
 * darkens land and sea alike — the home key's translucent approach, stronger. The chevron is turned down
 * (`ExpandMore`), and it has the shared sky-cue float (skyCueFloat) — drifting DOWN, the way the swipe goes. One size
 * up from the world labels (`SIZE.title`, 22 px, chevron scaled with it to 44 px) so it reads
 * as the screen's call to action (owner, 2026-11-11; kept when it moved back to the corner).
 * Words + chevron run a little taller than the row's 60 px key; they overflow it evenly,
 * centred on the key's middle line.
 *
 * It is a <button>, so a tap (or the keyboard) also enters; the swipe (HomeStage →
 * `useEnterSwipe`) is what it advertises.
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by HomeButtons.
 * Depends on: theme/fonts, theme/scale, skyCueFloat.ts. Docs: docs/HOME_SCREEN.md § "The enter hint".
 */

/** The chevron, px — the removed WorldIndicator's 32 px chevron scaled with the words (16 → 22). */
const CHEVRON_PX = 44;
/** The words' and chevron's cast shadow down the (1, 1) diagonal, px (HomeTitle's `TITLE_CAST_PX`). */
const HINT_CAST_PX = 2;
/**
 * The cast shadow's colour: `--modalScrim` (ink at 45%). ⚠️ A scrim token borrowed for a shadow
 * (the framework has no shadow token): the key's 16% `--line2` was too faint under white words
 * on the light green land.
 */
const HINT_CAST_SHADOW = COLORS.modalScrim;
/** How far (px) the cue drifts down at the top of its float — the sky cues' 4 px (once WorldIndicator's `FLOAT_PX`). */
const FLOAT_PX = 4;

const floatDown = keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(${FLOAT_PX}px); }
`;

interface HomeEnterHintProps {
    /** White under the hour's wash (HomeStage → `skyWhite`). */
    paint: string;
    /** Dead (the Enter shift has started). */
    disabled: boolean;
    /** Starts the Enter shift (the tap; the swipe is HomeStage's). */
    onTap: () => void;
}

const HomeEnterHint: React.FC<HomeEnterHintProps> = ({ paint, disabled, onTap }) => {
    // Read once per mount: the delay only aligns the cycle's start with td's other sky cues.
    const [phaseDelay] = useState(floatPhaseDelay);
    return (
        <Box
            component="button"
            type="button"
            className="home-enter-hint"
            disabled={disabled}
            onClick={onTap}
            sx={{
                // The rest of the footer row, right of the Dictionary key; the words centred in it.
                flex: 1,
                minWidth: 0,
                height: 60,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
                border: "none",
                background: "none",
                cursor: "pointer",
                color: paint,
                whiteSpace: "nowrap",
                WebkitTapHighlightColor: "transparent",
                "&:disabled": { cursor: "default" },
            }}
        >
            {/* Words + chevron float as one unit; the button around them stays still. */}
            <Box
                component="span"
                className="home-enter-hint__float"
                sx={{
                    display: "flex",
                    // The words, and the chevron centred under them (it points the swipe's way).
                    flexDirection: "column",
                    alignItems: "center",
                    animation: prefersReducedMotion() ? undefined : `${floatDown} ${FLOAT_MS}ms ease-in-out ${phaseDelay} infinite`,
                    // One hard shadow for words and chevron alike (a zero-blur drop shadow).
                    filter: `drop-shadow(${HINT_CAST_PX}px ${HINT_CAST_PX}px 0 ${HINT_CAST_SHADOW})`,
                }}
            >
                <Box
                    component="span"
                    className="home-enter-hint__words"
                    sx={{ fontFamily: FONTS.cjk, fontSize: SIZE.title, fontWeight: WEIGHT.bold, lineHeight: 1, textAlign: "center" }}
                >
                    Swipe down to enter
                </Box>
                <ExpandMoreIcon className="home-enter-hint__chevron" sx={{ fontSize: CHEVRON_PX, display: "block", mt: "-2px" }} />
            </Box>
        </Box>
    );
};

export default HomeEnterHint;
