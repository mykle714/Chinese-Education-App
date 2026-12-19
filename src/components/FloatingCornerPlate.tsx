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
 * in the bottom-right corner of a page. First built for td's cards page "back to the
 * tower" button (features/deckTower/DeckTowerPage.tsx, owner 2026-12-13); also the flp's
 * back button (features/flashcards/FlashcardsLearnPage,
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
 * ── Never inside a scroller ─────────────────────────────────────────────────
 * The plate is absolutely positioned against its nearest positioned ancestor, which must be
 * OUTSIDE any scroller it floats over (a sibling layer drawn after it). On iOS a touch that
 * lands on a COASTING scroller's content sends the page no events at all — no press, no
 * touchend, no click — so a plate inside one is dead until the scroll stops
 * (hooks/useScrollSafeTap.ts § WHERE THE BUTTON STANDS). It was `position: sticky` inside td's
 * cards page until 2026-12-18, and failed exactly that way.
 *
 * Over a scroller: pass `scrollSafeTap` (fires on the touch's release; scroll actions only),
 * and pad the scroller's content by `floatingCornerPlateContentClearance(floor)` so its last
 * row clears the plate at the end.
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
 * features/deckTower/DeckTowerPage.tsx (the plate) and TowerCardsPage.tsx (its clearance), features/flashcards/FlashcardsLearnPage/FlashcardsLearnPage.tsx,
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

/** From the screen's bottom to the face's bottom: floor + gap. */
export const floatingCornerPlateClearance = (floor: string = FLOATING_CORNER_PLATE_SCREEN_FLOOR) =>
    `calc(${floor} + ${FLOATING_CORNER_PLATE_FLOOR_GAP_PX}px)`;

/**
 * The bottom padding of a scroller's content under the plate: at the scroll's end the last row
 * stands clear of the face and its shadow, by the same gap the plate keeps to its floor.
 */
export const floatingCornerPlateContentClearance = (floor: string = FLOATING_CORNER_PLATE_SCREEN_FLOOR) =>
    `calc(${floor} + ${FLOATING_CORNER_PLATE_FLOOR_GAP_PX * 2 + FLOATING_CORNER_PLATE_PX + CAST_PX}px)`;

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
    /** The plate floats over a scroller: fire on the touch's release (useScrollSafeTap). Scroll actions only. */
    scrollSafeTap?: boolean;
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
    scrollSafeTap = false,
    walls = "diagonal",
    hidden = false,
    disabled = false,
    className,
}) => {
    const scrollSafeHandlers = useScrollSafeTap(onTap);

    return (
        <Box
            component="button"
            type="button"
            className={className}
            aria-label={label}
            disabled={disabled}
            {...(scrollSafeTap ? scrollSafeHandlers : { onClick: onTap })}
            sx={{
                ...floatingCornerPlateFaceSx({ nightShare, walls }),
                position: "absolute",
                right,
                bottom: floatingCornerPlateClearance(floor),
                zIndex: 2,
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
};

export default FloatingCornerPlate;
