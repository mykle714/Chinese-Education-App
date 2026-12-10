import { useRef, type ReactNode } from "react";
import { Box, ButtonBase } from "@mui/material";
import Icon from "../../components/Icon";
import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { floatingPlateSquishParts, playFloatingPlateSquish } from "../../theme/floatingPlate";
import { CARD_SURFACE_RADIUS } from "../../theme/surfaces";
import { TOWER_TYPE_SX } from "../deckTower/towerType";
import { SMALL_KEY_PX, SMALL_PLATE_CAST_GAP_PX } from "./communityStyles";

/** Per size: the key's height, glyph, label size and padding, and how high the plate floats. */
const KEY_SIZES = {
    // Under a feed tile: the vote key and the Add key, stacked in the card's column.
    small: { height: SMALL_KEY_PX, icon: 14, font: 12, px: "10px", gap: "4px", castGapPx: SMALL_PLATE_CAST_GAP_PX },
    // The same key with 8px sides, for a large tile where vote and Add sit side by side
    // (communityStyles → `keysSideBySide`): the 4px saved keeps the pair inside 146px.
    smallSnug: { height: SMALL_KEY_PX, icon: 14, font: 12, px: "8px", gap: "4px", castGapPx: SMALL_PLATE_CAST_GAP_PX },
    // The zoom's toolbar keys: td's own float (floatingPlate.ts default).
    large: { height: 36, icon: 18, font: 14, px: "14px", gap: "6px", castGapPx: undefined },
} as const;

/** How faint an unavailable key is ("…and use" with no card for the word). */
const UNAVAILABLE_OPACITY = 0.45;

/**
 * CommunityPlateKey — every key on the Community page (docs/COMMUNITY_PAGE.md § Look): td's
 * menu-row FLOATING PLATE (theme/floatingPlate.ts — thin face, 1px diagonal wall, a detached
 * cast shadow) laid out as an inline key: glyph then label, in the tower's type
 * (TOWER_TYPE_SX), as the menu row's labels are.
 *
 * Every Community key is a two-state toggle, so the plate carries the state (owner 2026-12-10):
 *   OFF  cream card stock (COLORS.cardFace — the cards' own stock), floating at rest.
 *   ON   the key's hue (`RAMP[hue].mid`, as td's plates are). Never latched: only the face
 *        says "on" (for a day an on key rested sunk).
 * Both faces are light in every phase, so the ink is always COLORS.onSurface.
 *
 * THE TAP IS A SQUISH, not a press (owner 2026-12-10: "a single squish towards the middle and
 * release", no change of depth): nothing happens while the finger is down; the tap squeezes
 * the whole key — face and cast shadow together, so it never moves toward its shadow —
 * narrower and taller at once, and springs it back (floatingPlate.ts → `playFloatingPlateSquish`, 300 ms). The key is drawn in two parts (the
 * FACE span: fill, ring, wall, content; its CAST SHADOW span behind it) and does NOT spread
 * keycapPressSx: no press-delegate marker, no `:active` look. (Before: a snap press under the
 * delegate, which Chrome's late `:active` once pressed a second time; then, briefly, a "boing"
 * that dipped toward the shadow — still a press — and a multi-swing jelly jiggle.)
 *
 * `locked` ignores taps (no squish) but keeps the face at full strength: a tap in flight (a
 * fade on every vote would flicker), or a key held on for good ("In Designs" — removal lives
 * in the card editor's use tray). `unavailable` is a real "can't": faded and inert.
 *
 * A locked key is NOT `disabled`: it stays an enabled button marked `aria-disabled` and
 * swallows its own clicks. Disabling it mid-tap let a tap during the request fall through to
 * the tile under the key (MUI's disabled ButtonBase is `pointer-events: none`) and left the
 * browser's `:active` stuck on it (2026-12-10).
 *
 * Users: VoteButton, DesignLibraryCycleKey (small, under each tile), DesignLibraryKeys
 * (large, in the zoom). Layer: feature component (src/features/community).
 */
