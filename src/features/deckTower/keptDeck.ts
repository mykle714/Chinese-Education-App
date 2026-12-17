/**
 * The class on the studied tower's deck layer, which stays drawn while the rest of the platform
 * fades (docs/DECK_TOWER.md § "The platform fades").
 *
 * Layer: feature constant. Worn in DeckTowerPlatform.tsx (its `keepDeck` layer and CSS rule);
 * found by useTowerStudy.ts, which hides the deck while the cards over it are pulled away.
 */
export const KEPT_DECK_CLASS = "deck-tower-page__kept-deck";
