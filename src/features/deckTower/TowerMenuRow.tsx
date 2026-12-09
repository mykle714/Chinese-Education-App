import React, { useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import Icon from "../../components/Icon";
import { TILE_VARIANTS } from "../../components/bento";
import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { WEIGHT } from "../../theme/scale";
import { shadowInk } from "../../theme/shadows";
import { shadeHex } from "../../theme/shadeHex";
import { CARD_SURFACE_RADIUS } from "../../theme/surfaces";
import { keycapPressSx } from "../../theme/keycapPress";
import { prefersReducedMotion } from "./iso";
import { TOWER_TYPE_SX } from "./towerType";
import { NOTIFY_DOT_SX } from "./towerMenuShared";
import {
    FLIGHT_STAGGER_MS,
    SHOOT_OUT_EASE,
    SHOOT_OUT_FADE_TO,
    SHOOT_OUT_MS,
    TUCK_EASE,
    TUCK_FADE_FROM,
    TUCK_MS,
    TUCK_SCALE,
} from "../../theme/tuckFlight";

/**
 * TowerMenuRow — td's menu: one row of equal keycaps across the top of the screen, just
 * under the header, one per destination (Sort Cards, Word Map, Community). It replaced the
 * floating menu tray (a column of square keys in the top-right corner with a pull tab that
 * slid it off screen, 2026-11-27 → 12-07). Since 2026-12-08 the header's menu toggle
 * (TowerMenuToggle) puts the row away and brings it back (§ TUCKING).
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
 * KEYS — THIN PLATES FLOATING OVER THE SKY. Face = the item hue's `mid` tier (a pastel
 * `surface` washes out on the sky), the app's 1px `COLORS.border` outline (CLAUDE.md
 * § Buttons & cards) drawn as an inset ring so it never changes the box. Under the face, a
 * thin `WALL_PX` DIAGONAL wall down-right (the face's outline stepped 1px at a time along
 * the tower's (1, 1), towerKeycap.ts's technique) in the face shaded down by `WALL_SHADE`
 * (the darker wall of the tower's band plates, iso/palette.ts → `bandMaterial`). No hairline
 * rounded edge (theme/roundedEdge.ts): its rim light read as a second outline on the face
 * (owner, 2026-12-08 — an exception to designGuidelines.md § "The rounded edge"). Then, DETACHED, a hard unblurred ink shadow
 * of the key's footprint `CAST_GAP_PX` past the wall, with sky showing between plate and
 * shadow: the plate floats (owner, 2026-12-08 — before that day the key had no wall and a
 * 4px shadow right under it, read as "a keycap with no sides").
 *
 * PRESS. The keycap's snap press (theme/keycapPress.ts, snap + the delegate's minimum held
 * time): held, the whole plate — face AND wall, its thickness never squashes — travels
 * `PRESS_TRAVEL_PX` down the diagonal toward its shadow, which stays put on the sky. Not all
 * the way (owner, 2026-12-07/08): a sliver of shadow still shows past a held key's wall.
 *
 * AT NIGHT THE SHADOW DARKENS. Ink at the day alpha has no contrast on the near-navy night
 * sky, so its alpha rises from `CAST_ALPHA_DAY` to `CAST_ALPHA_NIGHT` with `nightShare`
 * (0 day → 1 night, blended through dusk and dawn — timeOfDay.ts → `TowerLight`). (A
 * coloured `RAMP[hue].mark` base was tried the same day and read as keycaps on the night
 * sky.)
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
 * rides the key's face, so it sinks with the press. While the row is tucked away the
 * header's toggle carries the dot for every hidden key (TowerMenuToggle § NOTIFICATIONS).
 *
 * TUCKING (owner, 2026-12-08). `shown` false puts the row away into the header's menu
 * toggle (`toggleRef`): each key SHRINKS and SHOOTS into the toggle's centre — a small
 * wind-up, then an accelerating flight, fading only at the end — and true shoots them back
 * out of it, overshooting into place. The key nearest the toggle leaves first and every
 * other follows `FLIGHT_STAGGER_MS` later, so they stream in one after another. The flight
 * rides a `tower-menu-row__fly` wrapper inside each untransformed `__slot`: the slot keeps
 * its place in the row (the row's box never collapses, so nothing below it moves), which
 * also makes the slot the flight's fixed reference when it is measured. Every flight is
 * measured when it STARTS (Web Animations API, not CSS transitions), so it always aims at
 * where the toggle is now, and a re-tap mid-flight turns a key around from where it is.
 * A tucked key takes no pointer and leaves the tab order. Under reduced motion the row
 * just appears and disappears.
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
    /**
     * Night's share of the light, 0 (day) → 1 (night): the cast shadow's ink darkens by
     * this much (header § AT NIGHT). DeckTowerPage → `light.nightShare`.
     */
    nightShare: number;
    /** Out (true) or tucked into the header's toggle (false) — header § TUCKING. */
    shown: boolean;
    /** The header's menu toggle: where a tucking key flies to, and shoots back out from. */
    toggleRef: React.RefObject<HTMLElement | null>;
}

