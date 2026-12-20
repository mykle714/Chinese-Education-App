import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { WEIGHT } from "../../theme/scale";
import { inkRing } from "./launchStyles";

/**
 * A word as bare bold ink, in Memory Map's style. Never any pinyin: this is a
 * reading game.
 *
 * Deliberately NOT ForeignText (the app's container for foreign words), for Memory Map's reason:
 * the server collides a box of characters × font size, so each character must occupy exactly one
 * em. ForeignText lays characters out in its own column widths.
 * See docs/LAUNCH_GAME.md § 8 "Geometry".
 *
 * Used by: LaunchField.tsx, LaunchDraft.tsx.
 */
interface LaunchWordTextProps {
    text: string;
    /** Character size in stage units. */
    font: number;
    /** A coloured ring around the ink: the word's state. */
    ring?: string | null;
}

export default function LaunchWordText({ text, font, ring = null }: LaunchWordTextProps) {
    return (
        <Box className="launch-word-text" sx={{ color: COLORS.onSurface, textShadow: ring ? inkRing(ring) : "none", whiteSpace: "nowrap" }}>
            <Box className="launch-word-text__chars" sx={{ fontFamily: FONTS.cjk, fontSize: `${font}px`, fontWeight: WEIGHT.bold, lineHeight: 1 }}>
                {text}
            </Box>
        </Box>
    );
}
