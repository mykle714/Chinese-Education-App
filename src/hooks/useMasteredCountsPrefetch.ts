import { useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { prefetchMasteredCounts } from '../api/masteredCounts';

/**
 * useMasteredCountsPrefetch — starts GET /api/onDeck/masteredCounts as soon as the signed-in
 * user is known, before td (the Deck Tower, `/`) has mounted (docs/LAUNCH_SCREEN.md
 * § "Mastered count prefetch").
 *
 * td's Mastered towers read this count, and its answer refreshes the device's saved count the
 * home screen stands on next launch (utils/savedMasteredCount.ts). The launch cover does NOT
 * wait for it (the launch's home reads the saved count). Starting the read here overlaps it
 * with td's chunk download; td's first read (useMasteredCounts → `takeMasteredCountsPrefetch`)
 * takes this same request.
 *
 * `enabled` is the caller's "this launch opens on td" (App.tsx passes `launchedOnTd()`): a
 * deep-linked launch would leave the prefetch untaken. Keyed on `user?.id`, never on `token`
 * (CLAUDE.md § "Never reload/reset a page on a silent token refresh").
 *
 * Layer: shared hook (`src/hooks/`), mounted app-wide by App.tsx (`AppPrefetch`), beside
 * useWeatherPrefetch. Depends on: src/api/masteredCounts.ts.
 */
export function useMasteredCountsPrefetch(enabled: boolean): void {
    const { user } = useAuth();
    const userId = user?.id;
    useEffect(() => {
        if (!enabled || userId === undefined) return;
        prefetchMasteredCounts(userId);
    }, [enabled, userId]);
}