/** Gap between a screen edge and the outer keys, px (the bento's page gutter, as on Friends). */
const ROW_GUTTER_PX = 16;
/** Gap between neighbouring keys, px — the Friends bento's gap, as the shape is its tiles'. */
const KEY_GAP_PX = 10;
/** The plate's thickness: its diagonal wall down-right of the face, px (owner, 2026-12-08: "a very small thickness"). */
const WALL_PX = 1;
/** The wall's colour: the face shaded down this much (HSL lightness, theme/shadeHex.ts → `shadeHex`) — `bandMaterial`'s darker wall. */
const WALL_SHADE = 0.15;
/** The sky between the plate's wall and its cast shadow, on both axes, px: how high it floats. */
const CAST_GAP_PX = 5;
/** The cast shadow's offset from an UP face, on both axes, px. */
const CAST_PX = WALL_PX + CAST_GAP_PX;
/** How far a held plate travels down the diagonal, px: toward its shadow, leaving a sliver. */
const PRESS_TRAVEL_PX = 3;
/** The cast shadow's ink alpha by day: the recess shadows' alpha (theme/shadows.ts → `shadowInk`). */
const CAST_ALPHA_DAY = 0.22;
/** …and at full night, so it still reads on the navy sky (header § AT NIGHT). */
const CAST_ALPHA_NIGHT = 0.55;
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
 * The key's shadow with the plate `sunk` px down the diagonal: the outline ring, then the
 * wall (one step per px — it travels with the face, so it never
 * shrinks), then the cast shadow, whose offset shrinks by `sunk` so it stays put on the sky.
 */
function plateShadow(wall: string, sunk: number, nightShare: number): string {
    const steps = Array.from({ length: WALL_PX }, (_, i) => `${i + 1}px ${i + 1}px 0 ${wall}`);
    const cast = CAST_PX - sunk;
    const castInk = shadowInk(CAST_ALPHA_DAY + (CAST_ALPHA_NIGHT - CAST_ALPHA_DAY) * nightShare);
    return [
        `inset 0 0 0 1px ${COLORS.border}`,
        ...steps,
        `${cast}px ${cast}px 0 ${castInk}`,
    ].join(", ");
}

/** A plate's `sx` (header § KEYS): face, wall, detached cast shadow and the keycap press. */
function menuKeySx(hue: RampHue, nightShare: number) {
    const face = RAMP[hue].mid;
    const wall = shadeHex(face, WALL_SHADE);
    return {
        border: "none",
        borderRadius: `${KEY_RADIUS_PX}px`,
        backgroundColor: face,
        color: COLORS.onSurface,
        ...keycapPressSx({
            restShadow: plateShadow(wall, 0, nightShare),
            pressedShadow: plateShadow(wall, PRESS_TRAVEL_PX, nightShare),
            // Down the diagonal, toward the shadow.
            pressedX: PRESS_TRAVEL_PX,
            pressedY: PRESS_TRAVEL_PX,
        }),
    } as const;
}

