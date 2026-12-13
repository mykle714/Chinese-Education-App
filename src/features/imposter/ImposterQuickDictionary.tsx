import { useCallback, useEffect, useRef, useState } from "react";
import { Box, CircularProgress, InputBase } from "@mui/material";
import Icon from "../../components/Icon";
import { apiGet } from "../../api/http";
import type { DictionaryEntry } from "../../types";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE } from "../../theme/scale";
import ImposterLookupResults from "./ImposterLookupResults";

/**
 * ImposterQuickDictionary — the lookup tray above the emitted-word and guess boxes
 * (docs/IMPOSTER_GAME.md § 5). English or pinyin in, Chinese words out.
 *
 * REVIVED from Immersive World's composer (`IWComposer.tsx`, `archive/night-market-immersive-world`):
 * only its query + paging state machine came across, not the composer around it.
 *
 *   - Search is the ordinary `GET /api/dictionary/search` with `rankBy=english-first`
 *     (server/contracts/wire.ts → DictionarySearchRanking): the interleaved head shows both the
 *     English and the pinyin reading of the term in the first slots. This tray is that ranking's
 *     planned reader (DEFERRED_WORK § 18 (c)).
 *   - Paging state lives in REFS: `loadMore` is captured by the strip's scroll measurement, so a
 *     state read there would be stale and re-request the page just appended. `termRef` drops a
 *     page that resolves after the player retyped.
 *   - A failed lookup is an empty strip, never an error mid-game.
 *
 * Placement (§ 5): above the word boxes only, never chat. Coexistence with the Beginner Keyboard
 * is the owner's to adjust; the field is an ordinary eligible field.
 *
 * Referenced by: src/features/imposter/ImposterWordBox.tsx.
 */
const LOOKUP_PAGE_SIZE = 16;
const LOOKUP_RANK_BY = "english-first";
const LOOKUP_DEBOUNCE_MS = 300;

interface LookupPage {
    entries: DictionaryEntry[];
    pagination?: { page: number; limit: number; total: number; totalPages: number };
}

export interface ImposterQuickDictionaryProps {
    /** A result was tapped. */
    onSelect(word: string): void;
}

export default function ImposterQuickDictionary({ onSelect }: ImposterQuickDictionaryProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<DictionaryEntry[]>([]);
    const [looking, setLooking] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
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
            return;
        }
        let cancelled = false;
        setLooking(true);
        const timer = setTimeout(() => {
            apiGet<LookupPage>("/api/dictionary/search", {
                params: { term, language: "zh", limit: LOOKUP_PAGE_SIZE, page: 1, rankBy: LOOKUP_RANK_BY },
            })
                .then((data) => {
                    if (cancelled) return;
                    setResults(data.entries ?? []);
                    totalPagesRef.current = data.pagination?.totalPages ?? 1;
                })
                .catch(() => { if (!cancelled) setResults([]); })
                .finally(() => { if (!cancelled) setLooking(false); });
        }, LOOKUP_DEBOUNCE_MS);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [query]);

    /** Append the next page when the strip reaches its right edge. */
    const loadMore = useCallback(() => {
        const term = termRef.current;
        if (!term || loadingMoreRef.current || pageRef.current >= totalPagesRef.current) return;
        const nextPage = pageRef.current + 1;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        apiGet<LookupPage>("/api/dictionary/search", {
            params: { term, language: "zh", limit: LOOKUP_PAGE_SIZE, page: nextPage, rankBy: LOOKUP_RANK_BY },
        })
            .then((data) => {
                if (termRef.current !== term) return; // retyped meanwhile: a page of the wrong query
                pageRef.current = nextPage;
                totalPagesRef.current = data.pagination?.totalPages ?? nextPage;
                setResults((prev) => {
                    const seen = new Set(prev.map((entry) => entry.id));
                    return [...prev, ...(data.entries ?? []).filter((entry) => !seen.has(entry.id))];
                });
            })
            .catch(() => {})
            .finally(() => {
                loadingMoreRef.current = false;
                setLoadingMore(false);
            });
    }, []);

    return (
        <Box className="imposter-lookup" sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Box className="imposter-lookup__field" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <Icon name="search" size={16} color={COLORS.textSecondary} />
                <InputBase
                    className="imposter-lookup__input"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Quick dictionary — English or pinyin"
                    sx={{ flex: 1, fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.onSurface }}
                />
                {looking && <CircularProgress size={12} />}
            </Box>
            {results.length > 0 && (
                <ImposterLookupResults results={results} loadingMore={loadingMore} onSelect={onSelect} onReachEnd={loadMore} />
            )}
        </Box>
    );
}
