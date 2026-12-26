import React from "react";
import { Box, ButtonBase } from "@mui/material";
import { COLORS, RAMP } from "../../theme/colors";
import { SIZE, WEIGHT } from "../../theme/scale";
import { halfKeycapSx } from "../../theme/halfKeycap";
import { GAME_FONT, GAME_HUE, LENGTH_FILTERS } from "./constants";

/**
 * Each key's face, px (square). Two px under the finder's 32px pill so the key plus its
 * 2px lip (HALF_KEYCAP_LIP_PX) stands as tall as the finder; narrow so four fit in the
 * controls row beside the finder and Skip.
 */
const KEY_PX = 28;

/**
 * Extra ink on the digits, px of `-webkit-text-stroke` in the text's own colour (owner,
 * 2026-12-21: "heavier weight for the number buttons"). 975 Maru SC ships REGULAR only,
 * so `WEIGHT.bold` is already the browser's synthetic bold and no font-weight goes past
 * it; a same-colour stroke thickens every stroke instead. Kept thin: a wide stroke grows
 * spikes at sharp corners in Chromium (mitre joins — MemoryMapWord.tsx explains), but
 * Maru's rounded digits have few corners and none show at this width. Works in WebKit,
 * Chromium and Firefox.
 */
const DIGIT_STROKE_PX = 0.75;

/**
 * The word-length filter (docs/MEMORY_MAP_GAME.md § 3.8): four HALF KEYCAPS, 1–4, in the
 * prompt's controls row (MemoryMapPrompt, left of the word finder). Choosing one dims every
 * map word whose character count differs, the way the word finder does (§ 3.7); tapping
 * the lit key again clears it. Like the finder it narrows the eye, not the rules: dimmed
 * words stay tappable. The prompt's pinyin already gives the syllable count, so this hands
 * the player nothing they could not read off the bar.
 *
 * The keys are LATCHING half keycaps (theme/halfKeycap.ts): OFF is a white key raised on
 * its grey lip (the writing flp's tool-row pair, WritingCardKey.tsx → `WritingCardKey`);
 * ON is pressed flush and filled with the game hue's MID tier, the Reader's filled-key face
 * (readerStyles.ts → `readerKeySx` with a hue). One key at most is ON.
 *
 * State is owned by MemoryMapStage, which clears it on every new prompt.
 *
 * Layer: presentational (games/memory-map).
 */
const MemoryMapLengthFilter: React.FC<{
    value: number | null;
    onChange: (length: number | null) => void;
}> = ({ value, onChange }) => (
    <Box
        className="memory-map-length-filter"
        role="group"
        aria-label="Filter map words by length"
        sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "4px" }}
    >
        {LENGTH_FILTERS.map((length) => {
            const active = value === length;
            return (
                <ButtonBase
                    key={length}
                    className={`memory-map-length-filter__key${active ? " memory-map-length-filter__key--active" : ""}`}
                    onClick={() => onChange(active ? null : length)}
                    aria-pressed={active}
                    aria-label={`Show only ${length}-character words`}
                    sx={{
                        width: KEY_PX,
                        height: KEY_PX,
                        fontFamily: GAME_FONT,
                        fontSize: SIZE.caption,
                        fontWeight: WEIGHT.bold,
                        lineHeight: 1,
                        color: COLORS.onSurface,
                        WebkitTextStroke: `${DIGIT_STROKE_PX}px currentColor`,
                        // Opts out of the ~300ms double-tap-zoom delay so rapid taps register at once.
                        touchAction: "manipulation",
                        ...halfKeycapSx(
                            active
                                ? { face: RAMP[GAME_HUE].mid, lip: RAMP[GAME_HUE].mark, outline: COLORS.border, latched: true }
                                : { face: COLORS.white, lip: COLORS.grey, outline: COLORS.border },
                        ),
                    }}
                >
                    {length}
                </ButtonBase>
            );
        })}
    </Box>
);

export default MemoryMapLengthFilter;
