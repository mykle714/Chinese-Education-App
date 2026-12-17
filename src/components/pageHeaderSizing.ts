import { FONTS } from "../theme/fonts";
import { WEIGHT } from "../theme/scale";
import { HEADER_FIRE_GLYPH_PX } from "../minutePoints/FireCount";

/**
 * The page header's back-arrow geometry, for a surface that must draw the same arrow in the
 * same place with no `PageHeader` mounted (the flp game break's header row:
 * docs/FLP_GAME_BREAKS.md § 6). Kept in a component-free module so the components stay
 * Fast Refresh boundaries, and so the two arrows cannot drift apart.
 *
 * Read by: `PageHeader` (SIZE_SPEC.dense, the back icon), `AudioModeChip` (its two skins),
 * `GameBreakChrome` (features/flashcards/…/gameBreak: the break's whole row).
 */

/** The lateral back arrow's Material Symbols glyph and size. */
export const BACK_ARROW_ICON = "arrow_back";
export const BACK_ARROW_PX = 24;

/** The `dense` header's top and side padding, px: the size the flp study headers use. */
export const DENSE_HEADER_PAD_TOP_PX = 23;
export const DENSE_HEADER_PAD_X_PX = 22;

/** The `dense` header's title size and tracking, shared with the game break's title (GameBreakChrome). */
export const DENSE_HEADER_TITLE_PX = 21;
export const DENSE_HEADER_TITLE_TRACKING = "-0.018em";

/**
 * The `hub` header's geometry (top padding, side padding, title size and tracking), for a
 * surface that must draw a header-shaped row with no `PageHeader` mounted: td's cards page
 * title row (`TowerCardsPage`), which takes over as the page header once it scrolls up to
 * the top (docs/DECK_TOWER.md § "The cards page"). A second `PageHeader` is not an option
 * there — each one runs its own minute-points tick.
 * Read by: `PageHeader` (SIZE_SPEC.hub), `TowerCardsPage`.
 */
export const HUB_HEADER_PAD_TOP_PX = 23;
export const HUB_HEADER_PAD_X_PX = 22;
export const HUB_HEADER_TITLE_PX = 28;
export const HUB_HEADER_TITLE_TRACKING = "-0.025em";

/**
 * The page header title's face — Instrument Sans (`FONTS.sans`), the UI sans. Shared so the
 * outlined chips in the header's right slot (`outlinedChipSx`) letter in the same face as
 * the title beside them and the two cannot drift.
 * Read by: `PageHeader` (`pageHeaderTitleTypeSx`), `outlinedChipSx`.
 */
export const PAGE_HEADER_TITLE_FONT = FONTS.sans;

/** The gap between the back arrow and the title it is grouped with, px. */
export const BACK_GROUP_GAP_PX = 9;

/**
 * The `dense` header's gap between its right-slot controls, px. Shared with a game break's
 * header row (GameBreakChrome), which redraws that right slot.
 */
export const DENSE_HEADER_RIGHT_GAP_PX = 10;

/**
 * The outlined audio chip's glyph and vertical padding, px (`AudioModeChip`). Deliberately
 * NOT part of the 2026-11-05 ~15% header scale-up (PageHeader.tsx § SCALE): it was 17/5 for a
 * few days and read too heavy next to the bare icons, so it went back to its pre-scale size.
 */
export const OUTLINED_CHIP_ICON_PX = 15;
export const OUTLINED_CHIP_PAD_Y_PX = 4;

/**
 * The outlined chip's label type, px — a step up from the filled header chip's 11.5 px now
 * that there is no fill to carry it.
 */
export const OUTLINED_CHIP_TEXT_PX = 12;

/**
 * The outlined chip's pill: a 1px outline in the chip's own `ink` (not `COLORS.border` —
 * the --line2 hairline is built for paper and goes muddy on a scene ground), pill ends like
 * the tower's plates. Shared by AudioModeChip's `outlined` skin and HeaderActionChip, so a
 * labelled action and the audio chip read as one family. In a row of boxed header buttons
 * use `boxedChipSx` (below) instead.
 */
