/**
 * flpReadyCounts.ts — the client's read of the off-cooldown card counts per utcm band
 * (the Deck Tower's deck figures).
 *
 * A narrow, fast alternative to deriving them from the full library fetch: the server
 * computes the same `server/contracts/flpReadiness.ts` formula against a `{ id, typedMarkHistory }`-only read (`vetSortedClause()`, no
 * dictionary join), so this resolves independently of — and much sooner than —
 * `fetchCollectionCards(ALL_COLLECTION_ID)`.
 *
 * Per docs/FRONTEND_LAYERING.md §3.2 it does NOT take a `token`: it goes through
 * src/api/http.ts, which resolves the Authorization header at call time.
 *
 * Server counterpart: `OnDeckVocabController.getFlpReadyCounts` /
 * `OnDeckVocabService.getFlpReadyCounts`.
 *
 * Called by: src/hooks/useFlpReadyCounts.ts, src/features/discover/useDueTodayPrompt.ts
 * Referenced by docs/DECK_TOWER.md.
 */
import { apiGet, withFallback } from './http';
import type { FlpWorld } from '../../server/contracts/studyMode';
import type { FlpUpcomingRelease } from '../../server/contracts/flpReadiness';

export interface FlpReadyCounts {
    /** Ready-now counts keyed by the requested bar's utcm band (Unfamiliar/Target/Comfortable/Mastered). */
    counts: Record<string, number>;
    /**
     * Focus mode is on in this world, so `counts` cover only today's remaining focus set
     * (docs/FOCUS_MODE.md § 4). Optional: an older server omits it.
     */
    focusOn?: boolean;
    /**
     * Cards "do another" would add to this focused world's set once it is spent
     * (docs/FOCUS_MODE.md § 3a); 0 for no offer. Optional: an older server omits it.
     */
    anotherSetSize?: number;
    /**
     * The cards still cooling that come off cooldown in the next 24 h, soonest first
     * (`flpUpcomingReady`), scoped like `counts`. useFlpReadyCounts counts each one in when
     * its `readyAt` passes. Optional: an older server omits it.
     */
    upcoming?: FlpUpcomingRelease[];
}

/**
 * `world` — the session world the figures describe: core, reading or writing (a Deck Tower world).
 * `ignoreFocus` — count every sorted card even when focus mode is on (acp's due-today
 * prompt, src/features/discover/useDueTodayPrompt.ts); the Deck Tower leaves it off.
 */
export function fetchFlpReadyCounts(
    world: FlpWorld = 'core',
    options: { ignoreFocus?: boolean } = {}
): Promise<FlpReadyCounts> {
    const params: Record<string, string> = {};
    if (world !== 'core') params.world = world;
    if (options.ignoreFocus) params.ignoreFocus = '1';
    return withFallback(
        apiGet<FlpReadyCounts>('/api/onDeck/flpReadyCounts', Object.keys(params).length ? { params } : undefined),
        'Failed to load card counts'
    );
}
