import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../../theme";
import { SIZE, WEIGHT } from "../../../theme/scale";
import { halfKeycapSx } from "../../../theme/halfKeycap";

/** A writing-card key's height, px (its 2px lip paints below this). */
const CARD_KEY_HEIGHT = 26;

/** Keeps a press on the key from reaching the card (see WritingCardKey). */
function stopPropagation(e: React.SyntheticEvent) {
    e.stopPropagation();
}

/**
 * WritingCardKey — one key of the writing-flp card's tool row (WritingCardFace →
 * `FaceToolRow`): Clear, Undo and the level's assist key. A neutral HALF KEYCAP
 * (theme/halfKeycap.ts — the Reader's neutral pair: white face on a grey lip, which stands
 * out on the cream card face). Its 2px lip paints below the box. A disabled key fades its
 * label (`COLORS.textFaint`).
 *
 * `sizeTo` fixes a key whose text changes (the assist key: "Show" → "6s" … → "Show"):
 * every listed text is laid invisibly into the same grid cell as the live one, so the key
 * is always as wide as the widest and never changes size (owner, 2026-12-22). Digits are
 * tabular so a ticking count does not wobble either.
 *
 * Never lets a press reach the card: the card's click would submit / dismiss, and its
 * touch / mouse handlers would read a slipping press as a swipe attempt
 * (useWritingFlashcard → swipeHandlers).
 *
 * Layer: flp presentation (client). Referenced by: WritingCardFace.tsx.
 * Docs: docs/WRITING_PRACTICE_REWORK.md § 3 ("Tool row").
 */
export default function WritingCardKey({ className, children, onPress, disabled = false, ariaLabel, sizeTo, sx }: {
    className: string;
    children: ReactNode;
    onPress: () => void;
    disabled?: boolean;
    ariaLabel?: string;
    /** Every text the key can show; the key takes the widest one's width. */
    sizeTo?: string[];
    /** Layout extras from the row (e.g. the assist key's `ml: "auto"`). */
    sx?: Record<string, unknown>;
}) {
    return (
        <Box
            component="button"
            type="button"
            className={`writing-card-key ${className}`}
            aria-label={ariaLabel}
            disabled={disabled}
            onMouseDown={stopPropagation}
            onTouchStart={stopPropagation}
            onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                if (!disabled) onPress();
            }}
            sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                height: CARD_KEY_HEIGHT,
                px: 1,
                color: COLORS.onSurface,
                fontFamily: "inherit",
                fontSize: SIZE.caption,
                fontWeight: WEIGHT.semibold,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
                cursor: disabled ? "default" : "pointer",
                WebkitTapHighlightColor: "transparent",
                ...halfKeycapSx({ face: COLORS.white, lip: COLORS.grey, outline: COLORS.border }),
                "&:disabled": { color: COLORS.textFaint },
                ...sx,
            }}
        >
            {sizeTo ? (
                <Box component="span" className="writing-card-key__sized-label" sx={{ display: "grid", justifyItems: "center", "& > *": { gridArea: "1 / 1" } }}>
                    {sizeTo.map((text) => (
                        <Box component="span" key={text} className="writing-card-key__sizer" aria-hidden sx={{ visibility: "hidden" }}>
                            {text}
                        </Box>
                    ))}
                    <Box component="span" className="writing-card-key__label">{children}</Box>
                </Box>
            ) : children}
        </Box>
    );
}
