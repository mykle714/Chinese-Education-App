import React from "react";
import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import Icon from "../../components/Icon";
import { TILE_VARIANTS } from "../../components/bento";
import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { WEIGHT } from "../../theme/scale";
import { shadowInk } from "../../theme/shadows";
import { CARD_SURFACE_RADIUS } from "../../theme/surfaces";
import { keycapPressSx } from "../../theme/keycapPress";
import { prefersReducedMotion } from "./iso";
import { TOWER_TYPE_SX } from "./towerType";
import { ROUND_CORNERS } from "../../theme/corners";

/**
 * TowerMenuRow — td's menu: one row of equal keycaps across the top of the screen, just
 * under the header, one per destination (Sort Cards, Word Map, Arena). It replaced the
 * floating menu tray (a column of square keys in the top-right corner with a pull tab that
 * slid it off screen, 2026-11-27 → 12-07). The row is always shown — no collapse.
 * (docs/DECK_TOWER.md § "The menu row".)
 *
 * Layer: page-private component (feature module `src/features/deckTower`). Pure UI: the
 * page hands it the items (label, icon, hue, tap); it owns no state.
 *
 * SHAPE. The keys share the row equally (`flex: 1`), `ROW_GUTTER_PX` in from each screen
 * edge, and each keeps the ASPECT RATIO of the Friends tab's 3-up action tiles
 * (FriendActionTiles → the `compact` BentoTile: 74px tall, a third of a 390px phone's
 * bento row wide), so the two 3-up rows in the app read as the same shape. Glyph over
 * label, like the footer's tabs and the home screen's Dictionary key.
 *
 * KEYS — A FLAT KEYCAP ON ITS BASE SHADOW. A 2D key: face = the item hue's `mid` tier (a
 * pastel `surface` washes out on the sky), the app's 1px `COLORS.border` outline
 * (CLAUDE.md § Buttons & cards) drawn as an inset ring so it never changes the box. Under
 * it lies a HARD, unblurred ink shadow — the key's footprint, offset `BASE_PX` down AND
 * right along the tower's (1, 1) diagonal, where the 2-side keycap's wall stands
 * (towerKeycap.ts). So it reads as that keycap with NO SIDES: the base is a shadow on the
 * sky, not a wall in the key's colour. The press is the keycap's (theme/keycapPress.ts,
 * snap + the delegate's minimum held time): held, the key sinks `PRESS_SINK_PX` down the
 * same diagonal — only PART of the way (owner, 2026-12-07), so a sliver of base still
 * shows under a held key. No hairline rounded edge: the key has no side for it to round (an exception to
 * designGuidelines.md § "The rounded edge", owner's call 2026-12-07). The same day it was
 * briefly td's diagonal 2-side keycap, then a flat key on `SHADOW.float`.
 *
 * IN FLOW, NOT ABSOLUTE. The row is laid out inside td's lifted header layer
 * (`wrapHeader`), after the header and any tester rows, so it rides with the layer: the
 * pager (towerPager.ts) moves the whole layer with the tower page, so the row leaves with the
 * header as the cards page rises. The row's own box takes no pointer events (only the keys do), and neither does the
 * header layer's (DeckTowerPage → `headerInteractive`), so a drag that starts in a gap
 * between keys still scrolls the tower underneath.
 *
 * HOP. An item with `hopping` set makes one ball-like jump + two rebounds every
 * `HOP_PERIOD_MS`. Sort Cards hops while the core Learning count is low (DeckTowerPage →
 * `learningLow`). None under reduced motion.
 *
 * NOTIFICATIONS. Any item can raise `notify`: its key wears a plain red dot
 * (`COLORS.notificationRed`, the app's badge red, ringed in white so it separates from the
 * face) on its top-right corner. No count — the dot only says "something is here". The dot
 * rides the key's face, so it sinks with the press.
 *
 * Depended on by: DeckTowerPage.tsx. Docs: docs/DECK_TOWER.md § "The menu row".
 */

