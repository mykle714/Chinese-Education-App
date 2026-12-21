// Elevation — the design's shadow system (docs/SHELF_REDESIGN.md § A1, decision D13).
//
// Taken from `shelf-system.css`, where every shadow in the artboard set obeys three
// rules. The app's old shadows obeyed none of them, which is why a card in this app
// never quite looked like a card in the design even when its color and geometry matched:
//
//   1. ONE HUE, AND IT IS INK — `rgba(20, 18, 26, α)`, never `rgba(0, 0, 0, α)`. The
//      ground the app sits on is warm (`--paper` #FBFAF8); a pure-black shadow on a warm
//      ground reads as a grey smudge rather than as absence of light. This is the same
//      reasoning the border tokens in colors.ts already follow.
//   2. THE LIGHT IS DIRECTLY ABOVE — the offset is `0 Ypx`, never diagonal. The app's old
//      `2px 4px` cast everything to the lower-right, as if lit from the upper-left. (The
//      spine used to be the one sideways exception; it later became a raised bar, and since
//      2026-12-21 is flat with an inset outline — components/shelf/Spine.tsx → `SPINE_OUTLINE`.)
//   3. BLUR IS ~3x THE OFFSET, AND ALPHA STAYS LOW — the old `2px 4px 4px @ 0.25` is a
//      tight, dark, hard-edged drop. Every shadow here is wide and faint (`0 3px 10px @
//      0.10` for the same object). Height is read from how far the shadow SPREADS, not
//      from how dark it is.
//
// The names below are ROLES, not a strict numeric ladder: `LIFTED` has a larger offset
// than `FLOAT` but a lower alpha, because it belongs to a large surface (a whole card
// face) where a `FLOAT` alpha would read as a bruise. Pick by what the thing IS.
//
// Depended on by: docs/SHELF_REDESIGN.md § A1 + § D13. Consumed through
// `theme.palette.flashcard.cardShadow` / `.cardShadowSubtle` / `.sheetShadow` where a
// call site already reads the theme, and directly otherwise.

/**
 * The one shadow ink. Every value below is this hue at some alpha. Exported as `shadowInk`
 * for the rare shadow that must be computed rather than picked (an animated lift — e.g.
 * features/sentenceTiles/sentenceTilesStyles.ts → `tileStockShadow`).
 */
const INK = (alpha: number): string => `rgba(20, 18, 26, ${alpha})`;
export const shadowInk = INK;

export const SHADOW = {
    /**
     * `.bt` — a tile RESTING on the page. Barely there: it separates the tile from the
     * ground without claiming to float above it. The bento tiles and any flat panel.
     */
    rest: `0 1px 2px ${INK(0.05)}`,

    /**
     * `.mcd` — a mini card / thumbnail. The workhorse: every 92x132 card face in the app
     * (decks previews, Quick Mark, challenge words, the sort card).
     */
    raised: `0 3px 10px ${INK(0.1)}`,

    /**
     * A full-size CARD LYING ON THE PAGE at rest (via `CARD_SURFACE`) — e.g. the cdp's hero
     * card. (The flp's cards in the Deck Tower override it with none: they lie flush on the deck.)
     * Sits between `raised` and `float`: higher than a thumbnail, lower than a control
     * that floats over content. Always paired with the `COLORS.border` hairline — see
     * `CARD_SURFACE` in theme/surfaces.ts, which is how call sites should consume it.
     *
     * (Formerly `HAND_CARD_RESTING_SHADOW`, a local constant in StudyHand.tsx that asked
     * to be folded into this set the next time the elevation scale was revisited.)
     */
    cardRest: `0 5px 16px ${INK(0.14)}`,

    /**
     * `.crail`, `.fan .fb i` — a small control FLOATING over content: the card-ops rail,
     * a floating action puck, a chip that sits on top of a card.
     */
    float: `0 6px 18px ${INK(0.15)}`,

    /**
     * `.hero` — the full-size flashcard face, and anything else that is a large surface
     * held above the page. Wider and softer than `float` despite being higher up: at this
     * size a stronger alpha reads as dirt under the card.
     */
    lifted: `0 8px 26px ${INK(0.12)}`,

    /**
     * `.cmenu` — a popover MENU. Opaque, small, and temporary, so it is allowed to be the
     * darkest thing on the screen apart from a scrim.
     */
    menu: `0 14px 36px ${INK(0.24)}`,

    /**
     * `.ssheet` — a floating popover SHEET (MinimizablePopup, SteppedHelpPopup). The deepest
     * in the set. (The sense picker it was named for moved to the lighter `lifted` on
     * 2026-11-21 — owner found this one too dark there.)
     */
    popover: `0 18px 44px ${INK(0.26)}`,

    /**
     * `.fan .fb em` — a SMALL floating thing on top of a card: a 28px action button, a
     * corner badge, a floating caption pill. Between `rest` and `float`; small objects
     * need a visible edge-shadow at a size where a wide blur would just look blurry.
     */
    chip: `0 2px 8px ${INK(0.14)}`,

    /**
     * `.board` — the shelf's wooden board. A hard, close contact shadow: the board is
     * touching the page, not hovering over it.
     */
    board: `0 2px 5px ${INK(0.14)}`,


    /**
     * A RECESS — an empty well pressed into a surface, lit from above so the shadow
     * falls inside the TOP edge. No artboard equivalent (the designs never draw a
     * pressed-in shape); this is the sort page's old "already sorted" card shadow,
     * re-inked. Used by Superposition's tray: the empty slot a tile leaves when it is
     * out on the board (src/games/superposition/SuperpositionTray.tsx,
     * docs/SUPERPOSITION_GAME.md § Tray). (The acp's card crater it was made for is gone.)
     */
    recessed: `inset 0 2px 5px ${INK(0.22)}`,
    /**
     * The same recess scaled ~2× for a well roughly twice a MiniCard's size (the sort
     * page's drop buckets, up to 190px wide — AddCardsPage → Bucket). Offset and blur
     * double with the box; alpha stays put so it reads as the same material as the
     * card crater, just a bigger hole.
     */
    recessedDeep: `inset 0 4px 10px ${INK(0.22)}`,

    // ── Upward shadows ──────────────────────────────────────────────────────────
    // Anything anchored to the bottom edge casts UP onto the page it covers. Same
    // rules, negative Y.

    /** `.peek` — a resting lip peeking up from the bottom edge. Lightest of the three. */
    peekUp: `0 -9px 26px ${INK(0.1)}`,
    /** `.sheet` — a pull-up sheet at rest over its own page. */
    sheetUp: `0 -10px 30px ${INK(0.12)}`,
    /**
     * `sheetUp` mirrored — the one TOP-anchored sheet: the fie's Customize panel
     * (src/cardIcons/editor/CardEditPanel.tsx), which drops down over the page header and
     * casts DOWN onto the card below it. Same weight as `sheetUp`, positive Y.
     */
    sheetDown: `0 10px 30px ${INK(0.12)}`,
    /** `.eic`, `.pnl` — a raised panel covering most of the page. Deepest upward. */
    panelUp: `0 -12px 34px ${INK(0.18)}`,
} as const;

export type ShadowToken = keyof typeof SHADOW;
