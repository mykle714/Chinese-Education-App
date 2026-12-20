import { useCallback, useEffect, useRef, useState } from "react";

/**
 * usePagedLookup — the query + paging state behind a type-to-search word list.
 *
 *   - A new term is debounced, then replaces the results; `loadMore` appends the next page, so
 *     nothing already read moves.
 *   - Paging state lives in REFS: `loadMore` is captured by scroll observers, so a state read
 *     there would be stale and re-request the page just appended. `termRef` drops a page that
 *     resolves after the term changed.
 *   - A failed lookup is an empty list, never an error mid-game.
 *
 * `fetchPage` and `keyOf` must be stable (module-level functions).
 *
 * LAYER: shared client hook. Used by: features/imposter/ImposterQuickDictionary.tsx,
 * features/sentenceTiles/SentenceTilesWordResults.tsx.
 */
const LOOKUP_DEBOUNCE_MS = 300;

export interface LookupPage<T> {
    items: T[];
    totalPages: number;
}

export function usePagedLookup<T>(
    fetchPage: (term: string, page: number) => Promise<LookupPage<T>>,
    /** Identity of a result: a later page's duplicate of one already listed is dropped. */
    keyOf: (item: T) => string | number,
) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<T[]>([]);
    const [looking, setLooking] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    /** The term `results` answers ("" before any search), so a caller can tell "none found" from "not searched". */
    const [searchedTerm, setSearchedTerm] = useState("");
    const pageRef = useRef(1);
    const totalPagesRef = useRef(1);
    const loadingMoreRef = useRef(false);
    const termRef = useRef("");

    useEffect(() => {
        const term = query.trim();
        pageRef.current = 1;
        totalPagesRef.current = 1;
        loadingMoreRef.current = false;
        termRef.current = term;
        setLoadingMore(false);
        if (!term) {
            setResults([]);
            setSearchedTerm("");
            setLooking(false);
            return;
        }
        let cancelled = false;
        setLooking(true);
        const timer = setTimeout(() => {
            fetchPage(term, 1)
                .then((data) => {
                    if (cancelled) return;
                    setResults(data.items);
                    totalPagesRef.current = data.totalPages;
                })
                .catch(() => { if (!cancelled) setResults([]); })
                .finally(() => {
                    if (cancelled) return;
                    setLooking(false);
                    setSearchedTerm(term);
                });
        }, LOOKUP_DEBOUNCE_MS);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [query, fetchPage]);

    const loadMore = useCallback(() => {
        const term = termRef.current;
        if (!term || loadingMoreRef.current || pageRef.current >= totalPagesRef.current) return;
        const nextPage = pageRef.current + 1;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        fetchPage(term, nextPage)
            .then((data) => {
                if (termRef.current !== term) return; // retyped meanwhile: a page of the wrong query
                pageRef.current = nextPage;
                totalPagesRef.current = data.totalPages;
                setResults((prev) => {
                    const seen = new Set(prev.map(keyOf));
                    return [...prev, ...data.items.filter((item) => !seen.has(keyOf(item)))];
                });
            })
            .catch(() => {})
            .finally(() => {
                if (termRef.current !== term) return; // the new search already reset these
                loadingMoreRef.current = false;
                setLoadingMore(false);
            });
    }, [fetchPage, keyOf]);

    return { query, setQuery, results, looking, loadingMore, loadMore, searchedTerm };
}
