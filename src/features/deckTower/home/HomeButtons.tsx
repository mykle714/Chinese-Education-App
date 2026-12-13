import React from "react";
import { Box } from "@mui/material";
import Icon from "../../../components/Icon";
import { COLORS } from "../../../theme/colors";
import { WEIGHT } from "../../../theme/scale";
import { CARD_SURFACE_RADIUS } from "../../../theme/surfaces";
import { floatingPlateSx, plateCastPx } from "../../../theme/floatingPlate";
import type { ScreenPoint } from "../../../utils/pageTransition";
import { TOWER_TYPE_SX } from "../towerType";
import HomeEnterHint from "./HomeEnterHint";

/**
 * HomeButtons — the home screen's footer row in the footer slab's place (HomeStage)
 * (docs/HOME_SCREEN.md § "The buttons"): the **Dictionary** key in the bottom-left corner,
 * at a third of the row's width (footer-tab style: glyph over label), and **"Swipe down to
 * enter"** (HomeEnterHint) in the rest of the row, the bottom-right corner.
 *
 * The key is a FLOATING PLATE (theme/floatingPlate.ts, owner 2026-12-13) — the skin of td's
 * menu row (TowerMenuRow): a thin face with the app's inset 1px outline, a 1px diagonal wall,
 * and a hard ink cast shadow DETACHED below it, so the globe shows between plate and shadow.
 * The snap press (keycapPress.ts) slides the plate down the diagonal toward its shadow, as
 * the menu row's keys do. Label in the tower's type (TOWER_TYPE_SX), like the menu row's.
 * (Before 2026-12-13 it was a thick keycap cut like td's cards-page filter keys.)
 *
 * Colours, from the framework: the face is the flashcard stock the slab footer is cut from
 * (`COLORS.cardFace`; the wall is floatingPlate.ts's shade of it), with the footer tab's
 * `translate` glyph. The cast shadow is translucent ink (floatingPlate.ts), so it darkens the
 * globe's land or sea alike; it deepens with the hour's `nightShare`, like the menu row's.
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by HomeStage.
 */

/** How far the plate's cast shadow reaches past its face, px: the row's gap and bottom padding leave it room. */
const CAST_PX = plateCastPx();

/** The key's width: the third of the row it has beside the hint (gap `CAST_PX + 6` between the two). */
const KEY_WIDTH = `calc((100% - ${CAST_PX + 6}px) / 3)`;

interface HomeKeyProps {
    kind: "dictionary";
    label: string;
    glyph: string;
    face: string;
    nightShare: number;
    disabled: boolean;
    onTap: (at: ScreenPoint) => void;
}

const HomeKey: React.FC<HomeKeyProps> = ({ kind, label, glyph, face, nightShare, disabled, onTap }) => (
    <Box
        component="button"
        type="button"
        className={`home-buttons__key home-buttons__key--${kind}`}
        disabled={disabled}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            // The key's own centre — the Dictionary circle grows out of it.
            const r = e.currentTarget.getBoundingClientRect();
            onTap({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }}
        sx={{
            // The shared floating plate: face, wall, detached cast shadow, snap press.
            ...floatingPlateSx({ face, nightShare }),
            borderRadius: `${CARD_SURFACE_RADIUS}px`,
            // A third of the row, at its left end.
            width: KEY_WIDTH,
            flexShrink: 0,
            height: 60,
            display: "flex",
            // Glyph over label, like the footer's tabs: a third of the row is too narrow side by side.
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            cursor: "pointer",
            padding: "0 6px",
            color: COLORS.onSurface,
            WebkitTapHighlightColor: "transparent",
            "&:disabled": { cursor: "default" },
        }}
    >
        <Icon name={glyph} size={22} fill={1} weight={500} color={COLORS.onSurface} className="home-buttons__glyph" sx={{ flexShrink: 0 }} />
        <Box component="span" className="home-buttons__label" sx={{ ...TOWER_TYPE_SX, fontSize: 14, fontWeight: WEIGHT.bold, lineHeight: 1.1, whiteSpace: "nowrap" }}>
            {label}
        </Box>
    </Box>
);

interface HomeButtonsProps {
    /** Opens the Dictionary with the circle transition, grown from `at`. */
    onDictionary: (at: ScreenPoint) => void;
    /** Starts the Enter shift (the hint's tap; the swipe is HomeStage's). */
    onEnter: () => void;
    /** The hint's paint: white under the hour's wash (HomeStage → `skyWhite`). */
    hintPaint: string;
    /** Dead (the Enter shift has started). */
    disabled: boolean;
    /** Night's share of the hour's light, 0 → 1: deepens the plate's cast shadow (floatingPlate.ts). */
    nightShare: number;
}

const HomeButtons: React.FC<HomeButtonsProps> = ({ onDictionary, onEnter, hintPaint, disabled, nightShare }) => (
    <Box
        className="home-buttons"
        // The key at the row's left end, the hint in the rest. The gap clears the key's cast
        // shadow; the bottom padding keeps the shadow in the box.
        sx={{ display: "flex", gap: `${CAST_PX + 6}px`, pb: `${CAST_PX}px`, width: "100%" }}
    >
        <HomeKey
            kind="dictionary"
            label="Dictionary"
            glyph="translate"
            face={COLORS.cardFace}
            nightShare={nightShare}
            disabled={disabled}
            onTap={onDictionary}
        />
        <HomeEnterHint paint={hintPaint} disabled={disabled} onTap={onEnter} />
    </Box>
);

export default HomeButtons;
