import { COLORS } from "../../../theme/colors";
import { mixHex, shadeHex } from "../../../theme/shadeHex";
import type { ThemeMode } from "../../../contexts/ThemeContext";
import type { Tier2Look } from "../../../timeOfDay/tier2Look";

/**
 * eipPalette.ts — the eip's colours for the app's colour THEME (Settings → Theme, the
 * `ThemeMode` in src/contexts/ThemeContext.tsx). Two palettes:
 *   LIGHT — the Light theme. Started as the Tower Tier 2 design's Day artboard (a pale-sky
 *           upper panel); retinted cornflower on 2026-11-17 — see LIGHT_PALETTE.
 *   DARK  — the Dark theme. The design's "Night–inverted" artboard: slate panels, light ink.
 *
 * Until 2026-11-05 these were the DAY and NIGHT palettes and the eip followed the learner's
 * time of day (the Deck Tower's clock, src/timeOfDay/useDayClock), blending across each
 * twilight. That read as the eip dimming in daylight, and the eip is a reading surface, so
 * the clock was dropped: the eip now changes only when the learner changes the theme. The
 * Deck Tower, the Dictionary page and acp still follow the clock.
 *
 * Layer: feature logic (src/features/flashcards). Pure — `useEipPalette` reads the theme
 * mode and hands the result to `EipPaletteProvider`.
 *
 * ── The two panels ────────────────────────────────────────────────────────────
 * The eip is two stacked panels (docs/EIP_SHEET_GESTURES.md § Telescope):
 *   UPPER — the tinted `ground`: More Info row, word trail, entry header. Its raised keys
 *           (the headword tile, the Add key) are `face` on an `edge` lip; its sunken
 *           controls (the sense chip) are `well` with a `wellShadow` lip.
 *   LOWER — the `shelf`: the content tabs (a sunken `tabWell` with a `tabOn` chip) and the
 *           tab body, whose example / breakdown cards are `card`.
 *
 * ── What the theme changes ────────────────────────────────────────────────────
 *   LIGHT tints the UPPER panel's ground and wells a pale cornflower (the writing
 *   platform's hue, a quiet echo of the tower's blue), and hues the key lips and the shelf
 *   grabber to match. The shelf, faces, cards and ink are the app's light colours (white shelf).
 *   DARK inverts the whole panel: slate panels, light ink, inner cards a lifted slate.
 *
 * ⚠️ OUTSIDE THE COLOUR FRAMEWORK, on purpose (the same divergence as the tower's
 * `NIGHT_SKY`): the framework has no dark tier (nor a pale-sky ground), so the light
 * grounds and the whole dark palette are the design's own values. Light keys, ink and lines
 * DO come from COLORS; each substitution of a design value by its nearest token is noted
 * beside it. Nor is the dark palette derived from ThemeContext's own 'dark' theme, which is
 * still underived (docs/SHELF_REDESIGN.md decision D4).
 *
 * Depends on: theme/colors.ts, theme/shadeHex.ts (`mixHex`, `shadeHex`), contexts/ThemeContext.tsx (`ThemeMode`, type only).
 * Depended on by: useEipPalette.ts, EipPaletteContext.tsx, InfoCardSection (`comparePaletteFor`).
 * Docs: docs/EIP_SHEET_GESTURES.md § "Light / dark theme".
 */

export interface EipPalette {
    /** UPPER panel ground (and the sheet's own background behind it). */
    ground: string;
    /** Sunken control in the upper panel (the sense chip). */
    well: string;
    /** The sunken control's 2px inner top lip. */
    wellShadow: string;
    /** Raised key fill (headword tile, Add key). */
    face: string;
    /** The raised key's solid drop lip. */
    edge: string;
    /** LOWER panel (tab shelf + tab body). */
    shelf: string;
    /** The shelf's own grabber pill. */
    shelfGrab: string;
    /** The content tabs' sunken track, and its 2px inner top lip. */
    tabWell: string;
    tabWellShadow: string;
    /** The selected content tab's chip. */
    tabOn: string;
    /** Inner cards in the tab body (example sentences, breakdown rows). */
    card: string;
    /** Text and icons: primary, secondary (icons), muted (labels, inactive tabs). */
    ink: string;
    ink2: string;
    muted: string;
    /** Hairlines and card outlines. */
    line: string;
    /** True for the dark palette (light ink) — hosts swap the flashcard theme palette on this. */
    dark: boolean;
}

