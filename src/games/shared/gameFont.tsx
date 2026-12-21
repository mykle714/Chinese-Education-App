import React, { useMemo } from "react";
import { Box } from "@mui/material";
import { ThemeProvider, createTheme, useTheme, type Theme } from "@mui/material/styles";
import { FONTS } from "../../theme/fonts";

/**
 * Every game's ONE typeface, Latin text included: 975 Maru SC, the app's rounded CJK face
 * (owner, 2026-12-21: "use maru 975 for all the games"; Memory Map first, the same day).
 * `FONTS.cjk` resolves to it through `--cjk-font` (src/hooks/useChineseFont.ts), and the face
 * carries its own Latin + tone-marked vowels, so glosses, pinyin, buttons and counters all
 * match the game's characters. The face ships REGULAR only, so bold text in a game is
 * browser-synthesized.
 *
 * NOT the game's: an flp break's header row (GameBreakChrome: Leave, title, audio chip,
 * flame) and its title/results cards belong to the break and keep the UI sans.
 *
 * Docs: docs/GAMES_FEATURE.md § "The game face".
 */
export const GAME_FONT = FONTS.cjk;

/** The MUI components the app theme gives an explicit `fontFamily` (ThemeContext → createAppTheme). */
const THEMED_FONT_COMPONENTS = ["MuiButton", "MuiChip", "MuiOutlinedInput", "MuiToggleButton"] as const;

/** The outer theme with every font it names swapped for `GAME_FONT`. */
function gameFontTheme(outer: Theme): Theme {
    // Each typography VARIANT carries its own resolved `fontFamily` (createTypography bakes
    // the base family into h1…overline), so swapping only `typography.fontFamily` would
    // leave every <Typography variant> in the UI sans.
    const typography: Record<string, unknown> = { fontFamily: GAME_FONT };
    for (const [key, value] of Object.entries(outer.typography)) {
        if (value && typeof value === "object" && "fontFamily" in value) typography[key] = { fontFamily: GAME_FONT };
    }
    const components = Object.fromEntries(
        THEMED_FONT_COMPONENTS.map((name) => [name, { styleOverrides: { root: { fontFamily: GAME_FONT } } }])
    );
    return createTheme(outer, { typography, components });
}

/**
 * Sets the game face on everything under it: a nested MUI theme (so every Typography,
 * Button, Chip and field takes it, and so does anything a game PORTALS out, e.g. a toast or
 * the countdown's dim: React context crosses portals, CSS inheritance does not), plus a
 * `display: contents` wrapper carrying `fontFamily` for raw text — `contents` so the wrapper
 * draws no box and the frame's flex layout reaches the game's own root unchanged. Shared components that letter
 * themselves read the theme's face rather than `FONTS.sans` (ForeignText's Latin,
 * ProvisionalCardsNotice), so they follow it too.
 *
 * Mounted ONCE per game, by the frame every game Stage renders inside (GameBreakFrame, and
 * the dormant route frames WordSearchPage / MatchSpeedPage), so no game opts in by hand.
 *
 * Layer: games engine (shared).
 */
export const GameFontProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const outer = useTheme();
    const theme = useMemo(() => gameFontTheme(outer), [outer]);
    return (
        <ThemeProvider theme={theme}>
            <Box className="game-font" sx={{ display: "contents", fontFamily: GAME_FONT }}>
                {children}
            </Box>
        </ThemeProvider>
    );
};
