import { useEffect, useState } from "react";
import { useAuth } from "../../../AuthContext";
import { fetchCoreMasteredAllLanguages } from "../../../api/masteredCounts";
import { saveHomeMasteredCount } from "../../../utils/savedMasteredCount";

/**
 * useHomeMasteredCount — the home screen's live Mastered count: core-bar Mastered cards summed
 * over ALL languages (owner, 2026-12-08; docs/HOME_SCREEN.md § "The Mastered tower").
 *
 * Returns `undefined` until a read has SUCCEEDED (a failed read is not a 0: the home then falls
 * back to the device's saved count). Every successful read also refreshes that saved count
 * (utils/savedMasteredCount.ts), which the next launch's home stands on.
 *
 * Separate from useMasteredCounts on purpose: that hook is the SELECTED language's three bars
 * (td's own Mastered decks); this figure ignores the selected language.
 *
 * `refreshKey` re-reads on demand (DeckTowerPage passes the same key as its Mastered retry).
 * Keyed on `isAuthenticated`, never `token` (CLAUDE.md § "Never reload/reset a page on a silent
 * token refresh"); `userId` is read, not a dep — it is known whenever isAuthenticated is.
 *
 * Layer: feature hook (features/deckTower/home), used only by DeckTowerPage.
 */
export function useHomeMasteredCount(refreshKey = 0): number | undefined {
    const { isAuthenticated, user } = useAuth();
    const userId = user?.id;
    const [count, setCount] = useState<number | undefined>(undefined);

    useEffect(() => {
        if (!isAuthenticated) return;
        let cancelled = false;
        fetchCoreMasteredAllLanguages()
            .then((next) => {
                // Saved even when superseded: it is still a true answer for the next launch.
                if (userId !== undefined) saveHomeMasteredCount(userId, next);
                if (!cancelled) setCount(next);
            })
            // A failed read keeps the last good count (or undefined): the caller falls back to
            // the saved one rather than reading a failure as "none mastered".
            .catch((err) => console.error("Error fetching the all-languages mastered count:", err));
        return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `userId` deliberately not a dep (above)
    }, [isAuthenticated, refreshKey]);

    return count;
}
