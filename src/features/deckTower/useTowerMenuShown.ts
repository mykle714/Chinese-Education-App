import { useCallback, useState } from "react";

/**
 * useTowerMenuShown — whether td's menu row (TowerMenuRow) is out, toggled from the header's
 * menu toggle (TowerMenuToggle). Shown on a device's first visit; after that the learner's
 * last choice is remembered PER DEVICE in localStorage (owner, 2026-12-08), not per account
 * — it is a layout preference, like the tester overrides that live beside it.
 *
 * Layer: page logic (feature module `src/features/deckTower`). localStorage only.
 *
 * Depended on by: DeckTowerPage.tsx. Docs: docs/DECK_TOWER.md § "The menu row".
 */

const STORAGE_KEY = "deckTower.menuShown";

/** The remembered choice; shown when nothing is stored or storage is unavailable. */
function readShown(): boolean {
    try {
        return localStorage.getItem(STORAGE_KEY) !== "0";
    } catch {
        return true;
    }
}

export function useTowerMenuShown(): { shown: boolean; toggle: () => void } {
    const [shown, setShown] = useState(readShown);
    const toggle = useCallback(() => {
        setShown((was) => {
            const next = !was;
            try {
                localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
            } catch {
                // Private mode / quota: the choice just lasts for this mount.
            }
            return next;
        });
    }, []);
    return { shown, toggle };
}
