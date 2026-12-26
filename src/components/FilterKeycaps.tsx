import { memo } from "react";
import { Box } from "@mui/material";
import Icon from "./Icon";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/fonts";
import { WEIGHT } from "../theme/scale";
import { keycapPressSx } from "../theme/keycapPress";
import { THICK_OUTLINE_PX } from "../theme/thickOutline";
import { towerKeyShadow } from "../theme/towerKeycap";
import { GROUND_SHADOW_VAR } from "./miniCardStock";
import { SOFT_KEY_CAST_PX, SOFT_KEY_GAP_PX, softKeySx } from "./softKeycap";

/**
 * FilterKeycaps — a row of TWO-STATE KEYCAPS over a card grid: keys that, once pressed,
 * STAY DOWN (latched) until the host lifts them. Drawn in the Deck Tower's keycap style
 * (docs/DECK_TOWER.md § "The cards page" → "Controls"):
 *
 *   up             the tile on a 5px wall, its cast shadow down-right on the ground
 *   up, held       sunk flush, no wall — the key bottoms out
 *   down (latched) sat 3px down-right on a 2px wall
 *   down, held     sunk flush
 *
 * The wall is DIAGONAL, like the mini cards' card stock right under the keys: the face's
 * outline stepped 1px at a time along (1, 1) (theme/towerKeycap.ts → `towerKeyShadow`).
 * Every move (latch, press) runs along that diagonal, so the face always sinks along its
 * wall. The tile is the old Home page's library tile: 15px radius, `14px 14px 15px`
 * padding, NO outline (the tower style's edge is the wall and cast shadow — an exception
 * to CLAUDE.md "Buttons & cards"), the 19px glyph on its own line at 0.72 (1 latched),
 * the bold label with an optional figure right-adjusted on its baseline.
 *
 * Each key brings its own `face` and `wall` (the host picks them from the colour
 * framework); a key keeps that colour in both states, so only the latch's HEIGHT says
 * which key is down. The cast shadow reads the host's `--tower-cards-ground-shadow` var
 * (miniCardStock → GROUND_SHADOW_VAR_NAME), so a ground that changes never re-renders a key.
 *
 * Contract: this file only DRAWS the latch. What a press means — lift the down key back to
 * "all" (td's cards page), or keep exactly one key down — is the
 * host's `onToggle`. `aria-pressed` carries the state.
 *
 * Shared (src/components) since 2026-12-07; it was td's TowerFilterKeys, which is now an
 * adapter over it. Used by: features/deckTower/TowerFilterKeys (Learning / Mastered).
 * (Community's feeds used it briefly on 2026-12-07 and went back to sliding rows.)
 * Docs: docs/DECK_TOWER.md § "The cards page".
 */

/** The wall under an UP key, px. */
const WALL_UP_PX = 5;
/** The wall under a LATCHED key, px — it rests `WALL_UP_PX - WALL_DOWN_PX` lower. */
const WALL_DOWN_PX = 2;
/** How far the cast shadow reaches past an UP key's wall, right and down, px. */
const CAST_REACH_PX = 4;
/** The cast shadow's offset from an UP key's face, on both axes (wall + reach). Exported so hosts can pad for it. */
export const FILTER_KEYCAP_CAST_PX = WALL_UP_PX + CAST_REACH_PX;

/** The keycap's shadow with its face `sunk` px down-right of its UP position. */
const keyShadow = (face: string, wall: string, sunk: number, outlined: boolean) =>
    towerKeyShadow(face, wall, sunk, { wallPx: WALL_UP_PX, castReachPx: CAST_REACH_PX, outlined }, GROUND_SHADOW_VAR);

export interface FilterKeycapEntry {
    /** Stable id; also the key's class modifier (`${classPrefix}__key--${key}`). */
    key: string;
    label: string;
    /** Material Symbols glyph name. */
    glyph: string;
    /** The face fill (a colour-framework token). */
    face: string;
    /** The wall under the face (the face shaded one iso step). */
    wall: string;
    /**
     * The figure right of the label. Omit for a key with no figure; `{ value: undefined }`
     * draws an em dash (still loading, or a failed load — 0 is a real answer).
     */
    figure?: { value: number | undefined };
}