export default function CommunityPlateKey({
    className,
    hue,
    on,
    icon,
    iconFill = 0,
    size,
    nightShare,
    locked = false,
    unavailable = false,
    ariaLabel,
    ariaPressed,
    onClick,
    children,
}: {
    className: string;
    /** The ON face's hue. */
    hue: RampHue;
    /** ON: the hue face. OFF: cream. Both float at rest. */
    on: boolean;
    /** Material Symbols name. */
    icon: string;
    /** 1 = the filled glyph (the vote key's thumb once voted). */
    iconFill?: 0 | 1;
    size: keyof typeof KEY_SIZES;
    /** Night's share (0 → 1): darkens the cast shadow on the night sky. 0 on paper. */
    nightShare: number;
    /** Ignore taps, keep the face (a tap in flight, or on for good). */
    locked?: boolean;
    /** The key cannot act now: faded and inert. */
    unavailable?: boolean;
    ariaLabel?: string;
    ariaPressed?: boolean;
    onClick: (e: React.MouseEvent) => void;
    children: ReactNode;
}) {
    const dims = KEY_SIZES[size];
    // Two parts (floatingPlate.ts → THE SQUISH): the face, and its cast shadow behind it.
    const { faceSx, castSx } = floatingPlateSquishParts({
        face: on ? RAMP[hue].mid : COLORS.cardFace,
        nightShare,
        castGapPx: dims.castGapPx,
    });
    // The button: it holds face AND shadow, so the squish moves them together (no depth change).
    const plateRef = useRef<HTMLButtonElement>(null);
    const radius = `${CARD_SURFACE_RADIUS}px`;
    return (
        <ButtonBase
            ref={plateRef}
            className={`community-plate-key community-plate-key--${size.replace("smallSnug", "small-snug")}${on ? " community-plate-key--on" : ""} ${className}`}
            onClick={(e: React.MouseEvent) => {
                if (locked) {
                    e.stopPropagation(); // a locked key still owns its tap: never open the zoom under it
                    return;
                }
                // The tap's whole motion (no press): squish in toward the centre, release.
                playFloatingPlateSquish(plateRef.current);
                onClick(e);
            }}
            // Only a key that cannot act at all is `disabled` (faded below). A locked one stays
            // enabled and says so through aria-disabled — see the header for why.
            disabled={unavailable}
            aria-disabled={locked || unavailable || undefined}
            aria-label={ariaLabel}
            aria-pressed={ariaPressed}
            disableRipple
            sx={{
                // The button itself paints nothing: it holds the cast shadow and the face,
                // stacked in its own context (`isolation`) so the shadow's
                // z-index -1 stays behind the face and never drops under the sky.
                position: "relative",
                isolation: "isolate",
                display: "inline-flex",
                flexShrink: 0,
                borderRadius: radius,
                ...(locked ? { cursor: "default" } : null),
                WebkitTapHighlightColor: "transparent",
                // Only an unavailable key is disabled: fade it. A locked key keeps its face.
                "&.Mui-disabled": { opacity: UNAVAILABLE_OPACITY },
            }}
        >
            <Box
                className="community-plate-key__cast-shadow"
                component="span"
                aria-hidden
                sx={{ ...castSx, position: "absolute", inset: 0, borderRadius: radius, zIndex: -1, pointerEvents: "none" }}
            />
            <Box
                className="community-plate-key__face"
                component="span"
                sx={{
                    ...faceSx,
                    borderRadius: radius,
                    height: dims.height,
                    px: dims.px,
                    gap: dims.gap,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: COLORS.onSurface,
                    ...TOWER_TYPE_SX,
                    fontSize: dims.font,
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                }}
            >
                <Icon name={icon} size={dims.icon} fill={iconFill} weight={500} color={COLORS.onSurface} sx={{ flexShrink: 0 }} />
                {children}
            </Box>
        </ButtonBase>
    );
}
