import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import { fetchFlpReadyCounts } from "../../api/flpReadyCounts";
import { countDueToday, DUE_TODAY_TARGET } from "./dueTodayTarget";

/**
 * useDueTodayCount — the core world's cards due today (dueTodayTarget.ts → `countDueToday`),
 * read from the server: every off-cooldown card in all four utcm bands plus the cooling
 * cards released before the next 04:00. Returns null while disabled, before the read lands,
 * and if it fails (a failed read must not show a wrong number, nor nag a full deck).
 *
 * Read with `ignoreFocus`: focus mode scopes the tower's own figure to today's set, but
 * "do I have enough cards due?" is about every sorted card.
 *
 * `refreshKey` re-reads when it changes (the Deck Tower passes its core ready-counts
 * `version`, so the figure follows every study session's marks).
 *
 * The one source for both "not enough cards due today" signals, so they always agree:
 *   - acp's due-today sky line (useDueTodayPrompt.ts; docs/SORT_CARDS_REQUIREMENTS.md § 5.4);
 *   - the Deck Tower's Add Cards notification dot (DeckTowerPage → `menuItems`,
 *     `addCardsNotify`; docs/DECK_TOWER.md § "The menu row").
 *
 * LAYER: acp feature hook (data read via src/api/flpReadyCounts.ts).
 */
export function useDueTodayCount({ enabled, refreshKey = 0 }: { enabled: boolean; refreshKey?: number }): number | null {
    const { isAuthenticated } = useAuth();
    const [dueToday, setDueToday] = useState<number | null>(null);

    // Keyed on isAuthenticated, never the token (CLAUDE.md "Never reload on token refresh").
    useEffect(() => {
        if (!enabled || !isAuthenticated) return;
        let cancelled = false;
        fetchFlpReadyCounts("core", { ignoreFocus: true })
            .then((result) => {
                if (cancelled) return;
                setDueToday(countDueToday(result.counts ?? {}, result.upcoming ?? [], Date.now()));
            })
            // A failed RE-read keeps the last good figure (a stale count, not a false 0).
            .catch((err) => console.error("due-today count: couldn't read ready counts", err));
        return () => { cancelled = true; };
    }, [enabled, isAuthenticated, refreshKey]);

    return enabled ? dueToday : null;
}

/** Whether a due-today count is short of DUE_TODAY_TARGET — the learner should add cards. Null (unknown) is never short. */
export function isShortOfDueToday(dueToday: number | null): boolean {
    return dueToday !== null && dueToday < DUE_TODAY_TARGET;
}