// ── Light keys, shelf and ink ──────────────────────────────────────────────────
const LIGHT_BASE = {
    face: COLORS.white,
    // Design `--edge` #E2E2E6 → COLORS.grey #E7E7EA (nearest token; 2% lighter).
    edge: COLORS.grey,
    shelf: COLORS.white,
    // Design #D2D2D8 — no token is close (grey #E7E7EA is too faint to read on white,
    // greyA #A4A4A9 too dark). Design value kept; flagged in docs/EIP_SHEET_GESTURES.md.
    shelfGrab: "#D2D2D8",
    tabOn: COLORS.white,
    card: COLORS.white,
    ink: COLORS.onSurface,
    ink2: COLORS.iconColor,
    muted: COLORS.textSecondary,
    // Design `--line` rgba(23,22,26,.08) → COLORS.rowBorder (0.10).
    line: COLORS.rowBorder,
    dark: false,
} as const;

/** The content tabs' track: the upper well mixed 45% into the white shelf (design `.tabw .tabs`). */
const tabTrack = (well: string, wellShadow: string) => ({
    tabWell: mixHex(COLORS.white, well, 0.45),
    tabWellShadow: mixHex(COLORS.white, wellShadow, 0.45),
});

// "Cornflower" (2026-11-17, chosen in the EIP Sky Tint Lab artifact): the tint turned from
// the tower sky's hue (239°) to the writing platform's cornflower (bluCorn, 261°), at ~16%
// of the sky's chroma, so the eip echoes td's blue without its loudness. Beyond the
// previous pale-sky palette, the tint also reaches the raised keys' lips and the shelf
// grabber. The lower shelf (the panel body) stays WHITE on purpose — the user ruled the
// tint stops at the upper panel. Faces, cards and ink stay the app's light colours. Authored oklch, shipped as the per-channel-clipped hex (colors.ts rule).
// Previous palette (`.t2a` pale sky, until 2026-11-17): ground #E0F3FF, well #D1EAFC,
// wellShadow #BDDDF2 — oklch 95.5/92.5/88% at hue 238; shelf white, edge COLORS.grey.
const LIGHT_PALETTE: EipPalette = {
    ...LIGHT_BASE,
    ground: "#DFEEFF", // oklch(94.5% 0.038 261) clipped → renders 94.3% 0.028 251
    well: "#D1E4FF", // oklch(91.5% 0.049 261) clipped
    wellShadow: "#BED5FD", // oklch(87% 0.061 261)
    edge: "#CADAF6", // oklch(88.5% 0.042 261) — hued key lip (was COLORS.grey)
    shelfGrab: "#C0D2F0", // oklch(86% 0.046 261) — hued grabber (was the design's #D2D2D8)
    ...tabTrack("#D1E4FF", "#BED5FD"),
};

// `.t2n.t2ni` — the design's Night–inverted artboard: everything slate, light ink.
const DARK_PALETTE: EipPalette = {
    ground: "#2A3446",
    well: "#1E2735",
    wellShadow: "#141A24",
    face: "#1E2735",
    edge: "#121822",
    shelf: "#1E2735",
    shelfGrab: "#56627A",
    tabWell: "#141A24",
    tabWellShadow: "#0E131B",
    tabOn: "#2A3446",
    card: "#2A3446",
    ink: "#EEF0F6",
    ink2: "#C3C8D6",
    muted: "#8F97AA",
    line: "rgba(255, 255, 255, 0.1)",
    dark: true,
};

