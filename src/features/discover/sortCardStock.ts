import { keyframes } from "@mui/material/styles";

/**
 * sortCardStock — acp's side of the card-stock mini card: the resting LEVITATION bob of
 * the on-deck pack and the skipped-cards sheet. The stock itself (thick panel, sorted
 * variant, press) moved to the shared components/miniCardStock.ts on 2026-12-07 and is
 * re-exported here so acp's importers keep one import.
 *
 * Used by: AddCardsPage → DraggableCard, SkippedCardsSheet → RecyclableSkippedCard.
 * Layer: feature styling helper (src/features/discover) — pure values, no React.
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 4.5 (card stock), § 5.1a (skipped sheet).
 */
export {
    SORTED_STOCK,
    SORTED_PRINT_OPACITY,
    cardStockShadow,
    cardStockPressSx,
    sortCardStockSx,
} from "../../components/miniCardStock";

// Resting cards levitate: a 3px rise and fall (the artboard's `lev`), each slot a
// different phase so the pack never moves in lockstep. Driven by the CSS `translate`
// property, which composes with the drag spring's `transform` rather than fighting it.
export const CARD_LEVITATE_MS = 4200;
export const cardLevitateKeyframes = keyframes`
    0%, 100% { translate: 0 0; }
    50%      { translate: 0 -3px; }
`;
export const LEVITATE_PHASES_MS = [0, -1100, -2300, -3100];
