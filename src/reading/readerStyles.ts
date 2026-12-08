import { alpha } from "@mui/material/styles";
import { COLORS, RAMP, type RampHue } from "../theme/colors";
import { halfKeycapSx } from "../theme/halfKeycap";
import { FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";
import type { Tier2Look } from "../timeOfDay/tier2Look";

/**
 * Shared `sx` fragments for the Reader (`/reader` list + `/reader/:id` document).
 *
 * The Reader is a TIER 2 page (docs/SHELF_REDESIGN.md § 7b "Time of day", since
 * 2026-11-17): each page calls `useTier2Look()` once and passes the `look` down, so the
 * ground is the pale sky tint by day and slate at night — the Dictionary's look. Inside
 * that it keeps the Friends panel's FLAT shapes (docs/FRIENDS_FEATURE.md,
 * src/features/friends/friendStyles.ts): flat cards and rows on a `line` hairline and
 * plain-text loading / error lines instead of spinners and MUI Alerts. Its BUTTONS are
 * the exception since 2026-11-27: every one is a half keycap (`readerKeySx`, below) —
 * neutral, or a mid-tier pastel with ink text (hue never carries text, and pastels stay
 * pastel at night).
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Look.
 *
 * Every fragment takes the page's `look`; the surfaces, hairlines and text colours come
 * from it, the pastel fills from COLORS / RAMP.
 *
 * Kept out of the components so each of those files exports only its component (the
 * react-refresh rule this repo lints for).
 *
 * ⚠️ `readerMutedTextSx`, `readerMessageSx` and the pill recipe in `readerPillButtonSx`
 * repeat friendStyles.ts's `mutedTextSx` / `messageSx` / `filledRowButtonSx`. Features
 * may not import from each other (docs/FRONTEND_LAYERING.md), so the shared home would be
 * a primitive under src/components — not done yet.
 *
 * Layer: shared styles (src/reading — the reading engine shared by the Reader and cyoa, docs/CYOA_FEATURE.md § 4). Depended on by: TextSidebar.tsx,
 * ReaderListToolbar.tsx, ReaderEditToolbar.tsx, ReaderReadAloudButton.tsx,
 * ReaderDocumentGrid.tsx, ReaderSortMenu.tsx, DeleteDocumentDialog.tsx, TextArea.tsx,
 * ReaderCpcdView.tsx, ReaderDisplayToggle.tsx, ReaderDocumentPage.tsx, StoryPlayPage.tsx.
 */

/**
 * The reading text's inner gutter, px, shared by the textarea (TextArea →
 * '& .MuiInputBase-input' padding) and the Pinyin view (ReaderCpcdView), which must lay
 * their glyphs out on exactly the same lines. ReaderSearchHighlights copies it from the
 * textarea's computed style, so it follows automatically.
 *
 * Since 2026-11-20 the reading area is NOT a card: the words sit straight on the page
 * ground, and this gutter (plus the page's 16/24px content padding, READER_PAGE_PAD_PX)
 * is the generous side margin that replaced the card's edge. The gutter is on the scroll
 * surface itself, so text scrolls through it rather than being clipped short of the margin.
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Look; docs/CYOA_FEATURE.md § Shared reading pane.
 */
export const READER_TEXT_GUTTER_PX = { x: 24, y: 8 } as const;

/**
 * The reading pages' content padding, px (ReaderDocumentPage → `.reader-document-content`,
 * StoryPlayPage → CONTENT_PAD_PX): 16 on phones, 24 from `sm` up.
 */
export const READER_PAGE_PAD_PX = { xs: 16, sm: 24 } as const;

/**
 * The reading box's full padding, as sx (TextArea's textarea, ReaderCpcdView). The pane
 * itself runs FULL-BLEED to the screen's sides (owner's call 2026-11-23: the page padding
 * used to sit outside the scroll surface and push the scrollbar in off the edge), so the
 * page padding is folded in here instead: text keeps its old margin (gutter + page pad)
 * while the scrollbar sits on the screen's edge. Longhands, not the `padding` shorthand,
 * so a caller can still override one side (edit mode's paddingBottom) without a
 * breakpoint's media query undoing it.
 */
export const READER_TEXT_PADDING_SX = {
    paddingTop: `${READER_TEXT_GUTTER_PX.y}px`,
    paddingBottom: `${READER_TEXT_GUTTER_PX.y}px`,
    paddingLeft: { xs: `${READER_TEXT_GUTTER_PX.x + READER_PAGE_PAD_PX.xs}px`, sm: `${READER_TEXT_GUTTER_PX.x + READER_PAGE_PAD_PX.sm}px` },
    paddingRight: { xs: `${READER_TEXT_GUTTER_PX.x + READER_PAGE_PAD_PX.xs}px`, sm: `${READER_TEXT_GUTTER_PX.x + READER_PAGE_PAD_PX.sm}px` },
} as const;

/** The card radius — SectionCard's 18px (src/components/primitives/SectionCard.tsx). */
export const READER_CARD_RADIUS = "18px";

/**
 * A popover menu's paper in the flat Reader look: the look's surface, hairline, 14px
 * radius. Pair with `elevation: 0` (no MUI shadow). Used by the grid card's ⋯ menu
 * (ReaderDocumentGrid) and the toolbar's sort menu (ReaderSortMenu). MUI portals the menu
 * to <body>, so it must be coloured here rather than inherit from the page.
 */
export const readerMenuPaperSx = (look: Tier2Look) => ({
    backgroundColor: look.surface,
    border: `1px solid ${look.line}`,
    borderRadius: "14px",
}) as const;

/** Centred loading / empty-state copy (friendStyles → `mutedTextSx`). */
export const readerMutedTextSx = (look: Tier2Look) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: look.muted,
    textAlign: "center",
    py: 3,
}) as const;

