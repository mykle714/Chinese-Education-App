// Thin client for the Add Cards / Skipped Cards endpoints
// (docs/SORT_CARDS_REQUIREMENTS.md). All are auth-gated.
//
// Why this module exists: the three discover pages each hand-rolled the same
// `fetch(`${API_BASE_URL}/api/starterPacks/...`)` + `authHeaders` useMemo + `res.ok`
// ladder, so the same endpoint was spelled three different ways and each page kept a
// `token`-keyed memo that churned every ~15 minutes on a silent token refresh. Every
// call now goes through src/api/http.ts, which reads the bearer token fresh at call
// time — so none of these functions takes a `token`, and callers must not list one in
// a dependency array (CLAUDE.md "Never reload/reset a page on a silent token refresh").
// See docs/ARCHITECTURE_REVIEW.md finding 5.
//
// API paths are camelCase and must stay in step with server/routes/starterPacksRoutes.ts.

import { apiGet, apiPost } from "../../api/http";
import type {
    DiscoverCard,
    DiscoverFetchResponse,
    DiscoverNextPackResponse,
    DiscoverSortBucket,
    Language,
} from "../../types";

/**
 * An Add Cards drop bucket — one per utcm band (acp's four bins). All four persist as
 * `starterPackBucket = 'library'` server-side; each seeds the band's core history.
 */
export type SortBucket = Exclude<DiscoverSortBucket, "skip">;

/**
 * Initial pack-queue fill for Add Cards. `level` is the requested difficulty (the
 * client-tracked adaptive target). Omitting `level` asks the server for a cold-start
 * seed. (The server still accepts `mode: "manual"` for a pinned level; no client sends
 * it since the level pill was removed 2026-11-21.)
 */
export function fetchStarterPacks(
    language: Language,
    level: number | null,
): Promise<DiscoverFetchResponse> {
    return apiGet<DiscoverFetchResponse>(`/api/starterPacks/${language}`, {
        params: { level },
    });
}

/** Replenish the queue with one pack, excluding the packs still queued. */
export function fetchNextPack(input: {
    language: Language;
    excludePackKeys: string[];
    level: number | null;
}): Promise<DiscoverNextPackResponse> {
    return apiPost<DiscoverNextPackResponse>("/api/starterPacks/nextPack", {
        language: input.language,
        excludePackKeys: input.excludePackKeys,
        ...(input.level != null ? { level: input.level } : {}),
    });
}

/**
 * Sort one card into a bucket. `packId: null` is the pack-less shape Quick Mark uses (persist the
 * vet row AND clear the `discover_skips` row); `lastInPack` tells the server to mark
 * the pack seen.
 */
export function sortCard(input: {
    cardId: number;
    bucket: SortBucket | string;
    language: Language;
    packId: number | null;
    lastInPack?: boolean;
}): Promise<unknown> {
    // Quietly retried (src/api/http.ts `retry`): a repeat finds the row already in
    // Learning and re-applies the same band seed (StarterPacksService → sortCard).
    return apiPost<unknown>("/api/starterPacks/sort", input, { retry: true });
}

/** Defer every remaining unsorted card in the on-deck pack. */
export function skipPack(input: {
    cardIds: number[];
    language: Language;
    packId: number | null;
}): Promise<unknown> {
    // Quietly retried: the skip rows insert ON CONFLICT DO NOTHING (StarterPacksDAL → insertSkips).
    return apiPost<unknown>("/api/starterPacks/skipPack", input, { retry: true });
}

/**
 * Move a card already sorted this session to another bucket (acp: picked up off one bin's
 * deck and dropped on another). The server rewrites the card's seeded history to the new
 * band (StarterPacksService → amendSort). Also how Undo reverses such a move: an amend
 * back to the old bucket.
 */
export function amendSort(input: {
    cardId: number;
    bucket: SortBucket;
    language: Language;
}): Promise<unknown> {
    // Quietly retried: idempotent — a repeat writes the same band's seed again.
    return apiPost<unknown>("/api/starterPacks/amendSort", input, { retry: true });
}

/** Reverse one sort/skip action. */
export function undoSort(input: {
    cardId: number;
    bucket: string;
    language: Language;
    packId: number | null;
}): Promise<unknown> {
    // Quietly retried: a repeat finds nothing left to undo and answers 200
    // `success: false`, which the caller does not read (StarterPacksService → undoSort).
    return apiPost<unknown>("/api/starterPacks/undo", input, { retry: true });
}

/** The cards the user has skipped (det-derived, not vet rows). */
export async function fetchSkippedCards(language: Language): Promise<DiscoverCard[]> {
    const data = await apiGet<DiscoverCard[]>(`/api/starterPacks/${language}/skipped`);
    // The endpoint returns a bare array; guard the shape so a changed envelope can't
    // put a non-array into a `.map()`.
    return Array.isArray(data) ? data : [];
}

/** Return every skipped card to the sort supply. */
export function recycleSkips(language: Language): Promise<unknown> {
    return apiPost<unknown>(`/api/starterPacks/${language}/recycleSkips`);
}

/** Return ONE skipped card to the sort supply (acp's hold-to-recycle). */
export function recycleSkip(language: Language, cardId: number): Promise<unknown> {
    return apiPost<unknown>(`/api/starterPacks/${language}/recycleSkip`, { cardId });
}