export interface TowerMenuItem {
    /** Stable key; also the class suffix (`tower-menu-row__key--<key>`). */
    key: string;
    /** The short label printed under the glyph. */
    label: string;
    /** Material Symbols name. */
    icon: string;
    /** The destination's ramp hue (its identity elsewhere: the Menu rows, acp's bins). */
    hue: RampHue;
    onTap: () => void;
    /** Jump periodically to call for attention (see header § HOP). */
    hopping?: boolean;
    /** Something waits behind this item (see header § NOTIFICATIONS). A flag, not a count. */
    notify?: boolean;
}

interface TowerMenuRowProps {
    items: readonly TowerMenuItem[];
    /** Taps are ignored (a swap, pan, resize or study is running). */
    busy: boolean;
    /**
     * False while the header layer is fading or hidden (a study's dive, the card view): no
     * key catches a pointer then. The keys' own `pointer-events: auto` would otherwise
     * override the layer's pass-through.
     */
    interactive: boolean;
}

/** Gap between a screen edge and the outer keys, px (the bento's page gutter, as on Friends). */
const ROW_GUTTER_PX = 16;
/** Gap between neighbouring keys, px — the Friends bento's gap, as the shape is its tiles'. */
const KEY_GAP_PX = 10;
/**
 * The base shadow's offset on BOTH axes, px — down and right along the tower's (1, 1)
 * diagonal, like the 2-side keycap's wall. 4 = the Dictionary keycap's lip
 * (DictionaryPageParts → `KEYCAP_LIP`). A held key sinks this far on each axis.
 */
const BASE_PX = 4;
/** How far a held key sinks down the diagonal, px: half its base, not bottomed out. */
const PRESS_SINK_PX = 2;
/** The base shadow's ink: the shadow hue at the recess shadows' alpha (theme/shadows.ts). */
const BASE_SHADOW = shadowInk(0.22);
/** Gap between the header (or the tester rows) and the keys, px. */
const TOP_GAP_PX = 6;
/** A key's corner radius, px — the app's card radius. */
const KEY_RADIUS_PX = CARD_SURFACE_RADIUS;
/** The glyph's size, px. */
const ICON_PX = 22;

/**
 * The Friends action tiles' width ÷ height (the `compact` BentoTile, 3-up in the bento's
 * 16px gutters with 10px gaps) on the 390px reference phone: ≈ 113 / 74 ≈ 1.52. A fixed
 * ratio rather than a fixed height, so the key scales with the phone the way the tile's
 * width does.
 */
const REFERENCE_PHONE_PX = 390;
const FRIENDS_TILE_ASPECT = (REFERENCE_PHONE_PX - 2 * 16 - 2 * 10) / 3 / TILE_VARIANTS.compact.minHeight;

/** The notification dot's diameter and white ring, px (header § NOTIFICATIONS). */
const NOTIFY_DOT_PX = 12;
const NOTIFY_RING_PX = 2;
/** How far a key's dot overhangs its top-right corner, px. */
const NOTIFY_KEY_OVERHANG_PX = 4;

/** One jump + rebounds every this often (the first half; the second half is rest). */
const HOP_PERIOD_MS = 2000;
/** The jump's height, px. */
const HOP_PX = 14;
const RISE = "cubic-bezier(0.5, 1, 0.89, 1)";
const FALL = "cubic-bezier(0.11, 0, 0.5, 0)";
/**
 * Heights fall 1 → 0.28 → 0.08 and each flight takes time ∝ √height, so it reads as a ball
 * losing energy; rising legs ease out, falling legs ease in (the free-fall arc).
 */
const hop = keyframes`
    0%    { transform: translateY(0); animation-timing-function: ${RISE}; }
    14%   { transform: translateY(-${HOP_PX}px); animation-timing-function: ${FALL}; }
    28%   { transform: translateY(0); animation-timing-function: ${RISE}; }
    35.5% { transform: translateY(-${HOP_PX * 0.28}px); animation-timing-function: ${FALL}; }
    43%   { transform: translateY(0); animation-timing-function: ${RISE}; }
    46.5% { transform: translateY(-${HOP_PX * 0.08}px); animation-timing-function: ${FALL}; }
    50%, 100% { transform: translateY(0); }
`;

/**
 * The notification dot's `sx` (header § NOTIFICATIONS): the badge red, ringed in white,
 * overhanging the key's top-right corner. Not tappable — it belongs to its key.
 */
