import { useEffect, useState } from "react";
import { useAuth } from "../../AuthContext";
import { fetchFlpReadyCounts } from "../../api/flpReadyCounts";
import { countDueToday, dueTodayPromptCopy, dueTodayState } from "./dueTodayTarget";

/**
 * useDueTodayPrompt — the due-today line acp paints on the sky in place of "Rate each card
 * 1–4…" once the learner has graduated the `sortRatePrompt` soft intro
 * (docs/SORT_CARDS_REQUIREMENTS.md § 5.4). Returns the line, or null when the page should
 * show the rate prompt instead:
 *
 *   GOAL     under DUE_TODAY_TARGET due today: "Sort at least N new cards to reach 25 due
 *            today.", then counting down "N more cards…" with each counted sort.
 *   (none)   in the target band (DUE_TODAY_TARGET ≤ due today < DUE_TODAY_WARN_AT) → null.
 *   WARNING  at DUE_TODAY_WARN_AT or more: on arrival ("You already have N… you don't need
 *            to add any more") or once a counted sort carries it over ("…may be hard to
 *            keep up with"). Undo dropping back under the line takes it down again.
 *
 * Also null while disabled, before the arrival read lands, and if that read fails (a failed
 * read must not show a wrong number). The sky text is not interactive, so there is no
 * dismiss — it simply tracks the count.
 *
 * Arrival count: ONE read of the core world's ready counts on mount, with `ignoreFocus`
 * (focus mode scopes the tower's figure to today's set; this is about every card due). It
 * is not re-read after a sort: the visit's sorts are added on the client (`countedSorts`,
 * from the page's session decks), which is also how Undo is handled.
 *
 * Disabled (`enabled: false`) before the si graduates (no read is made), in set mode —
 * sorting a game's lent cards is not adding to one's study — and when the route's language
 * is not the account's: the ready counts are read for the account's language
 * (OnDeckVocabController.getFlpReadyCounts → getUserLanguage).
 *
 * LAYER: acp feature hook. Caller: AddCardsPage.tsx.
 */
export function useDueTodayPrompt({ enabled, countedSorts }: { enabled: boolean; countedSorts: number }): string | null {
    const { isAuthenticated } = useAuth();
    // Cards due today on arrival, or null until (or unless) it has been read.
    const [arrivalDueToday, setArrivalDueToday] = useState<number | null>(null);

    // Keyed on isAuthenticated, never the token (CLAUDE.md "Never reload on token refresh").
    useEffect(() => {
        if (!enabled || !isAuthenticated) return;
        let cancelled = false;
        fetchFlpReadyCounts("core", { ignoreFocus: true })
            .then((result) => {
                if (cancelled) return;
                setArrivalDueToday(countDueToday(result.counts ?? {}, result.upcoming ?? [], Date.now()));
            })
            .catch((err) => console.error("acp due-today prompt: couldn't read ready counts", err));
        return () => { cancelled = true; };
    }, [enabled, isAuthenticated]);

    if (!enabled || arrivalDueToday === null) return null;
    return dueTodayPromptCopy(dueTodayState(arrivalDueToday, countedSorts), countedSorts);
}
