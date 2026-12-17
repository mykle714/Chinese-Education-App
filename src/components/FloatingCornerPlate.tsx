import React from "react";
import { Box } from "@mui/material";
import Icon from "./Icon";
import { COLORS } from "../theme/colors";
import { CARD_SURFACE_RADIUS } from "../theme/surfaces";
import { SAFE_BOTTOM } from "../theme/safeArea";
import { floatingPlateSx, plateCastPx, type FloatingPlateWalls } from "../theme/floatingPlate";
import { useScrollSafeTap } from "../hooks/useScrollSafeTap";

/**
 * FloatingCornerPlate — a page's one floating action: an OPAQUE floating-plate button
 * (theme/floatingPlate.ts — the skin of td's menu row and the home screen's Dictionary key)
 * stuck to the bottom-right corner of a page. First built for td's cards page "back to the
 * tower" button (features/deckTower/TowerCardsPage.tsx, owner 2026-12-13); also the flp's
 * back button (features/flashcards/FlashcardsLearnPage, `placement="absolute"` +
 * `walls="down"`, owner 2026-12-13) and td's card view's (the same form, owner 2026-12-17).
 *
 * ── Placement: two distances, nothing else ──────────────────────────────────
 *   right   the FACE's inset from the screen's right edge (`right`, default
 *           `FLOATING_CORNER_PLATE_EDGE_PX`). A page may pass a CSS length to line the plate
 *           up with its own column (td's cards page tried the card grid's edge and went
 *           back to the default, owner 2026-12-13: it sat too far in).
 *   bottom  the FACE's gap (`FLOATING_CORNER_PLATE_FLOOR_GAP_PX`) to whatever is BELOW it —
 *           the FLOOR. On a page with the slab nav footer the floor is the footer face's top
 *           (MobileFooter.tsx → `SLAB_FOOTER_FACE_TOP`); on a page without one it is the
 *           screen's bottom (the default, `SAFE_BOTTOM` so it clears the home indicator).
 *           The gap is the same in both cases — only the floor changes.
 * Both are measured to the plate's FACE, never its cast shadow (owner 2026-12-13: measuring to
 * the shadow "doesn't look right"); the shadow just falls into the gaps below and right.
 *
 * ── Placement modes ──────────────────────────────────────────────────────────
 *   "sticky" (default) — for a SCROLLING page; the rest of this section.
 *   "absolute" — for a page that does not scroll (the flp): just the plate, absolutely
 *            positioned against its nearest positioned ancestor, `bottom` = floor + gap. No
 *            spacer, no clearance contract, and a plain `onClick` (no scroller to beat).
 *
 * ── Why sticky, and the clearance contract ──────────────────────────────────
 * It is `position: sticky` (bottom) in a zero-height DOCK inside the page's content, not
 * `fixed` and not placed by a host, so it moves with its page (a pan's slide, a fade on the
 * page's own style). It renders TWO things, in order: a SPACER the plate's height (so the
 * last row of content clears the plate at the end), then the dock. The caller must end its
 * content with this component and pad its bottom by `floatingCornerPlateClearance(floor)`:
 * the dock's natural spot then equals its stuck spot, so the plate never jumps as the scroll
 * reaches the end. The parent must be a block or column-flex box that stretches the dock
 * across its width (the dock sets `alignSelf: "stretch"`).
 *
 * It sits inside a scroller, so a tap mid-fling must still land: `useScrollSafeTap`
 * (fires on a touch's release). Scroll actions only — see that hook's ⚠️.
 *
 * ── The skin ────────────────────────────────────────────────────────────────
 * Always a FLOATING plate (theme/floatingPlate.ts → `floatingPlateSx`: face, inset outline
 * ring, thin wall, a hard cast shadow detached below, the snap press), in one of two wall
 * forms (`walls`):
 *   "diagonal" (default) — wall + shadow down-right along the tower's (1, 1), like td's menu
 *            row; td's cards page.
 *   "down"   — ONE-SIDED: wall + shadow straight down only, for a scene seen from straight
 *            above (the flp's study camera, td's card view — the tower floor plate's one-wall rule).
 *
 * Colour (owner 2026-12-13: "make all these buttons the same color … the gold"): the app's
 * ACTION GOLD, `COLORS.gld` (#FFB100 — the Friends tab's Withdraw pill, the Arena's one
 * button, the login's primary plate), with its own wall token `COLORS.gldFrame` (as the
 * login plate's walls) and an ink glyph (`COLORS.onSurface` — text on gold is ink, colors.ts
 * § `--gld`). ⚠️ `gld` breaks the ramp's lightness bands on purpose; it means "the action".
 * History (all 2026-12-13): cream `cardFace`, light grey `RAMP.grey.mid`, mid grey
 * `RAMP.grey.mark`, sky blue `RAMP.blu.mark`, charcoal `iconColor`; the flp's copy briefly
 * wore the white tower floor-plate skin (towerPlate.ts).
 *
 * Layer: shared component (src/components). Depended on by:
 * features/deckTower/TowerCardsPage.tsx, features/flashcards/FlashcardsLearnPage/FlashcardsLearnPage.tsx,
 * features/deckTower/cardView/TowerCardView.tsx,
 * components/NodePage.tsx (`backPlate` — acp's exit, features/discover/AddCardsPage.tsx).
 * Docs: docs/DECK_TOWER.md § "The cards page" → "The up plate", § "Studying the tower" →
 * "The buttons", § "The card view" → "The back plate".
 */