const NOTIFY_DOT_SX = {
    position: "absolute",
    top: -NOTIFY_KEY_OVERHANG_PX,
    right: -NOTIFY_KEY_OVERHANG_PX,
    width: NOTIFY_DOT_PX,
    height: NOTIFY_DOT_PX,
    boxSizing: "border-box",
    borderRadius: "50%", ...ROUND_CORNERS,
    backgroundColor: COLORS.notificationRed,
    border: `${NOTIFY_RING_PX}px solid ${COLORS.white}`,
    pointerEvents: "none",
} as const;

/**
 * The key's shadow with its face `sunk` px down the diagonal: the outline ring, then the
 * base — offset by what is left of `BASE_PX`, so the base itself never moves on the sky.
 */
function baseShadow(ring: string, sunk: number): string {
    const offset = BASE_PX - sunk;
    return offset > 0 ? `${ring}, ${offset}px ${offset}px 0 ${BASE_SHADOW}` : ring;
}

/** A flat key's `sx` (header § KEYS): face, inset outline ring, hard base shadow and the keycap press. */
function menuKeySx(face: string) {
    const ring = `inset 0 0 0 1px ${COLORS.border}`;
    return {
        border: "none",
        borderRadius: `${KEY_RADIUS_PX}px`,
        backgroundColor: face,
        color: COLORS.onSurface,
        ...keycapPressSx({
            restShadow: baseShadow(ring, 0),
            // Part-way down: the base shrinks by the sink, so it stays put on the sky.
            pressedShadow: baseShadow(ring, PRESS_SINK_PX),
            // Down the base's diagonal, as the 2-side keycap presses down its wall.
            pressedX: PRESS_SINK_PX,
            pressedY: PRESS_SINK_PX,
        }),
    } as const;
}

const TowerMenuRow: React.FC<TowerMenuRowProps> = ({ items, busy, interactive }) => {
    if (items.length === 0) return null;
    const reducedMotion = prefersReducedMotion();

    return (
        <Box
            className="tower-menu-row"
            sx={{
                display: "flex",
                gap: `${KEY_GAP_PX}px`,
                // The bottom padding holds the keys' base shadow, which paints outside their box
                // (it reaches BASE_PX right too; the 16px gutter holds that).
                padding: `${TOP_GAP_PX}px ${ROW_GUTTER_PX}px ${BASE_PX}px`,
                // The row passes drags through to the tower's scroller; only the keys catch taps.
                pointerEvents: "none",
            }}
        >
            {items.map((item) => {
                return (
                    // The hop rides a wrapper: the key's own transform is its press.
                    <Box
                        key={item.key}
                        className="tower-menu-row__hop"
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            aspectRatio: `${FRIENDS_TILE_ASPECT}`,
                            animation: item.hopping && !reducedMotion ? `${hop} ${HOP_PERIOD_MS}ms infinite` : "none",
                        }}
                    >
                        <Box
                            component="button"
                            type="button"
                            className={`tower-menu-row__key tower-menu-row__key--${item.key}`}
                            aria-label={item.label}
                            onClick={() => !busy && item.onTap()}
                            sx={{
                                ...menuKeySx(RAMP[item.hue].mid),
                                position: "relative",
                                pointerEvents: interactive ? "auto" : "none",
                                width: "100%",
                                height: "100%",
                                display: "flex",
                                // Glyph over label, like the footer's tabs and the home screen's key.
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "4px",
                                padding: "0 6px",
                                cursor: "pointer",
                                WebkitTapHighlightColor: "transparent",
                            }}
                        >
                            <Icon name={item.icon} size={ICON_PX} fill={1} weight={500} color={COLORS.onSurface} sx={{ flexShrink: 0 }} />
                            <Box
                                component="span"
                                className="tower-menu-row__label"
                                sx={{
                                    ...TOWER_TYPE_SX,
                                    fontSize: 14,
                                    fontWeight: WEIGHT.bold,
                                    lineHeight: 1.1,
                                    whiteSpace: "nowrap",
                                    // A very narrow phone trims the label rather than overflowing the key.
                                    maxWidth: "100%",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                }}
                            >
                                {item.label}
                            </Box>
                            {item.notify && <Box component="span" className="tower-menu-row__notify-dot" sx={NOTIFY_DOT_SX} />}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
};

export default TowerMenuRow;