/**
 * Inline error line (friendStyles → `messageSx`). The v2 `dangerInk` role IS plain ink,
 * so on a Tier 2 page it is the look's ink (light at night).
 */
export const readerMessageSx = (look: Tier2Look) => ({
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    color: look.ink,
}) as const;

/**
 * A flat PILL button (until 2026-11-27 the Reader's Save / New document, delete-dialog
 * actions and Read button). The friends recipe: caption-sized, compact, the app's 1px button outline
 * (CLAUDE.md § Buttons & cards; the look's `outline`).
 *
 *   `fill` given   — FILLED: a ramp MID colour with INK text (COLORS.onSurface), the
 *                    same by day and by night (pastels stay pastel on slate).
 *   `fill` omitted — NEUTRAL (Cancel, idle Read): the look's surface with the look's ink,
 *                    so it turns slate at night with the page.
 *
 * ⚠️ The Reader itself no longer uses this flat pill (2026-11-27: every Reader control is a
 * half keycap — `readerKeySx` below). It stays for its two re-exporters, cyoaStyles.ts
 * (`cyoaPillButtonSx`) and voiceStyles.ts (`voicePillButtonSx`), which were not part of
 * that restyle.
 */
export const readerPillButtonSx = (look: Tier2Look, fill?: string) => {
    const background = fill ?? look.surface;
    const ink = fill ? COLORS.onSurface : look.ink;
    return {
        textTransform: "none",
        fontFamily: FONTS.sans,
        fontSize: SIZE.caption,
        fontWeight: WEIGHT.semibold,
        lineHeight: LEADING.tight,
        color: ink,
        backgroundColor: background,
        border: `1px solid ${look.outline}`,
        borderRadius: "999px",
        minWidth: 0,
        height: 30,
        px: 1.75,
        // Opts out of the ~300ms double-tap-zoom delay so rapid taps register at once.
        touchAction: "manipulation",
        "&:hover": { backgroundColor: background, filter: "brightness(0.97)" },
        // Keep the fill when disabled (MUI would swap in its grey) so a blank draft's Save
        // reads as "not yet" rather than as a different control.
        "&.Mui-disabled": { color: ink, backgroundColor: background, opacity: 0.45 },
    } as const;
};

/** The Reader key's face height, px — the strip's row height (Read, Search, Phrase, Pinyin, the search bar). */
export const READER_KEY_HEIGHT_PX = 30;