/** The face, px: square, just over a header button (owner 2026-12-13: 52 read too big). */
export const FLOATING_CORNER_PLATE_PX = 44;
/** Default inset of the face from the screen's right edge, px (owner 2026-12-13). */
export const FLOATING_CORNER_PLATE_EDGE_PX = 20;
/** The face's gap to the floor below it (the nav footer's top, or the screen's bottom), px. */
export const FLOATING_CORNER_PLATE_FLOOR_GAP_PX = 12;
/** The default floor: the screen's bottom, clear of the home indicator. */
export const FLOATING_CORNER_PLATE_SCREEN_FLOOR = SAFE_BOTTOM;
/** The cast shadow's reach past the face, px (floatingPlate.ts default float). */
const CAST_PX = plateCastPx();
/** A disabled plate's opacity — the flp More Info plate's (styled.ts → MoreInfoPill `isDisabled`). */
const DISABLED_OPACITY = 0.32;

/**
 * The bottom padding a page using the plate must have: from the screen's bottom to the
 * dock (floor + gap). See the header's clearance contract.
 */
export const floatingCornerPlateClearance = (floor: string = FLOATING_CORNER_PLATE_SCREEN_FLOOR) =>
    `calc(${floor} + ${FLOATING_CORNER_PLATE_FLOOR_GAP_PX}px)`;

/**
 * The plate's face: skin, size and centring, without placement or state. Exported for the flp's
 * reaction button, the exit plate's twin in the other corner
 * (features/studyGroups/StudyGroupReactionButton.tsx).
 */
export const floatingCornerPlateFaceSx = ({ nightShare = 0, walls = "diagonal" }: { nightShare?: number; walls?: FloatingPlateWalls } = {}) =>
    ({
        // The floating plate in the action gold (header § The skin): face, inset outline,
        // wall (gldFrame), detached cast shadow, snap press.
        ...floatingPlateSx({ face: COLORS.gld, wall: COLORS.gldFrame, nightShare, walls }),
        borderRadius: `${CARD_SURFACE_RADIUS}px`,
        width: FLOATING_CORNER_PLATE_PX,
        height: FLOATING_CORNER_PLATE_PX,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        WebkitTapHighlightColor: "transparent",
    }) as const;

interface FloatingCornerPlateProps {
    /** Material Symbols glyph name. */
    icon: string;
    /** The button's accessible name. */
    label: string;
    onTap: () => void;
    /** Night's share of the light, 0 → 1: deepens the cast shadow. Default 0 (paper). */
    nightShare?: number;
    /** CSS length from the screen's bottom to whatever is below the plate. Default: the screen's bottom. */
    floor?: string;
    /** The face's inset from the screen's right edge: px or a CSS length. Default `FLOATING_CORNER_PLATE_EDGE_PX`. */
    right?: number | string;
    /** "sticky" in a scrolling page (default), or "absolute" on a page that does not scroll (header § Placement modes). */
    placement?: "sticky" | "absolute";
    /** The wall's sides (header § The skin): "diagonal" (default) or one-sided "down". */
    walls?: FloatingPlateWalls;
    /** Hidden and untappable, kept in the layout. */
    hidden?: boolean;
    /** Drawn greyed and inert. */
    disabled?: boolean;
    /** BEM block for class names, e.g. "tower-cards-page__up-plate". */
    className: string;
}

const FloatingCornerPlate: React.FC<FloatingCornerPlateProps> = ({
    icon,
    label,
    onTap,
    nightShare = 0,
    floor = FLOATING_CORNER_PLATE_SCREEN_FLOOR,
    right = FLOATING_CORNER_PLATE_EDGE_PX,
    placement = "sticky",
    walls = "diagonal",
    hidden = false,
    disabled = false,
    className,
}) => {
    const scrollSafeHandlers = useScrollSafeTap(onTap);
    const sticky = placement === "sticky";

    const button = (
        <Box
            component="button"
            type="button"
            className={className}
            aria-label={label}
            disabled={disabled}
            // In a scroller a tap must land mid-fling (useScrollSafeTap); off one, a plain click.
            {...(sticky ? scrollSafeHandlers : { onClick: onTap })}
            sx={{
                ...floatingCornerPlateFaceSx({ nightShare, walls }),
                position: "absolute",
                right,
                // Sticky: the dock already stands floor + gap up. Absolute: stand there directly.
                bottom: sticky ? 0 : floatingCornerPlateClearance(floor),
                zIndex: sticky ? undefined : 2,
                cursor: disabled ? "default" : "pointer",
                opacity: disabled ? DISABLED_OPACITY : 1,
                pointerEvents: hidden || disabled ? "none" : "auto",
                visibility: hidden ? "hidden" : "visible",
            }}
        >
            <Icon
                name={icon}
                size={24}
                weight={600}
                // Ink on gold (colors.ts § `--gld`: text on gold is ink).
                color={COLORS.onSurface}
                className={`${className}-glyph`}
            />
        </Box>
    );

    if (!sticky) return button;

    return (
        <>
            {/* Keeps the last row of content clear of the plate (face + its shadow + the gap). */}
            <Box
                className={`${className}-spacer`}
                aria-hidden
                sx={{ flexShrink: 0, height: FLOATING_CORNER_PLATE_PX + CAST_PX + FLOATING_CORNER_PLATE_FLOOR_GAP_PX }}
            />
            <Box
                className={`${className}-dock`}
                sx={{
                    position: "sticky",
                    // The dock's top edge is the face's bottom: floor + gap.
                    bottom: floatingCornerPlateClearance(floor),
                    zIndex: 2,
                    alignSelf: "stretch",
                    flexShrink: 0,
                    height: 0,
                    // The dock spans the row; only the plate takes taps.
                    pointerEvents: "none",
                }}
            >
                {button}
            </Box>
        </>
    );
};

export default FloatingCornerPlate;
