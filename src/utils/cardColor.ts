// Per-card flashcard BACKGROUND fill (vet."cardColor", migration 94). See
// docs/CARD_ICON_LAYOUT.md (the fie "card" menu — formerly "contrast").
//
// The advanced editor's "card" menu lets a learner tint the whole flashcard face (both
// sides) and its mini thumbnails with one of the swatches below. The value is stored as a
// raw CSS hex string so the render path applies it directly with no key lookup; `null` =
// the **auto** option = no override → the card follows the active theme's default face
// color. `auto` is offered as a distinct chip (the red no-fill glyph) from every explicit
// fill, which pins its colour regardless of theme.
//
// This is the single source of truth for the offered palette — the toolbar swatch row,
// the server's allow-list, and the render fallback all trace back here. The server keeps
// its own copy of the hex set (CARD_COLOR_VALUES, server/contracts/wire.ts) because a
// wire contract cannot import a theme token; the two are no longer trusted to stay in
// sync by hand — src/__tests__/cardColor.test.ts asserts they are identical, so a
// repaint of the swatches below is a red build until the server copy follows (and until
// a migration remaps already-stored fills; see migrations 153 and 213). Every swatch is a
// pinned literal (see below), so this file imports no theme token.

export interface CardColorOption {
    /** User-facing swatch label (lowercased in the UI; also the hover tooltip). */
    label: string;
    /** Stored value — a CSS hex string, or `null` for the auto/theme default (no override). */
    value: string | null;
    /** The color painted in the swatch chip. Ignored for the `auto` chip, which renders the
     * red "no-fill" (prohibition) glyph instead of a color. */
    swatch: string;
    /** The auto/theme-default option (`value: null`) — rendered as the red circle-with-slash
     * "no override" indicator rather than a color chip. Exactly one option sets this. */
    auto?: boolean;
}

/**
 * The card-fill swatches, in display order — the toolbar lays them out in TWO rows of five:
 * row 1 the papers and ink (**auto** / paper / wheat / stone / ink), row 2 the pigments
 * (cinnabar / celadon / indigo / gamboge / lotus). **auto** (`value: null`, follow-theme, no
 * override) is shown as the red no-fill glyph; every other option is an explicit fill that
 * overrides the theme on every surface.
 *
 * THE "INK & PAPER" PALETTE (2026-12-10, migration 213). The nine fills are the materials of a
 * Chinese writing desk instead of generic UI hues: rice paper, aged wheat paper, inkstone,
 * the ink itself, and five classical pigments — 朱 cinnabar, 青瓷 celadon, 靛 indigo, 藤黄
 * gamboge, 藕荷 lotus. All are muted (chroma ≤ 0.06) so ink-coloured text stays legible on
 * every one except `ink`, which is the dark card and pairs with a "light" Contrast pick.
 *
 * ⚠️ OUTSIDE THE RAMP, ON PURPOSE. These are a material family of their own, not v2
 * highlighter grounds (src/theme/colors.ts): a card fill is a learner's decoration, and a
 * ramp hue on a card would read as a utcm band (red = Unfamiliar, blu = Mastered…).
 *
 * ⚠️ PINNED LITERALS, because they are STORED DATA: vet."cardColor" holds the raw hex, and
 * resolveCardColor() drops any value not in this list back to the theme default. Every
 * value is in sRGB (no clipping). Re-point one only together with a data migration that
 * remaps the old hex (migrations 153 and 213 are the precedent), and update the server's
 * copy (CARD_COLOR_VALUES, server/contracts/wire.ts) in the same change.
 *
 * Labels are single words: they double as a BEM modifier
 * (`card-edit-toolbar__card-color-swatch--{label}`) and the hover tooltip.
 */
export const CARD_COLOR_OPTIONS: CardColorOption[] = [
    // Row 1 (papers + ink): auto / paper / wheat / stone / ink.
    { label: "auto", value: null, swatch: "transparent", auto: true },
    { label: "paper", value: "#F9F7F1", swatch: "#F9F7F1" },     // oklch(97.5% 0.008  90) 宣纸 rice paper (was white #FFFFFF)
    { label: "wheat", value: "#F3E6D2", swatch: "#F3E6D2" },     // oklch(93%   0.030  78) aged paper  (was beige #F5EBE0)
    { label: "stone", value: "#DFDAD4", swatch: "#DFDAD4" },     // oklch(89%   0.010  75) inkstone    (was grey #E7E7EA)
    { label: "ink", value: "#21242A", swatch: "#21242A" },       // oklch(26%   0.012 265) 墨 ink      (was black #000000)
    // Row 2 (pigments): cinnabar / celadon / indigo / gamboge / lotus.
    { label: "cinnabar", value: "#FED7CF", swatch: "#FED7CF" },  // oklch(91%   0.045  32) 朱砂 (was red    #FFF2F2)
    { label: "celadon", value: "#CCEEDF", swatch: "#CCEEDF" },   // oklch(92%   0.040 168) 青瓷 (was green  #F0FAF0)
    { label: "indigo", value: "#CBE1F8", swatch: "#CBE1F8" },    // oklch(90%   0.040 250) 靛青 (was blue   #EEF8FF)
    { label: "gamboge", value: "#F9EBBE", swatch: "#F9EBBE" },   // oklch(94%   0.060  92) 藤黄 (was yellow #FFF5EA)
    { label: "lotus", value: "#F3D6E8", swatch: "#F3D6E8" },     // oklch(90.5% 0.040 340) 藕荷 (was purple #F8F4FF)
];

/**
 * Resolve a saved cardColor to a concrete CSS fill, or `undefined` for the theme default
 * (so the caller keeps its own theme-aware background — flashcard.flashCard / COLORS.card).
 * An unrecognized stored value falls through to `undefined` (treated as the default).
 */
export function resolveCardColor(value: string | null | undefined): string | undefined {
    if (!value) return undefined;
    return CARD_COLOR_OPTIONS.some((o) => o.value === value) ? value : undefined;
}
