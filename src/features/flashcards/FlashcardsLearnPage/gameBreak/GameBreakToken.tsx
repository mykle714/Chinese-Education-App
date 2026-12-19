import React from "react";
import { Box } from "@mui/material";
import Icon from "../../../../components/Icon";
import type { GameDef } from "../../../../games/types";
import { COLORS, RAMP } from "../../../../theme/colors";
import { SHADOW } from "../../../../theme/shadows";
import { roundedEdgeFilletDown, roundedEdgeRimLightTop } from "../../../../theme/roundedEdge";
import { hueTones } from "./interimCardPlate";

/**
 * The glyph slab: cut like the tower's plates, only thicker. `title` is the title card's one
 * object; `result` is the same object, small, beside the results card's heading.
 */
const TOKEN = {
    title: { size: 104, wall: 9, radius: 26, glyph: 58 },
    result: { size: 44, wall: 4, radius: 12, glyph: 26 },
} as const;

/**
 * GameBreakToken — the game's glyph on a slab of its hue, so the break's title and results
 * cards read as a pair (docs/FLP_GAME_BREAKS.md § 5, § 5b).
 *
 * Layer: feature component (features/flashcards). Used by GameBreakCard, GameBreakResultCard.
 */
const GameBreakToken: React.FC<{ game: GameDef; variant: keyof typeof TOKEN }> = ({ game, variant }) => {
    const { size, wall, radius, glyph } = TOKEN[variant];
    const tones = hueTones(RAMP[game.hue].mid);
    return (
        <Box
            className={`game-break-token game-break-token--${variant}`}
            sx={{
                width: size,
                height: size,
                flexShrink: 0,
                // The wall hangs below the box.
                marginBottom: `${wall}px`,
                borderRadius: `${radius}px`,
                backgroundColor: tones.top,
                // The plate's wall + contact shadow, with the hairline rounded edge (theme/roundedEdge.ts).
                boxShadow: `${roundedEdgeRimLightTop(tones.top)}, ${roundedEdgeFilletDown(tones.top, tones.right)}, 0 ${wall}px 0 ${tones.right}, ${SHADOW.chip}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <Icon name={game.glyph} size={glyph} color={COLORS.onSurface} className="game-break-token__glyph" />
        </Box>
    );
};

export default GameBreakToken;