// ── The COMPARE face's palettes ────────────────────────────────────────────────
// Compare swaps the upper band for a light-orange one (owner, 2026-12-17;
// docs/WORD_COMPARE_FEATURE.md § Layout). Each is its eip palette with the band's hues
// replaced, plus the shelf pieces that echo the band (lip, grabber, light wells), so the
// white shelf and the ink stay exactly the eip's. Light: mixed from the framework's `org`.
const COMPARE_WELL = mixHex(COLORS.white, COLORS.org, 0.75);
const COMPARE_WELL_SHADOW = mixHex(COLORS.org, COLORS.orgM, 0.25);
const COMPARE_LIGHT_PALETTE: EipPalette = {
    ...LIGHT_PALETTE,
    ground: mixHex(COLORS.white, COLORS.org, 0.5),
    well: COMPARE_WELL,
    wellShadow: COMPARE_WELL_SHADOW,
    edge: shadeHex(COLORS.org, 0.03),
    shelfGrab: shadeHex(COLORS.org, 0.04),
    ...tabTrack(COMPARE_WELL, COMPARE_WELL_SHADOW),
};

// Dark: the slate palette's lightness steps turned to a warm brown. Authored, like the slate
// itself — the framework has no dark tier. The shelf and its wells stay slate.
const COMPARE_DARK_PALETTE: EipPalette = {
    ...DARK_PALETTE,
    ground: "#46372A",
    well: "#33281E",
    wellShadow: "#231B14",
    face: "#33281E",
    edge: "#1F1711",
    shelfGrab: "#7A6653",
};

/** The compare face's palette for the eip palette it replaces. Stable (module constants). */
export function comparePaletteFor(palette: EipPalette): EipPalette {
    return palette.dark ? COMPARE_DARK_PALETTE : COMPARE_LIGHT_PALETTE;
}

/** The palette the light (non-Dark) themes use — also the default outside a provider. */
export const EIP_LIGHT_PALETTE = LIGHT_PALETTE;

/** The eip's palette for a theme: the dark palette for Dark, the light one for every other. */
export function eipPaletteFor(mode: ThemeMode): EipPalette {
    return mode === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
}

/**
 * The palette's LOWER SHELF as a `Tier2Look` — the colour contract the shared dictionary
 * pieces paint with (src/components/dictionarySearch: the search field, the result slabs,
 * the no-results well; DictionaryEntryRow's tones). The Dictionary page hands them its
 * time-of-day look; a search that sits on the eip's white shelf (Compare) hands
 * them this instead, so it follows the app theme like the rest of the panel.
 *
 *   ground  → the shelf itself      well / wellShadow → the content tabs' sunken track
 *   surface → inner cards (slabs)   surfaceEdge       → the raised-key lip
 *
 * The outline and pressed tint are the Tier2Look's own (tier2Look.ts LIGHT/DARK_SURFACES):
 * the eip palette has no 1px-outline or pressed token of its own.
 *
 * Depended on by: features/flashcards/compare/CompareShelfBody.tsx,
 * features/flashcards/writingNotebook/NotebookWordPickerSheet.tsx.
 * Docs: docs/WORD_COMPARE_FEATURE.md § The search.
 */
export function eipShelfLook(palette: EipPalette): Tier2Look {
    return {
        ground: palette.shelf,
        well: palette.tabWell,
        wellShadow: palette.tabWellShadow,
        surface: palette.card,
        surfaceEdge: palette.edge,
        outline: palette.dark ? "rgba(255, 255, 255, 0.12)" : COLORS.border,
        line: palette.line,
        pressed: palette.dark ? "rgba(255, 255, 255, 0.06)" : COLORS.rowHoverBg,
        ink: palette.ink,
        ink2: palette.ink2,
        muted: palette.muted,
        dark: palette.dark,
    };
}