export const outlinedChipSx = (ink: string) =>
    ({
        // The page header title's face (Instrument Sans, `PAGE_HEADER_TITLE_FONT`) since
        // 2026-11-18 — 975 Maru SC (`FONTS.cjk`) before. Semibold 600, the title's weight
        // and the Reader's pill buttons' (readerStyles.ts → readerPillButtonSx), so the
        // Reader's audio chip and its Read pill letter alike. Pinned here so the acp's
        // header layer (TOWER_TYPE_SX via `wrapHeader`, which sets bold on everything under
        // it) cannot push it to bold.
        fontFamily: PAGE_HEADER_TITLE_FONT,
        fontWeight: WEIGHT.semibold,
        border: `1px solid ${ink}`,
        borderRadius: "999px",
        padding: `${OUTLINED_CHIP_PAD_Y_PX}px 10px`,
        fontSize: OUTLINED_CHIP_TEXT_PX,
    }) as const;

/** A `HeaderIconButton`'s glyph, px (19 before the 2026-11-05 scale-up). */
export const HEADER_ICON_PX = 22;
/** The `outlined` HeaderIconButton's box and corner, px (a 32px box before the scale-up). */
export const HEADER_OUTLINED_BTN_PX = 36;
export const HEADER_OUTLINED_BTN_RADIUS_PX = 12;

/** The boxed header chip's label type and side padding, px (`boxedChipSx`). */
const BOXED_CHIP_TEXT_PX = 13;
const BOXED_CHIP_PAD_X_PX = 10;

/**
 * The BOXED chip: the `outlined` HeaderIconButton stretched to hold a word — the same
 * height, corner and 1px outline in `ink`, with a `HEADER_ICON_PX` glyph (the caller's
 * `iconPx` / Icon size) — so a labelled control stands in a row of those buttons as one of
 * them. The label keeps the outlined chip's face and weight (`outlinedChipSx`).
 * Read by: `AudioModeChip` (`skin="boxed"`: the flp's study header and a game break's header
 * row), `SuperpositionHintButton` (which sits beside it in that row).
 * Docs: docs/DECK_TOWER.md § "Studying the tower" → "The header buttons".
 */
export const boxedChipSx = (ink: string) =>
    ({
        ...outlinedChipSx(ink),
        boxSizing: "border-box",
        height: HEADER_OUTLINED_BTN_PX,
        borderRadius: `${HEADER_OUTLINED_BTN_RADIUS_PX}px`,
        padding: `0 ${BOXED_CHIP_PAD_X_PX}px`,
        fontSize: BOXED_CHIP_TEXT_PX,
    }) as const;

/**
 * The tower study header's row height = its TALLEST child: the outlined buttons (Customize,
 * undo, the boxed audio chip — all `HEADER_OUTLINED_BTN_PX`) or the minute-points flame
 * (`HEADER_FIRE_GLYPH_PX`), hence the max. The header has no title (TowerStudyHeader). A
 * game break's header row (GameBreakChrome) centres its controls and its back arrow on this
 * row, and the break games clear it (gameFrameExit.ts).
 */
export const TOWER_STUDY_ROW_PX = Math.max(HEADER_OUTLINED_BTN_PX, HEADER_FIRE_GLYPH_PX);

/** The tower study header's bottom edge, below the status bar. */
export const TOWER_STUDY_HEADER_BOTTOM_PX = DENSE_HEADER_PAD_TOP_PX + TOWER_STUDY_ROW_PX;

/** The top edge of a game break's back arrow, centred on the study header's row, below the status bar. */
export const TOWER_STUDY_BACK_ARROW_TOP_PX = DENSE_HEADER_PAD_TOP_PX + (TOWER_STUDY_ROW_PX - BACK_ARROW_PX) / 2;
