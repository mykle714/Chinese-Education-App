import { useCallback, useState } from "react";
import type { CommunityFeedScope } from "../../types";

/**
 * useCommunityWordScope — the Community page's word scope (CommunityWordScopeToggle): `all`
 * words, or only the viewer's deck (`mine`), for the Top and New rows.
 *
 * Layer: feature hook (src/features/community). localStorage only.
 * Used by: CommunityPage. Docs: docs/COMMUNITY_PAGE.md § Feeds.
 */

/** Where the scope is remembered: per device, like the card size (useGridCardSize). */
const WORD_SCOPE_STORAGE_KEY = "community.wordScope";

function readWordScope(): CommunityFeedScope {
    try {
        return localStorage.getItem(WORD_SCOPE_STORAGE_KEY) === "mine" ? "mine" : "all";
    } catch {
        return "all";
    }
}

/** The page's word scope and its toggle, remembered per device (private mode just forgets). */
export function useCommunityWordScope(): { scope: CommunityFeedScope; toggleScope: () => void } {
    // Lazy read, so the first fetch already asks for the stored scope.
    const [scope, setScope] = useState<CommunityFeedScope>(readWordScope);
    const toggleScope = useCallback(() => {
        setScope((prev) => {
            const next: CommunityFeedScope = prev === "mine" ? "all" : "mine";
            try {
                localStorage.setItem(WORD_SCOPE_STORAGE_KEY, next);
            } catch {
                // Storage unavailable: the toggle still works for this visit.
            }
            return next;
        });
    }, []);
    return { scope, toggleScope };
}
