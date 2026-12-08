/**
 * cardStockRatios — the Deck Tower card stock's two proportions (docs/TOWER_STYLE_SHIFT.md
 * § "Card stock"): the cream RIM's width and the beige PANEL's corner, each a fraction of
 * the card's width. In theme/ because three layers cut card stock with them: the flp face
 * (features/flashcards, re-exported from its constants.ts), td's iso cards
 * (features/deckTower/iso/IsoCard.tsx) and the shared mini-card stock
 * (components/miniCardStock.ts — td's cards page, acp).
 */

/**
 * The Deck Tower card's STOCK RIM as a fraction of the card's WIDTH: how far the beige
 * printed panel sits in from the card's cream edge, on every side. The tower draws it as
 * IsoCard's `FACE_PAD` (0.34 world units on a 4.8-wide card — keep the two in step); the
 * flp paints the same rim + panel on every face (CardFaceSide, FlashCardSection's
 * `--card-stock-inset`), so the study card and the tower's own cards
 * are one card stock. Docs: docs/TOWER_STYLE_SHIFT.md § "Card stock".
 */
export const FLP_CARD_STOCK_INSET_RATIO = 0.34 / 4.8;

/**
 * The Deck Tower card's beige PANEL corner radius (the cream rim's inner radius) as a
 * fraction of the card's WIDTH. IsoCard's `PANEL_RADIUS` (0.24 world units on a 4.8-wide
 * card — keep the two in step). Rounder than concentric with the card's corner
 * (`FLP_CARD_CORNER_RATIO − FLP_CARD_STOCK_INSET_RATIO` would be a near-square 0.11 units),
 * so the rim swells a little at the corners. FlashCardSection sets it as `--card-panel-radius`.
 */
export const FLP_CARD_PANEL_RADIUS_RATIO = 0.24 / 4.8;
