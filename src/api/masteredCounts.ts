/**
 * masteredCounts.ts — the client's read of how many cards are Mastered in EACH mastery bar
 * (core / reading / writing): the Deck Tower's Mastered deck heights and its cards page's
 * Mastered filter key.
 *
 * Per docs/FRONTEND_LAYERING.md §3.2 it does NOT take a `token`: it goes through
 * src/api/http.ts, which resolves the Authorization header at call time.
 *
 * Server counterpart: `GET /api/onDeck/masteredCounts` (OnDeckVocabController).
 *
 * Called by: src/hooks/useMasteredCounts.ts (`fetchMasteredCounts`, `takeMasteredCountsPrefetch`),
 * src/hooks/useMasteredCountsPrefetch.ts (`prefetchMasteredCounts`).
 * Referenced by docs/DECK_TOWER.md, docs/MASTERY_REWORK.md § "Three bars".
 */
import { apiGet, withFallback } from './http';
import type { MasteryWorldId } from '../utils/masteryCompute';

export type MasteredCounts = Record<MasteryWorldId, number>;

/**
 * Fetch the three bars' Mastered totals. Each value is coerced to a number (a missing or
 * malformed field reads as 0); a response that is not an object at all throws, so the
 * caller can tell "not loaded" from "0 mastered".
 */
export async function fetchMasteredCounts(): Promise<MasteredCounts> {
    const data = await withFallback(
        apiGet<Partial<Record<MasteryWorldId, unknown>> | null>('/api/onDeck/masteredCounts'),
        'Failed to load mastered counts'
    );
    if (!data || typeof data !== 'object') throw new Error('Malformed mastered counts response');
    return {
        core: Number(data.core) || 0,
        reading: Number(data.reading) || 0,
        writing: Number(data.writing) || 0,
    };
}

/**
 * THE LAUNCH PREFETCH (docs/LAUNCH_SCREEN.md § "Mastered count prefetch").
 *
 * On a cold start td's code-split chunk only starts downloading once auth has settled, and td
 * asks for this count only once it has mounted. The app-level prefetch (useMasteredCountsPrefetch)
 * starts the read as soon as the signed-in user is known instead, overlapping it with the chunk.
 * (The launch's home screen does not wait for it: it stands on the device's saved count —
 * utils/savedMasteredCount.ts.)
 *
 * ONE-SHOT, unlike the weather's time-window share (api/weather.ts → `fetchWeatherShared`):
 * the first reader TAKES it and every later read goes to the server. A Mastered count changes
 * as the learner studies, so a second reader (td's cards page, a retry) must never be handed
 * the launch's answer. Keyed by the user id, so a sign-in as someone else never takes the last
 * account's answer, and dropped once older than PREFETCH_MAX_AGE_MS. A failed request is
 * dropped at once, so the reader fetches for itself.
 */
const PREFETCH_MAX_AGE_MS = 30_000;
let prefetched: { userId: string; at: number; promise: Promise<MasteredCounts> } | null = null;

/** Start the launch's read for `userId`, unless one is already waiting to be taken. */
export function prefetchMasteredCounts(userId: string): void {
    if (prefetched && prefetched.userId === userId && Date.now() - prefetched.at < PREFETCH_MAX_AGE_MS) return;
    const promise = fetchMasteredCounts();
    const entry = { userId, at: Date.now(), promise };
    prefetched = entry;
    promise.catch(() => {
        if (prefetched === entry) prefetched = null;
    });
}

/** The prefetched read for `userId`, handed over once (null when there is none to take). */
export function takeMasteredCountsPrefetch(userId: string): Promise<MasteredCounts> | null {
    const entry = prefetched;
    prefetched = null;
    if (!entry || entry.userId !== userId || Date.now() - entry.at >= PREFETCH_MAX_AGE_MS) return null;
    return entry.promise;
}

/**
 * The home screen's Mastered tower: core-bar Mastered cards summed over EVERY language
 * (docs/HOME_SCREEN.md § "The Mastered tower"). Server counterpart:
 * `GET /api/onDeck/masteredCounts/allLanguages` → { core } (OnDeckVocabController →
 * `getCoreMasteredAllLanguages`). Throws on a malformed response, so the caller can tell
 * "not loaded" from "0 mastered".
 *
 * Called by: src/features/deckTower/home/useHomeMasteredCount.ts.
 */
export async function fetchCoreMasteredAllLanguages(): Promise<number> {
    const data = await withFallback(
        apiGet<{ core?: unknown } | null>('/api/onDeck/masteredCounts/allLanguages'),
        'Failed to load the all-languages mastered count'
    );
    if (!data || typeof data !== 'object') throw new Error('Malformed all-languages mastered count response');
    return Number(data.core) || 0;
}
