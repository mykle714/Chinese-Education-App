import { useCallback, useState } from "react";
import type { GridCardSize } from "../components/MiniVocabCardGrid";

/**
 * useGridCardSize — a card grid's card-size setting: `regular` mini cards three to a row,
 * or the `large` big-preview face two to a row (miniCardFace.ts → MINI_CARD_DIMENSIONS.large).
 * Flipped by GridCardSizeToggle (components/GridCardSizeToggle.tsx).
 *
 * Remembered PER DEVICE in localStorage under the host's `storageKey` (user decision
 * 2026-11-29 for td's cards page), so it survives a remount — td's cards page is keyed by
 * world, and a world swipe must not reset it, unlike search and filter, which are per visit.
 * Each grid has its own key, so another grid would remember separately.
 *
 * Was features/deckTower/useCardsPageCardSize.ts until 2026-12-07.
 *
 * Layer: shared hook (src/hooks). localStorage only.
 * Used by: features/deckTower/TowerCardsPage.tsx (`deckTower.cardsPage.cardSize`).
 * Docs: docs/DECK_TOWER.md § "The cards page".
 */

function readCardSize(storageKey: string): GridCardSize {
    try {
        return localStorage.getItem(storageKey) === "large" ? "large" : "regular";
    } catch {
        return "regular";
    }
}

function writeCardSize(storageKey: string, size: GridCardSize): void {
    try {
        localStorage.setItem(storageKey, size);
    } catch {
        // Private mode / storage full: the toggle still works, it just forgets.
    }
}

export function useGridCardSize(storageKey: string): { cardSize: GridCardSize; toggleCardSize: () => void } {
    // Lazy initial read, so the first paint already has the stored size (no 3 → 2 flash).
    const [cardSize, setCardSize] = useState<GridCardSize>(() => readCardSize(storageKey));
    const toggleCardSize = useCallback(() => {
        setCardSize((prev) => {
            const next: GridCardSize = prev === "large" ? "regular" : "large";
            writeCardSize(storageKey, next);
            return next;
        });
    }, [storageKey]);
    return { cardSize, toggleCardSize };
}