const TowerMenuRow: React.FC<TowerMenuRowProps> = ({ items, busy, interactive, nightShare, shown, toggleRef }) => {
    const reducedMotion = prefersReducedMotion();
    // Per key, by index: the slot that holds its place in the row, and the wrapper that flies.
    const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
    const flyRefs = useRef<(HTMLDivElement | null)[]>([]);
    // The first layout pass only settles the resting state (the React styles below); a
    // flight plays only on a CHANGE of `shown`.
    const settled = useRef(false);

    // THE FLIGHTS (header § TUCKING). A layout effect, so a flight's first frame is painted
    // in the same frame as the tap's re-render — never one frame of the new resting state.
    useLayoutEffect(() => {
        if (!settled.current) {
            settled.current = true;
            return;
        }
        const target = toggleRef.current?.getBoundingClientRect();
        const toX = target ? target.left + target.width / 2 : 0;
        const toY = target ? target.top + target.height / 2 : 0;

        const flights = flyRefs.current.slice(0, items.length).map((fly, index) => {
            const slot = slotRefs.current[index];
            if (!fly || !slot) return null;
            // Where the key is NOW, read before its running flight is cancelled: mid-flight
            // after a quick re-tap, or the previous tuck's held landing. No running flight
            // means it rests at its React style (in place, or tucked since the mount).
            const inFlight = fly.getAnimations().length > 0;
            const now = getComputedStyle(fly);
            const from = { transform: now.transform, opacity: now.opacity };
            fly.getAnimations().forEach((flight) => flight.cancel());
            // The slot is never transformed, so its centre is the key's home.
            const home = slot.getBoundingClientRect();
            const dx = toX - (home.left + home.width / 2);
            const dy = toY - (home.top + home.height / 2);
            return { fly, inFlight, from, distance: Math.hypot(dx, dy), tucked: `translate(${dx}px, ${dy}px) scale(${TUCK_SCALE})` };
        });
        if (reducedMotion || !target) return;

        // The key nearest the toggle flies first; the rest follow in order of distance.
        const order = flights
            .flatMap((flight) => (flight ? [flight] : []))
            .sort((a, b) => a.distance - b.distance);
        order.forEach(({ fly, inFlight, from, tucked }, rank) => {
            const delay = rank * FLIGHT_STAGGER_MS;
            if (shown) {
                // Out of the toggle. `backwards` holds each key in the toggle through its stagger
                // delay; once it lands the animation lets go and the React style (in place) holds.
                const start = inFlight ? from : { transform: tucked, opacity: "0" };
                fly.animate([{ transform: start.transform }, { transform: "none" }], {
                    duration: SHOOT_OUT_MS, delay, easing: SHOOT_OUT_EASE, fill: "backwards",
                });
                fly.animate([{ opacity: start.opacity }, { opacity: 1, offset: SHOOT_OUT_FADE_TO }, { opacity: 1 }], {
                    duration: SHOOT_OUT_MS, delay, fill: "backwards",
                });
            } else {
                // Into the toggle. `both` holds the landing afterwards (shrunk, at the toggle,
                // invisible) — the next flight out reads it as its start.
                const start = inFlight ? from : { transform: "none", opacity: "1" };
                fly.animate([{ transform: start.transform }, { transform: tucked }], {
                    duration: TUCK_MS, delay, easing: TUCK_EASE, fill: "both",
                });
                fly.animate([{ opacity: start.opacity }, { opacity: start.opacity, offset: TUCK_FADE_FROM }, { opacity: 0 }], {
                    duration: TUCK_MS, delay, fill: "both",
                });
            }
        });
        // Only a change of `shown` flies the keys; items/refs are read fresh at that moment.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shown]);

    if (items.length === 0) return null;

    return (
        <Box
            className="tower-menu-row"
            sx={{
                display: "flex",
                gap: `${KEY_GAP_PX}px`,
                // The bottom padding holds the keys' cast shadow, which paints outside their box
                // (it reaches CAST_PX right too, into the 16px gutter).
                padding: `${TOP_GAP_PX}px ${ROW_GUTTER_PX}px ${CAST_PX}px`,
                // The row passes drags through to the tower's scroller; only the keys catch taps.
                pointerEvents: "none",
            }}
            // Tucked, the keys are gone from the screen; keep them from screen readers too.
            aria-hidden={!shown}
        >
            {items.map((item, index) => {
                return (
                    // Slot → fly → hop → key: the slot holds the key's place and is the flight's
                    // fixed reference (header § TUCKING); the flight and the hop each ride their
                    // own wrapper, and the key's own transform is its press.
                    <Box
                        key={item.key}
                        ref={(el: HTMLDivElement | null) => { slotRefs.current[index] = el; }}
                        className="tower-menu-row__slot"
                        sx={{ flex: 1, minWidth: 0, aspectRatio: `${FRIENDS_TILE_ASPECT}` }}
                    >
                    <Box
                        ref={(el: HTMLDivElement | null) => { flyRefs.current[index] = el; }}
                        className="tower-menu-row__fly"
                        // Resting state; a flight overrides it while it plays.
                        style={{ opacity: shown ? 1 : 0 }}
                        sx={{ width: "100%", height: "100%" }}
                    >
                    <Box
                        className="tower-menu-row__hop"
                        sx={{
                            width: "100%",
                            height: "100%",
                            animation: item.hopping && !reducedMotion ? `${hop} ${HOP_PERIOD_MS}ms infinite` : "none",
                        }}
                    >
                        <Box
                            component="button"
                            type="button"
                            className={`tower-menu-row__key tower-menu-row__key--${item.key}`}
                            aria-label={item.label}
                            tabIndex={shown ? undefined : -1}
                            onClick={() => shown && !busy && item.onTap()}
                            sx={{
                                ...menuKeySx(item.hue, nightShare),
                                position: "relative",
                                pointerEvents: interactive && shown ? "auto" : "none",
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
                    </Box>
                    </Box>
                );
            })}
        </Box>
    );
};

export default TowerMenuRow;