/**
 * A READER KEY — every button on the Reader (`/reader` and `/reader/:id`) since 2026-11-27:
 * the half keycap (theme/halfKeycap.ts — 2px lip, rounded rectangle, snap press) in the
 * Reader's type (caption, semibold, sentence case).
 *
 *   `hue` given   — FILLED: the ramp's MID tier for the face on its MARK tier for the lip
 *                   (keycapStyle.ts → `hueKeySx`'s pairing), INK text (COLORS.onSurface).
 *                   Same by day and night: pastels stay pastel on slate.
 *   `hue` omitted — NEUTRAL: the look's surface on its `surfaceEdge` lip (the Dictionary
 *                   keycap's pair), the look's ink; slate at night.
 *   `latched`     — an on/off key that is ON (Pinyin, Phrase, a playing Read, an open sort
 *                   menu): rests fully down, flush (theme/halfKeycap.ts → `latched`). Two
 *                   states only, up and down. Replaces the old 45% "off" fade.
 *
 * Disabled keeps the face (MUI would swap in its grey) at 45%, still raised; the press
 * delegate skips it (keycapPressDelegate.ts → `isDisabled`), so it never sinks.
 *
 * Callers: ReaderDisplayToggle, ReaderPhraseToggle, ReaderReadAloudButton, ReaderIconKey
 * (search key, search bar ˄ ˅ ✕, edit toolbar undo / redo, list toolbar sort + view),
 * ReaderEditToolbar (Cancel / Save / icon), ReaderListToolbar (New document),
 * DeleteDocumentDialog. The shared ones (src/reading) also draw cyoa's story toolbar, and
 * Community's keys re-export it (features/community/communityStyles.ts → `communityKeySx`).
 */
export const readerKeySx = (look: Tier2Look, { hue, latched = false }: { hue?: RampHue; latched?: boolean } = {}) => {
    const face = hue ? RAMP[hue].mid : look.surface;
    const lip = hue ? RAMP[hue].mark : look.surfaceEdge;
    const ink = hue ? COLORS.onSurface : look.ink;
    return {
        textTransform: "none",
        fontFamily: FONTS.sans,
        fontSize: SIZE.caption,
        fontWeight: WEIGHT.semibold,
        lineHeight: LEADING.tight,
        color: ink,
        minWidth: 0,
        height: READER_KEY_HEIGHT_PX,
        px: 1.75,
        // Opts out of the ~300ms double-tap-zoom delay so rapid taps register at once.
        touchAction: "manipulation",
        ...halfKeycapSx({ face, lip, outline: look.outline, latched }),
        "&:hover": { backgroundColor: face, filter: "brightness(0.97)" },
        "&.Mui-disabled": { color: ink, backgroundColor: face, opacity: 0.45 },
    } as const;
};

/**
 * The selected word's blue wash, shared by both reading views (Text mode `::selection`,
 * Pinyin mode word box). Day: the theme's primary blue at ~19%. Night: the primary blue
 * is too dark to read against the slate reading card, so the night wash switches to the
 * bright blue MARK tier (COLORS.bluMk), the blue twin of the search's yelMk. Keyed on
 * the time-of-day look (the card's colour), not the Settings theme.
 * Read by ReaderDocumentPage → selectionColors.
 */
export const readerSelectionColor = (dark: boolean, primaryMain: string): string =>
    dark ? alpha(COLORS.bluMk, 0.4) : alpha(primaryMain, 0.19);

/**
 * The search bar's match highlights (docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "Search"):
 * translucent washes of the yellow MARK tier (COLORS.yelMk), built like the word
 * selection's blue wash (readerSelectionColor: primary blue by day, the bluMk mark tier
 * at night) so the two read as one family. The text keeps its own ink
 * underneath. Yellow is far lighter than the blue, so it needs a stronger alpha to show
 * as much. `match` for every hit, `current` (about twice as strong) for the stepped-to one.
 * Read by ReaderSearchHighlights (Text mode) and ReaderCpcdView (Pinyin mode).
 */
/**
 * One search match in a document, [start, end) character offsets. Found by the Reader's
 * search (src/features/reader/readerSearch.ts) and painted by the engine's views
 * (ReaderSearchHighlights, ReaderCpcdView), so the shape lives here with the colours.
 */
export interface ReaderSearchMatch {
    start: number;
    end: number;
}

export interface ReaderSearchColors {
    match: string;
    current: string;
}
export const readerSearchColors = (dark: boolean): ReaderSearchColors => ({
    match: alpha(COLORS.yelMk, dark ? 0.3 : 0.28),
    current: alpha(COLORS.yelMk, dark ? 0.6 : 0.55),
});