interface FilterKeycapsProps {
    entries: FilterKeycapEntry[];
    /** `key` of the latched entry, or null. */
    activeKey: string | null;
    /** A key was pressed. The host decides what that does to the latch (see the contract). */
    onToggle: (entry: FilterKeycapEntry) => void;
    /** The group's accessible name, e.g. "Filter cards". */
    ariaLabel: string;
    /** Class prefix for every element, e.g. `tower-filter-keys`. */
    classPrefix: string;
    /** Drawn as a soft mini card on its side (softKeycap.ts; the `/soft-shapes` test page). Default false. */
    soft?: boolean;
    /** Add a thick outline (the `/thick-outlines` test page). Default false. */
    outlined?: boolean;
}

const FilterKeycaps = memo(function FilterKeycaps({ entries, activeKey, onToggle, ariaLabel, classPrefix, soft = false, outlined = false }: FilterKeycapsProps) {
    return (
        <Box
            className={classPrefix}
            role="group"
            aria-label={ariaLabel}
            // The bottom padding is the keys' wall + cast shadow, which paint outside the box
            // (they reach FILTER_KEYCAP_CAST_PX right as well; the host's side padding holds
            // that). The gap leaves 3px of ground between one key's cast shadow and the next key.
            sx={{
                display: "flex",
                gap: `${soft ? SOFT_KEY_GAP_PX : FILTER_KEYCAP_CAST_PX + 3 + (outlined ? 2 * THICK_OUTLINE_PX : 0)}px`,
                pb: `${soft ? SOFT_KEY_CAST_PX : FILTER_KEYCAP_CAST_PX}px`,
            }}
        >
            {entries.map((entry) => {
                const latched = activeKey === entry.key;
                const { face, wall } = entry;
                const restSunk = latched ? WALL_UP_PX - WALL_DOWN_PX : 0;
                return (
                    <Box
                        key={entry.key}
                        component="button"
                        type="button"
                        className={`${classPrefix}__key ${classPrefix}__key--${entry.key}${latched ? ` ${classPrefix}__key--latched` : ""}`}
                        aria-pressed={latched}
                        onClick={() => onToggle(entry)}
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                            flexDirection: "column",
                            gap: "9px",
                            alignItems: "stretch",
                            textAlign: "left",
                            cursor: "pointer",
                            // The tile: radius, padding, fill (see the header). No outline; the
                            // padding carries the old 1px hairline so the content stays put.
                            borderRadius: "15px",
                            border: "none",
                            padding: "14px 14px 15px",
                            backgroundColor: face,
                            color: COLORS.onSurface,
                            fontFamily: FONTS.sans,
                            WebkitTapHighlightColor: "transparent",
                            ...keycapPressSx({
                                restShadow: keyShadow(face, wall, restSunk, outlined),
                                pressedShadow: keyShadow(face, wall, WALL_UP_PX, outlined),
                                // Latch and press both move along the wall's (1, 1) diagonal.
                                restX: restSunk,
                                restY: restSunk,
                                pressedX: WALL_UP_PX,
                                pressedY: WALL_UP_PX,
                            }),
                            // Only the fill eases (the mute); the press itself snaps.
                            transition: "background-color 160ms ease",
                            ...(soft ? softKeySx(face, wall, latched) : {}),
                        }}
                    >
                        <Icon
                            name={entry.glyph}
                            size={19}
                            className={`${classPrefix}__glyph`}
                            sx={{ flexShrink: 0, opacity: latched ? 1 : 0.72 }}
                        />
                        <Box
                            className={`${classPrefix}__line`}
                            sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "4px", minWidth: 0 }}
                        >
                            <Box
                                component="b"
                                className={`${classPrefix}__label`}
                                sx={{
                                    fontSize: 14.5,
                                    fontWeight: WEIGHT.bold,
                                    letterSpacing: "-0.022em",
                                    minWidth: 0,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {entry.label}
                            </Box>
                            {entry.figure && (
                                <Box
                                    component="span"
                                    className={`${classPrefix}__figure`}
                                    sx={{
                                        flexShrink: 0,
                                        fontSize: 22,
                                        fontWeight: 800,
                                        letterSpacing: "-0.035em",
                                        lineHeight: 1,
                                        // Tabular so 99 → 100 does not re-space the line.
                                        fontVariantNumeric: "tabular-nums",
                                    }}
                                >
                                    {/* An em dash while loading — 0 is a real answer. Plain digits, no thousands
                                        separator: the key is narrow and "1204" reads as a count. */}
                                    {entry.figure.value === undefined ? "—" : String(entry.figure.value)}
                                </Box>
                            )}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
});

export default FilterKeycaps;
